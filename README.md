# RentPredict - AI-Powered House/PG Rent Prediction & Recommendation System

<div align="center">

![RentPredict Logo](https://via.placeholder.com/800x200/00BCD4/FFFFFF?text=RentPredict+AI)

**Full-Stack ML Application for Bengaluru Property Rental Market**

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Google Maps](https://img.shields.io/badge/Google%20Maps-4285F4?style=for-the-badge&logo=google-maps&logoColor=white)](https://developers.google.com/maps)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [ML Pipeline](#ml-pipeline)
- [Recommendation Engine](#recommendation-engine)
- [Screenshots](#screenshots)
- [License](#license)

---

## 🎯 Overview

**RentPredict** is a complete full-stack application that combines machine learning, real-time location services, and modern web technologies to help users find the perfect rental property in Bengaluru. The system uses advanced ML algorithms to predict rental prices and provides intelligent recommendations based on user preferences, budget, and location.

### Key Highlights

✅ **ML-Powered Price Prediction** - Multiple regression models (RandomForest, XGBoost, LinearRegression, GradientBoosting)  
✅ **Smart Recommendations** - Top 3 property suggestions using multi-factor scoring algorithm  
✅ **Real-Time Google Maps Integration** - Interactive maps, POI markers, distance calculations  
✅ **NoBroker-Inspired UI** - Clean, modern, card-based interface  
✅ **RESTful API** - FastAPI backend with comprehensive endpoints  
✅ **Production-Ready** - Dockerized, scalable, and well-documented

---

## 🚀 Features

### For Users
- 🔮 **Accurate Rent Prediction** - Get ML-powered price estimates for any property configuration
- 🏠 **Smart Property Search** - Find properties by location, budget, rooms, furnishing, etc.
- 🗺️ **Interactive Maps** - Visualize properties and nearby amenities on Google Maps
- ⭐ **AI Recommendations** - Receive top 3 personalized property suggestions
- 📊 **Price Analysis** - Compare predicted vs actual prices to identify great deals
- 🏥 **Nearby POIs** - View distances to metro, hospitals, malls, schools, etc.

### For Developers
- 📡 **RESTful API** - Well-documented FastAPI endpoints
- 🤖 **Multiple ML Models** - Compare RandomForest, XGBoost, LinearRegression, etc.
- 🧪 **Feature Engineering** - Distance calculations, amenity scoring, preference matching
- 🔄 **Real-Time Data** - Google Maps APIs for geocoding, places, and distances
- 📦 **Easy Deployment** - Docker support, environment configuration
- 📈 **Model Metrics** - RMSE, R², MAE, feature importance

---

## 🏗️ Architecture

```mermaid
graph TB
    subgraph Frontend
        A[React App] --> B[NoBroker UI Components]
        B --> C[Google Maps Integration]
    end
    
    subgraph Backend
        D[FastAPI Server] --> E[ML Model Service]
        D --> F[Recommendation Engine]
        D --> G[Geo Utils Service]
    end
    
    subgraph Data Layer
        H[Bengaluru Dataset CSV]
        I[Trained ML Models]
        J[Geocoding Cache]
    end
    
    subgraph External APIs
        K[Google Maps API]
        L[Google Places API]
        M[Distance Matrix API]
    end
    
    A -->|HTTP Requests| D
    E -->|Load/Save| I
    F -->|Read| H
    G -->|Query| K
    G -->|Query| L
    G -->|Query| M
    G -->|Cache| J
```

---

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern UI library
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first styling
- **Framer Motion** - Smooth animations
- **shadcn/ui** - Beautiful component library
- **@react-google-maps/api** - Google Maps integration
- **Axios** - HTTP client

### Backend
- **FastAPI** - High-performance Python framework
- **scikit-learn** - Machine learning algorithms
- **XGBoost** - Gradient boosting library
- **pandas** - Data manipulation
- **NumPy** - Numerical computing
- **googlemaps** - Google Maps Python client
- **Pydantic** - Data validation

### DevOps
- **Docker** - Containerization
- **Uvicorn** - ASGI server
- **Vite** - Frontend build tool

---

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- Python 3.9+
- Google Maps API key
- Git

### Step 1: Clone Repository
```bash
git clone <YOUR_GIT_URL>
cd rentpredict
```

### Step 2: Frontend Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Step 3: Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Start FastAPI server
python app.py
```

### Step 4: Configure Environment Variables

**Frontend (.env in root directory):**
```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

**Backend (.env in backend directory):**
```env
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

---

## ⚙️ Configuration

### Google Maps API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable the following APIs:
   - **Maps JavaScript API**
   - **Places API**
   - **Distance Matrix API**
   - **Geocoding API**
4. Create API key under "Credentials"
5. Add API key to `.env` file

### Model Training

Train the ML models using your dataset:

```bash
cd backend
python -c "from ml_model import MLModel; import pandas as pd; model = MLModel(); df = pd.read_csv('data/Bengaluru_House_Data_random_filled.csv'); model.train_multiple_models(df)"
```

Or use the API endpoint:
```bash
curl -X POST http://localhost:8000/train
```

---

## 📖 Usage

### Web Application

1. **Start Both Servers**
   ```bash
   # Terminal 1 - Frontend
   npm run dev
   
   # Terminal 2 - Backend
   cd backend && python app.py
   ```

2. **Access Application**
   - Frontend: http://localhost:8080
   - API Docs: http://localhost:8000/docs

3. **Search Properties**
   - Enter location in search bar
   - Apply filters (budget, rooms, furnishing)
   - View properties on map
   - Click cards for detailed view

4. **Get Recommendations**
   - Select location on map
   - Set your budget and preferences
   - View AI-recommended top 3 properties

### API Usage

#### Predict Rent Price
```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "type": "BHK",
    "rooms": 2,
    "area_sqft": 1200,
    "furnished": "Furnished",
    "floor": 3,
    "age_years": 5,
    "dist_hospital_km": 2.5,
    "dist_bank_km": 1.0,
    "dist_atm_km": 0.5,
    "dist_metro_km": 3.0,
    "dist_theatre_km": 4.0,
    "dist_grocery_km": 1.5
  }'
```

#### Get Recommendations
```bash
curl "http://localhost:8000/recommend?lat=12.9716&lon=77.5946&max_budget=50000&min_rooms=2&max_distance_metro=5.0"
```

#### Get Nearby POIs
```bash
curl "http://localhost:8000/pois?lat=12.9716&lon=77.5946&poi_type=hospital"
```

---

## 📡 API Documentation

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API information and available endpoints |
| POST | `/train` | Train ML models and select best performer |
| POST | `/predict` | Predict rental price for given features |
| GET | `/recommend` | Get top 3 recommended properties |
| GET | `/pois` | Get nearby points of interest |

### Request/Response Examples

#### POST /train

**Response:**
```json
{
  "status": "success",
  "best_model": "RandomForest",
  "metrics": {
    "RandomForest": {
      "rmse": 12.45,
      "r2": 0.89,
      "mae": 8.32
    },
    "XGBoost": {
      "rmse": 13.21,
      "r2": 0.87,
      "mae": 9.01
    }
  },
  "feature_importance": {
    "area_sqft": 0.35,
    "rooms": 0.22,
    "dist_metro_km": 0.18
  }
}
```

#### POST /predict

**Request:**
```json
{
  "type": "BHK",
  "rooms": 3,
  "area_sqft": 1500,
  "furnished": "Semi-Furnished",
  "floor": 5,
  "age_years": 3,
  "dist_hospital_km": 1.5,
  "dist_bank_km": 0.8,
  "dist_atm_km": 0.3,
  "dist_metro_km": 2.0,
  "dist_theatre_km": 3.5,
  "dist_grocery_km": 1.0
}
```

**Response:**
```json
{
  "predicted_price": 45230.50,
  "input_features": { ... }
}
```

#### GET /recommend

**Query Parameters:**
- `lat` (float): User latitude
- `lon` (float): User longitude
- `max_budget` (float): Maximum monthly budget
- `min_rooms` (int): Minimum number of rooms
- `max_distance_metro` (float): Max distance to metro in km

**Response:**
```json
{
  "status": "success",
  "recommendations": [
    {
      "id": "123",
      "title": "CosyCorner PG",
      "location": "Marathahalli",
      "price": 38000,
      "predicted_price": 42000,
      "rooms": 2,
      "area_sqft": 1200,
      "final_score": 0.87,
      "score_breakdown": {
        "price_score": 0.92,
        "amenity_score": 0.85,
        "distance_score": 0.80,
        "preference_score": 0.90
      }
    }
  ]
}
```

---

## 🤖 ML Pipeline

### Data Preprocessing

1. **Feature Extraction**
   - Parse `size` column to extract number of rooms
   - Convert `total_sqft` to numeric `area_sqft`
   - Create `age_years` from property age
   - Extract furnishing status
   
2. **Distance Features**
   - Use Google Distance Matrix API for real-time distances
   - Calculate distances to: hospitals, banks, ATMs, metro, malls, grocery stores
   
3. **Feature Engineering**
   ```python
   numeric_features = ['rooms', 'area_sqft', 'floor', 'age_years',
                      'dist_hospital_km', 'dist_bank_km', 'dist_atm_km',
                      'dist_metro_km', 'dist_theatre_km', 'dist_grocery_km']
   
   categorical_features = ['type', 'furnished']
   ```

### Model Training

**Pipeline:**
```python
Pipeline([
    ('preprocessor', ColumnTransformer([
        ('num', StandardScaler(), numeric_features),
        ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
    ])),
    ('regressor', RandomForestRegressor(
        n_estimators=100,
        max_depth=15,
        random_state=42
    ))
])
```

**Models Compared:**
- RandomForestRegressor
- XGBoost
- LinearRegression
- GradientBoostingRegressor

**Evaluation Metrics:**
- RMSE (Root Mean Squared Error)
- R² Score
- MAE (Mean Absolute Error)

---

## 🎯 Recommendation Engine

### Scoring Algorithm

The recommendation engine uses a weighted scoring system:

```
final_score = 0.40 × price_score +
             0.30 × amenity_score +
             0.20 × distance_score +
             0.10 × user_preference_score
```

### Score Components

#### 1. Price Score (40%)
- Budget compliance (within user's max budget)
- Price deviation (predicted vs actual)
- Good deal bonus (actual < predicted)

#### 2. Amenity Score (30%)
- Gym availability (+0.20)
- Laundry facility (+0.15)
- Meals included (+0.25)
- User reviews (Excellent: +0.30, Good: +0.20)

#### 3. Distance Score (20%)
- Metro proximity (50% weight)
- Hospital proximity (30% weight)
- Grocery store proximity (20% weight)
- Inverse distance normalization

#### 4. User Preference Score (10%)
- Room count match
- Furnishing preference
- Area requirements
- Location preferences

### Output

Top 3 properties ranked by `final_score`, with full details including:
- Original dataset attributes
- ML predicted price
- Real-time Google distances
- Amenity breakdown
- Score explanation

---

## 📸 Screenshots

### Home Page - Property Search
![Home Page](https://via.placeholder.com/1200x600/00BCD4/FFFFFF?text=Property+Search+Interface)

### Filter Panel & Listings
![Filters](https://via.placeholder.com/1200x600/00BCD4/FFFFFF?text=Smart+Filters+%26+Results)

### Property Details Drawer
![Details](https://via.placeholder.com/1200x600/00BCD4/FFFFFF?text=Property+Details+View)

### AI Recommendations
![Recommendations](https://via.placeholder.com/1200x600/00BCD4/FFFFFF?text=AI-Powered+Recommendations)

---

## 🚀 Deployment

### Docker Deployment

**Build and Run:**
```bash
# Build image
docker build -t rentpredict-backend ./backend

# Run container
docker run -d -p 8000:8000 \
  -e GOOGLE_MAPS_API_KEY=your_key_here \
  rentpredict-backend
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - GOOGLE_MAPS_API_KEY=${GOOGLE_MAPS_API_KEY}
  
  frontend:
    build: .
    ports:
      - "8080:8080"
    depends_on:
      - backend
```

---

## 📄 License

This project is licensed under the MIT License.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📞 Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Contact the development team

---

<div align="center">

**Built with ❤️ using React, FastAPI, and Machine Learning**

</div>
