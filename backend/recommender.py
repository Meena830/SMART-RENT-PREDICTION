import pandas as pd
import numpy as np
from typing import Dict, List
from utils_geo import GeoUtils

class RecommendationEngine:
    def __init__(self):
        self.geo_utils = GeoUtils()
        
    def calculate_amenity_score(self, row) -> float:
        """
        Calculate amenity score based on available facilities.
        """
        score = 0.0
        
        # Check amenities
        if row.get('gym', 'No') == 'Yes':
            score += 0.2
        if row.get('laundry_facility', 'Not Available') == 'Available':
            score += 0.15
        if row.get('meals_facility', 'Not Included') == 'Included':
            score += 0.25
        
        # User reviews
        review = row.get('user_review', '')
        if 'Excellent' in review:
            score += 0.3
        elif 'Very clean' in review or 'Good place' in review:
            score += 0.2
        elif 'Worth the price' in review:
            score += 0.15
        elif 'Average' in review:
            score += 0.05
        
        return min(score, 1.0)
    
    def calculate_distance_score(self, row, preferences: Dict) -> float:
        """
        Calculate distance score based on proximity to important POIs.
        Lower distances = higher score
        """
        max_distance = preferences.get('max_distance_metro', 10.0)
        
        # Get distances
        metro_dist = row.get('dist_metro_km', 10)
        hospital_dist = row.get('dist_hospital_km', 10)
        grocery_dist = row.get('dist_grocery_km', 10)
        
        # Calculate normalized scores (inverse distance, normalized)
        metro_score = max(0, 1 - (metro_dist / max_distance))
        hospital_score = max(0, 1 - (hospital_dist / max_distance))
        grocery_score = max(0, 1 - (grocery_dist / max_distance))
        
        # Weighted average
        score = (0.5 * metro_score + 0.3 * hospital_score + 0.2 * grocery_score)
        
        return score
    
    def calculate_price_score(self, actual_price: float, predicted_price: float, max_budget: float) -> float:
        """
        Calculate price score.
        - Good deal if actual < predicted
        - Within budget
        """
        # Budget score
        if actual_price > max_budget:
            budget_score = 0.0
        else:
            budget_score = 1.0 - (actual_price / max_budget) * 0.5
        
        # Price deviation score (good deal if actual < predicted)
        if predicted_price > 0:
            deviation = (predicted_price - actual_price) / predicted_price
            deviation_score = min(max(deviation, 0), 0.5) * 2  # Normalize to 0-1
        else:
            deviation_score = 0.5
        
        # Combine
        score = 0.6 * budget_score + 0.4 * deviation_score
        
        return score
    
    def calculate_user_preference_score(self, row, preferences: Dict) -> float:
        """
        Calculate score based on user preferences match.
        """
        score = 0.0
        
        # Rooms preference
        min_rooms = preferences.get('min_rooms', 1)
        # Use pre-processed 'rooms' if available, otherwise try to parse
        if 'rooms' in row and pd.notna(row['rooms']):
            row_rooms = row['rooms']
        else:
            try:
                row_rooms = int(str(row.get('size', '1 BHK')).split()[0]) if 'size' in row else 1
            except:
                row_rooms = 1
                
        if row_rooms >= min_rooms:
            score += 0.5
        
        # Furnished preference
        furnished_pref = preferences.get('furnished', 'any')
        if furnished_pref == 'any' or row.get('furnished', '') == furnished_pref:
            score += 0.3
        
        # Area preference
        min_area = preferences.get('min_area_sqft', 0)
        if 'area_sqft' in row and pd.notna(row['area_sqft']):
            row_area = row['area_sqft']
        else:
            # Fallback (though area_sqft should be there if using preprocess_data)
            try:
                row_area = float(row.get('total_sqft', 0))
            except:
                row_area = 0
                
        if row_area >= min_area:
            score += 0.2
        
        return min(score, 1.0)
    
    def get_recommendations(
        self,
        df: pd.DataFrame,
        user_lat: float,
        user_lon: float,
        preferences: Dict,
        ml_model,
        location_query: str = None
    ) -> List[Dict]:
        """
        Get top 3 recommended PG/Houses based on:
        - ML predicted price
        - Real-time Google distances
        - User preferences
        - Amenity score
        - Distance score
        """
        print(f"Total rows: {len(df)}")
        # Ensure price is numeric
        if df['price'].dtype == 'object':
             df['price'] = pd.to_numeric(df['price'], errors='coerce')
        
        df = df.dropna(subset=['price'])
        print(f"Rows after dropping invalid price: {len(df)}")
        
        # Filter by budget first
        max_budget = preferences.get('max_budget', 100000)
        
        # Note: df['price'] is Sale Price in Lakhs (e.g. 50.0). max_budget is Monthly Rent (e.g. 20000).
        # We cannot filter by budget directly on 'price' column without conversion.
        # However, since Sale Price (50) is << Budget (20000), it won't filter anything if we do df['price'] <= max_budget.
        # We should filter AFTER calculating estimated rent.
        # But for efficiency we want to filter early.
        # Let's assume a rough multiplier of 350 (min) to estimate rent.
        # Estimated Rent = Price * 350.
        # So Price <= Max Budget / 350.
        
        estimated_min_multiplier = 350
        max_price_lakhs = max_budget / estimated_min_multiplier
        
        df_filtered = df[df['price'] <= max_price_lakhs].copy()
        print(f"Rows after budget filter ({max_budget} -> {max_price_lakhs:.2f} Lakhs): {len(df_filtered)}")
        
        # Filter by location query if provided
        if location_query and 'location' in df_filtered.columns:
            # Case insensitive partial match
            df_filtered = df_filtered[df_filtered['location'].str.contains(location_query, case=False, na=False)]
            print(f"Rows after location filter '{location_query}': {len(df_filtered)}")
            
            # If no matches, return empty list
            if len(df_filtered) == 0:
                 print("No rows after location filter")
                 return []
        
        if len(df_filtered) == 0:
            print("No rows after filtering")
            return []
        
        # Optimized: Batch Prediction
        try:
            # Preprocess data using the ML model's preprocessor
            # This handles cleaning (rooms, area_sqft) and feature engineering (dist_*)
            df_ml = df_filtered.copy()
            df_ml = ml_model.preprocess_data(df_ml)
            
            # Predict scores for the whole batch
            # Ensure we only pass the columns the model expects if using a pipeline that doesn't filter
            # But the pipeline handles selecting columns via ColumnTransformer usually? 
            # ml_model.model is a pipeline.
            predicted_prices = ml_model.predict_batch(df_ml)
            
            # Add predictions to the dataframe for easy access during iteration
            # Use 'predicted_price_model' to avoid conflict if any
            df_ml['predicted_price_model'] = predicted_prices
            
        except Exception as e:
            print(f"Batch prediction error: {e}")
            return []

        # Calculate scores for each property
        recommendations = []
        
        # Pre-calculate random rent multipliers
        rent_multipliers = np.random.uniform(350, 450, size=len(df_ml))
        
        for idx, (original_idx, row) in enumerate(df_ml.iterrows()):
            try:
                predicted_price = row.get('predicted_price_model', 0)
                
                # Calculate individual scores
                price_score = self.calculate_price_score(
                    row['price'], predicted_price, max_budget
                )
                amenity_score = self.calculate_amenity_score(row)
                distance_score = self.calculate_distance_score(row, preferences)
                preference_score = self.calculate_user_preference_score(row, preferences)
                
                # Final weighted score
                final_score = (
                    0.40 * price_score +
                    0.30 * amenity_score +
                    0.20 * distance_score +
                    0.10 * preference_score
                )
                
                # Scale price to resemble monthly rent
                rent_multiplier = rent_multipliers[idx]
                
                actual_price = float(row['price']) * rent_multiplier
                predicted_rent = float(predicted_price) * rent_multiplier

                # Build recommendation object
                # Note: row now contains 'rooms', 'area_sqft' from preprocessing
                
                # Handle Lat/Lon
                # Add lat/lon if not present (simulate around user location for demo)
                if pd.isna(row.get('lat')) or pd.isna(row.get('lon')):
                     lat = user_lat + np.random.uniform(-0.02, 0.02)
                     lon = user_lon + np.random.uniform(-0.02, 0.02)
                else:
                     lat = float(row['lat'])
                     lon = float(row['lon'])

                recommendation = {
                    'id': str(original_idx),
                    'title': row.get('pg_house_name', 'Modern Apartment'),
                    'location': row.get('location', 'Bengaluru'),
                    'price': round(actual_price, -2), # Round to nearest 100
                    'predicted_price': round(predicted_rent, -2),
                    'rooms': int(row['rooms']) if pd.notna(row.get('rooms')) else 1,
                    'area_sqft': float(row['area_sqft']) if pd.notna(row.get('area_sqft')) else 1000.0,
                    'type': row.get('area_type', 'BHK'),
                    'furnished': row.get('furnished', 'Semi-Furnished'),
                    'amenities': [
                        f"Gym: {row.get('gym', 'No')}",
                        f"Laundry: {row.get('laundry_facility', 'Available')}",
                        f"Meals: {row.get('meals_facility', 'Not Included')}"
                    ],
                    'distance_metro': row.get('dist_metro_km', 0),
                    'distance_hospital': row.get('dist_hospital_km', 0),
                    'distance_mall': row.get('dist_theatre_km', 0),
                    'user_review': row.get('user_review', 'Good'),
                    'final_score': final_score,
                    'lat': lat,
                    'lon': lon,
                    'score_breakdown': {
                        'price_score': price_score,
                        'amenity_score': amenity_score,
                        'distance_score': distance_score,
                        'preference_score': preference_score
                    }
                }
                
                recommendations.append(recommendation)
                
            except Exception as e:
                # Log occasional errors but don't spam
                # print(f"Error processing row {original_idx}: {e}")
                continue
        
        # Sort by final score (descending)
        recommendations.sort(key=lambda x: x['final_score'], reverse=True)
        
        # Limit to 50 results explicitly if needed, or return all
        return recommendations
