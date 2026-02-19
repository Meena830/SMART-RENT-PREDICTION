import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.svm import SVR
import xgboost as xgb
import joblib
import os

def convert_sqft_to_num(x):
    if isinstance(x, (int, float)):
        return x
    if pd.isna(x):
        return None
    x = str(x).strip()
    try:
        # Range: '1000 - 2000'
        if '-' in x:
            tokens = x.split('-')
            if len(tokens) == 2:
                return (float(tokens[0]) + float(tokens[1])) / 2
        # Units
        if 'Sq. Meter' in x:
            return float(x.replace('Sq. Meter', '')) * 10.7639
        if 'Sq. Yards' in x:
            return float(x.replace('Sq. Yards', '')) * 9.0
        if 'Perch' in x:
            return float(x.replace('Perch', '')) * 272.25
        if 'Acres' in x:
            return float(x.replace('Acres', '')) * 43560.0
        if 'Guntha' in x:
            return float(x.replace('Guntha', '')) * 1089.0
        if 'Cents' in x:
            return float(x.replace('Cents', '')) * 435.6
        if 'Grounds' in x:
            return float(x.replace('Grounds', '')) * 2400.0
            
        return float(x)
    except:
        return None

class MLModel:
    def __init__(self):
        self.model = None
        self.preprocessor = None
        self.feature_names = [
            'type', 'rooms', 'area_sqft', 'furnished', 'floor', 'age_years',
            'dist_hospital_km', 'dist_bank_km', 'dist_atm_km', 'dist_metro_km',
            'dist_theatre_km', 'dist_grocery_km'
        ]
        self.model_path = 'model/bengaluru_price_model.joblib'
        
    def preprocess_data(self, df):
        """
        Preprocess data exactly as in the notebook:
        - Extract numeric features
        - One-hot encode categorical features
        - StandardScaler for numeric features
        """
        # Parse size to get number of rooms
        if 'size' in df.columns:
            df['rooms'] = df['size'].str.extract(r'(\d+)').astype(float)
        
        # Convert total_sqft to numeric
        # Convert total_sqft to numeric
        if 'total_sqft' in df.columns:
            df['area_sqft'] = df['total_sqft'].apply(convert_sqft_to_num)
        
        # Create age_years if not present
        if 'age_years' not in df.columns:
            df['age_years'] = 5  # default
            
        # Create distance columns if not present (placeholder values)
        distance_cols = ['dist_hospital_km', 'dist_bank_km', 'dist_atm_km', 
                        'dist_metro_km', 'dist_theatre_km', 'dist_grocery_km']
        for col in distance_cols:
            if col not in df.columns:
                df[col] = np.random.uniform(0.5, 10, size=len(df))
        
        # Parse furnished status
        # Parse furnished status
        if 'furnished' not in df.columns:
            if 'furnishing_status' in df.columns:
                df['furnished'] = df['furnishing_status']
            else:
                # Default if missing
                df['furnished'] = 'Semi-Furnished'
        
        # Floor info
        if 'floor' not in df.columns:
            df['floor'] = 1
            
        # Type info
        if 'type' not in df.columns:
            if 'area_type' in df.columns:
                df['type'] = df['area_type']
            else:
                df['type'] = 'Super built-up  Area'
        
        return df
    
    def build_preprocessor(self):
        """
        Build preprocessing pipeline exactly as in notebook:
        - OneHotEncoder for categorical (type)
        - StandardScaler for numeric features
        """
        numeric_features = ['rooms', 'area_sqft', 'floor', 'age_years',
                           'dist_hospital_km', 'dist_bank_km', 'dist_atm_km',
                           'dist_metro_km', 'dist_theatre_km', 'dist_grocery_km']
        
        categorical_features = ['type', 'furnished']
        
        preprocessor = ColumnTransformer(
            transformers=[
                ('num', StandardScaler(), numeric_features),
                ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
            ]
        )
        
        return preprocessor
    
    def train_multiple_models(self, df):
        """
        Train multiple regression models, compare them, and select the best one.
        Returns metrics and best model name.
        """
        # Preprocess
        df = self.preprocess_data(df)
        
        # Prepare features and target
        X = df[self.feature_names]
        y = df['price'] if 'price' in df.columns else df['exact_price']
        
        # Drop NaN
        mask = ~(X.isna().any(axis=1) | y.isna())
        X = X[mask]
        y = y[mask]
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        
        # Build preprocessor
        self.preprocessor = self.build_preprocessor()
        
        # Define models to compare
        models = {
            'RandomForest': RandomForestRegressor(
                n_estimators=100,
                max_depth=15,
                random_state=42,
                n_jobs=-1
            ),
            'LinearRegression': LinearRegression(),
            'XGBoost': xgb.XGBRegressor(
                n_estimators=100,
                max_depth=8,
                learning_rate=0.1,
                random_state=42
            ),
            'GradientBoosting': GradientBoostingRegressor(
                n_estimators=100,
                max_depth=5,
                random_state=42
            )
        }
        
        # Train and evaluate each model
        results = {}
        best_model_name = None
        best_rmse = float('inf')
        
        for name, model in models.items():
            # Create pipeline
            pipeline = Pipeline([
                ('preprocessor', self.preprocessor),
                ('regressor', model)
            ])
            
            # Train
            pipeline.fit(X_train, y_train)
            
            # Predict
            y_pred = pipeline.predict(X_test)
            
            # Metrics
            rmse = np.sqrt(mean_squared_error(y_test, y_pred))
            r2 = r2_score(y_test, y_pred)
            mae = mean_absolute_error(y_test, y_pred)
            
            results[name] = {
                'rmse': rmse,
                'r2': r2,
                'mae': mae
            }
            
            # Track best model
            if rmse < best_rmse:
                best_rmse = rmse
                best_model_name = name
                self.model = pipeline
        
        # Save best model
        os.makedirs('model', exist_ok=True)
        joblib.dump(self.model, self.model_path)
        
        # Get feature importance (for tree-based models)
        feature_importance = {}
        if hasattr(self.model.named_steps['regressor'], 'feature_importances_'):
            importances = self.model.named_steps['regressor'].feature_importances_
            # Get feature names after preprocessing
            feature_names_transformed = []
            for i, name in enumerate(self.feature_names):
                if name in ['type', 'furnished']:
                    feature_names_transformed.append(name)
                else:
                    feature_names_transformed.append(name)
            
            # Map to top features
            top_indices = np.argsort(importances)[-10:]
            for idx in top_indices:
                if idx < len(feature_names_transformed):
                    feature_importance[feature_names_transformed[idx]] = float(importances[idx])
        
        return {
            'best_model': best_model_name,
            'metrics': results,
            'feature_importance': feature_importance
        }
    
    def predict(self, features_dict):
        """
        Make prediction using the trained model.
        features_dict should contain all required features.
        """
        # Load model if not loaded
        if self.model is None:
            if os.path.exists(self.model_path):
                self.model = joblib.load(self.model_path)
            else:
                raise ValueError("Model not trained. Please train the model first.")
        
        # Create dataframe from features
        df = pd.DataFrame([features_dict])
        
        # Predict
        prediction = self.model.predict(df)
        
        return prediction[0]

    def predict_batch(self, df):
        """
        Predict for a whole dataframe.
        """
        # Load model if not loaded
        if self.model is None:
            if os.path.exists(self.model_path):
                self.model = joblib.load(self.model_path)
            else:
                raise ValueError("Model not trained. Please train the model first.")
        
        return self.model.predict(df)
