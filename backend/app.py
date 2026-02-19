from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import pandas as pd
import numpy as np
from ml_model import MLModel
from recommender import RecommendationEngine
from utils_geo import GeoUtils
import os

app = FastAPI(title="RentPredict API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize components
ml_model = MLModel()
recommender = RecommendationEngine()
geo_utils = GeoUtils()

class PredictionRequest(BaseModel):
    type: str
    rooms: int
    area_sqft: float
    furnished: str
    floor: int
    age_years: float
    dist_hospital_km: float
    dist_bank_km: float
    dist_atm_km: float
    dist_metro_km: float
    dist_theatre_km: float
    dist_grocery_km: float

class RecommendationRequest(BaseModel):
    lat: float
    lon: float
    max_budget: float
    preferences: Dict

@app.get("/")
def read_root():
    return {
        "message": "RentPredict API - House/PG Rent Prediction & Recommendation System",
        "endpoints": {
            "POST /train": "Train ML models and select best one",
            "POST /predict": "Predict rent price for given features",
            "GET /recommend": "Get top 3 recommended properties",
            "GET /pois": "Get nearby POIs for a location"
        }
    }

@app.post("/train")
def train_models():
    """
    Train multiple regression models, compare them, select the best one,
    and save it for future predictions.
    """
    try:
        # Load and preprocess data
        df = pd.read_csv('data/Bengaluru_House_Data_random_filled.csv')
        
        # Train models and get metrics
        results = ml_model.train_multiple_models(df)
        
        return {
            "status": "success",
            "best_model": results["best_model"],
            "metrics": results["metrics"],
            "feature_importance": results["feature_importance"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict")
def predict_price(request: PredictionRequest):
    """
    Predict rental price based on input features using the trained model.
    """
    try:
        features = request.dict()
        predicted_price = ml_model.predict(features)
        
        # Scale to monthly rent (data is sale price in Lakhs)
        rent_multiplier = np.random.uniform(350, 450)
        predicted_rent = float(predicted_price) * rent_multiplier

        return {
            "predicted_price": round(predicted_rent, -2),
            "original_output": float(predicted_price),
            "input_features": features
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/recommend")
def get_recommendations(
    lat: float,
    lon: float,
    max_budget: float = 50000,
    min_rooms: int = 1,
    max_distance_metro: float = 5.0,
    limit: int = 10,
    location_query: Optional[str] = None
):
    """
    Get top 3 recommended PG/Houses based on user preferences and location.
    Uses ML predictions, real-time distances, and scoring algorithm.
    """
    try:
        # Load dataset
        df = pd.read_csv('data/Bengaluru_House_Data_random_filled.csv')
        
        # Get recommendations
        preferences = {
            "max_budget": max_budget,
            "min_rooms": min_rooms,
            "max_distance_metro": max_distance_metro
        }
        
        recommendations = recommender.get_recommendations(
            df=df,
            user_lat=lat,
            user_lon=lon,
            preferences=preferences,
            ml_model=ml_model,
            location_query=location_query
        )
        
        return {
            "status": "success",
            "recommendations": recommendations[:limit]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/pois")
def get_nearby_pois(lat: float, lon: float, poi_type: str = "hospital"):
    """
    Get nearby Points of Interest using Google Places API.
    poi_type: hospital, school, metro_station, bank, atm, grocery_or_supermarket, etc.
    """
    try:
        pois = geo_utils.get_nearby_pois(lat, lon, poi_type)
        return {
            "status": "success",
            "location": {"lat": lat, "lon": lon},
            "poi_type": poi_type,
            "results": pois
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
