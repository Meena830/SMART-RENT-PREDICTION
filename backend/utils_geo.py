import os
import json
import googlemaps
from typing import Dict, List, Optional

class GeoUtils:
    """
    Utility class for Google Maps APIs:
    - Geocoding API (address to lat/lon)
    - Places API (nearby POIs)
    - Distance Matrix API (distances between points)
    """
    
    def __init__(self):
        # API key should be set as environment variable
        self.api_key = os.getenv('GOOGLE_MAPS_API_KEY', '')
        self.gmaps = None
        
        if self.api_key:
            try:
                self.gmaps = googlemaps.Client(key=self.api_key)
            except Exception as e:
                print(f"Warning: Could not initialize Google Maps client: {e}")
        
        self.cache_file = 'data/geocode_cache.json'
        self.cache = self.load_cache()
    
    def load_cache(self) -> Dict:
        """Load geocoding cache from file."""
        if os.path.exists(self.cache_file):
            with open(self.cache_file, 'r') as f:
                return json.load(f)
        return {}
    
    def save_cache(self):
        """Save geocoding cache to file."""
        os.makedirs(os.path.dirname(self.cache_file), exist_ok=True)
        with open(self.cache_file, 'w') as f:
            json.dump(self.cache, f, indent=2)
    
    def geocode_address(self, address: str) -> Optional[Dict]:
        """
        Convert address to lat/lon using Geocoding API.
        Uses cache to avoid repeated API calls.
        """
        # Check cache
        if address in self.cache:
            return self.cache[address]
        
        if not self.gmaps:
            # Return default Bengaluru coordinates if no API
            return {'lat': 12.9716, 'lon': 77.5946}
        
        try:
            result = self.gmaps.geocode(address)
            if result:
                location = result[0]['geometry']['location']
                coords = {'lat': location['lat'], 'lon': location['lng']}
                
                # Cache result
                self.cache[address] = coords
                self.save_cache()
                
                return coords
        except Exception as e:
            print(f"Geocoding error for {address}: {e}")
        
        return None
    
    def get_nearby_pois(
        self,
        lat: float,
        lon: float,
        poi_type: str = 'hospital',
        radius: int = 5000
    ) -> List[Dict]:
        """
        Get nearby Points of Interest using Google Places API.
        
        poi_type options:
        - hospital, school, bank, atm, metro_station, bus_station
        - grocery_or_supermarket, shopping_mall, gym, restaurant
        """
        if not self.gmaps:
            return []
        
        try:
            result = self.gmaps.places_nearby(
                location=(lat, lon),
                radius=radius,
                type=poi_type
            )
            
            pois = []
            for place in result.get('results', [])[:10]:  # Limit to 10 results
                pois.append({
                    'name': place.get('name', ''),
                    'lat': place['geometry']['location']['lat'],
                    'lon': place['geometry']['location']['lng'],
                    'address': place.get('vicinity', ''),
                    'rating': place.get('rating', 0),
                    'types': place.get('types', [])
                })
            
            return pois
            
        except Exception as e:
            print(f"Places API error: {e}")
            return []
    
    def calculate_distance(
        self,
        origin_lat: float,
        origin_lon: float,
        dest_lat: float,
        dest_lon: float
    ) -> Optional[float]:
        """
        Calculate distance between two points using Distance Matrix API.
        Returns distance in kilometers.
        """
        if not self.gmaps:
            # Fallback: Haversine formula
            return self._haversine_distance(
                origin_lat, origin_lon, dest_lat, dest_lon
            )
        
        try:
            result = self.gmaps.distance_matrix(
                origins=(origin_lat, origin_lon),
                destinations=(dest_lat, dest_lon),
                mode='driving'
            )
            
            if result['rows'][0]['elements'][0]['status'] == 'OK':
                distance_meters = result['rows'][0]['elements'][0]['distance']['value']
                return distance_meters / 1000.0  # Convert to km
                
        except Exception as e:
            print(f"Distance Matrix API error: {e}")
        
        return self._haversine_distance(origin_lat, origin_lon, dest_lat, dest_lon)
    
    def _haversine_distance(
        self,
        lat1: float,
        lon1: float,
        lat2: float,
        lon2: float
    ) -> float:
        """
        Calculate distance between two points using Haversine formula.
        Returns distance in kilometers.
        """
        from math import radians, sin, cos, sqrt, atan2
        
        R = 6371  # Earth radius in km
        
        lat1_rad = radians(lat1)
        lat2_rad = radians(lat2)
        delta_lat = radians(lat2 - lat1)
        delta_lon = radians(lon2 - lon1)
        
        a = sin(delta_lat/2)**2 + cos(lat1_rad) * cos(lat2_rad) * sin(delta_lon/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        
        distance = R * c
        return distance
