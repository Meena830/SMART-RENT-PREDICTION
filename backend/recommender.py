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
                
                # Get images
                images = self._get_property_images(recommendation['id'])
                recommendation['images'] = images
                recommendation['image'] = images[0]
                
                recommendations.append(recommendation)
                
            except Exception as e:
                # Log occasional errors but don't spam
                # print(f"Error processing row {original_idx}: {e}")
                continue
        
        # Sort by final score (descending)
        recommendations.sort(key=lambda x: x['final_score'], reverse=True)
        
        # Limit to 50 results explicitly if needed, or return all
        return recommendations

    def _get_property_images(self, property_id: str) -> List[str]:
        """
        Get a deterministic set of images (Exterior + Interior) for a property based on its ID.
        Uses Indian-style residential property images.
        """
        # Pool of Indian-style real estate images from Unsplash
        # --- EXTERIOR: Indian apartments, flats, houses, villas (18 photos) ---
        exterior_images = [
            # Indian apartment complex / residential tower
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80",
            # Indian city residential buildings
            "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80",
            # Modern Indian apartment tower
            "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?w=800&q=80",
            # Indian residential complex
            "https://images.unsplash.com/photo-1460317442991-0ec209397118?w=800&q=80",
            # Indian style house with balcony
            "https://images.unsplash.com/photo-1582063289852-62e3ba2747f8?w=800&q=80",
            # Colorful Indian building facade
            "https://images.unsplash.com/photo-1555636222-cae831e670b3?w=800&q=80",
            # Indian flat with terrace
            "https://images.unsplash.com/photo-1567684014761-b65e2e59b9eb?w=800&q=80",
            # Modern Indian villa style
            "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800&q=80",
            # Indian residential street view
            "https://images.unsplash.com/photo-1580216643062-cf460548a66a?w=800&q=80",
            # Gated community in India
            "https://images.unsplash.com/photo-1605146769289-440113cc3d00?w=800&q=80",
            # Luxury Indian apartment tower with pool
            "https://images.unsplash.com/photo-1515263487990-61b07816b324?w=800&q=80",
            # Indian townhouse row
            "https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=800&q=80",
            # Indian apartment with painted exterior
            "https://images.unsplash.com/photo-1580041065738-e72023775cdc?w=800&q=80",
            # Indian flat block with cars parked
            "https://images.unsplash.com/photo-1554995207-c18c203602cb?w=800&q=80",
            # Indian premium villa front gate
            "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80",
            # Indian apartment with garden
            "https://images.unsplash.com/photo-1600566753086-00f18f6b0f30?w=800&q=80",
            # Residential tower evening view
            "https://images.unsplash.com/photo-1448630360428-65456659e233?w=800&q=80",
            # Indian independent house
            "https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800&q=80"
        ]
        
        # --- INTERIOR: Indian-style living rooms, bedrooms, kitchens (16 photos) ---
        interior_images = [
            # Indian style living room with warm tones
            "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=800&q=80",
            # Cozy bedroom with Indian decor
            "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80",
            # Indian kitchen with marble counter
            "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80",
            # Warm living room with sofa
            "https://images.unsplash.com/photo-1585128903994-9788298932a4?w=800&q=80",
            # Bright Indian bedroom
            "https://images.unsplash.com/photo-1617325247661-675e8b37b201?w=800&q=80",
            # Modern Indian modular kitchen  
            "https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=800&q=80",
            # Hall/drawing room Indian flat
            "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80",
            # Indian balcony/veranda view
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80",
            # Dining area Indian home
            "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80",
            # Indian bathroom/washroom
            "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?w=800&q=80",
            # Traditional Indian bedroom with wooden furniture
            "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
            # Indian living room with TV unit
            "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=800&q=80",
            # Indian kitchen with gas stove setup
            "https://images.unsplash.com/photo-1556909190-eccf4a8bf97a?w=800&q=80",
            # Indian study room / work from home space
            "https://images.unsplash.com/photo-1593062096033-9a26b09da705?w=800&q=80",
            # Indian flat corridor/hallway
            "https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?w=800&q=80",
            # Indian bedroom with wardrobe
            "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&q=80"
        ]
        
        # Use ID to seed random selection (deterministic)
        hash_val = hash(property_id)
        
        # Select 1 exterior
        ext_idx = abs(hash_val) % len(exterior_images)
        selected_images = [exterior_images[ext_idx]]
        
        # Select 4 interiors (different rooms) for a richer gallery
        num_interiors = 4
        
        # Rotate hash for subsequent selections to maximize diversity
        current_hash = hash_val
        used_indices = set()
        for _ in range(num_interiors):
            current_hash = hash(str(current_hash) + property_id)
            int_idx = abs(current_hash) % len(interior_images)
            # Avoid duplicate interior images
            attempts = 0
            while int_idx in used_indices and attempts < len(interior_images):
                current_hash = hash(str(current_hash) + str(attempts))
                int_idx = abs(current_hash) % len(interior_images)
                attempts += 1
            used_indices.add(int_idx)
            selected_images.append(interior_images[int_idx])
            
        return selected_images
