import { Card } from '@/components/ui/card';
import { MapPin, AlertCircle } from 'lucide-react';
import { GoogleMap, useLoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import { useState, useMemo, useEffect, useRef } from 'react';
import type { PropertyListing } from '@/pages/Index';
import { Badge } from '@/components/ui/badge';
import { MarkerClusterer, GridAlgorithm } from '@googlemaps/markerclusterer';

interface MapViewProps {
  center: { lat: number; lng: number };
  properties: PropertyListing[];
  onPropertySelect: (property: PropertyListing) => void;
}

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const mapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  mapTypeControl: false,
  streetViewControl: false,
  fullscreenControl: true,
  styles: [
    {
      featureType: 'poi',
      elementType: 'labels',
      stylers: [{ visibility: 'off' }],
    },
  ],
};

const MapView = ({ center, properties, onPropertySelect }: MapViewProps) => {
  const [selectedMarker, setSelectedMarker] = useState<PropertyListing | null>(null);
  const [mapCenter, setMapCenter] = useState(center);
  const mapRef = useRef<google.maps.Map | null>(null);
  const clustererRef = useRef<MarkerClusterer | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);

  // Load Google Maps API
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
  });

  // Memoize map center
  const mapCenterMemo = useMemo(() => mapCenter, [mapCenter]);

  // Update center when props change
  useMemo(() => {
    setMapCenter(center);
  }, [center]);

  // Initialize marker clusterer
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;

    // Clear existing markers and clusterer
    if (clustererRef.current) {
      clustererRef.current.clearMarkers();
    }
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Create new markers
    const newMarkers = properties.map((property) => {
      const marker = new google.maps.Marker({
        position: { lat: property.lat, lng: property.lon },
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="40" height="50" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 0C11.163 0 4 7.163 4 16c0 12 16 34 16 34s16-22 16-34c0-8.837-7.163-16-16-16z" fill="#00BCD4"/>
              <circle cx="20" cy="16" r="6" fill="white"/>
            </svg>
          `),
          scaledSize: new google.maps.Size(30, 40),
        },
      });

      marker.addListener('click', () => {
        setSelectedMarker(property);
        onPropertySelect(property);
      });

      return marker;
    });

    markersRef.current = newMarkers;

    // Create clusterer
    if (clustererRef.current) {
      clustererRef.current.clearMarkers();
    }

    clustererRef.current = new MarkerClusterer({
      map: mapRef.current,
      markers: newMarkers,
      algorithm: new GridAlgorithm({ maxZoom: 15 }),
    });

    return () => {
      if (clustererRef.current) {
        clustererRef.current.clearMarkers();
      }
      markersRef.current.forEach(marker => marker.setMap(null));
    };
  }, [properties, isLoaded, onPropertySelect]);

  const onMapLoad = (map: google.maps.Map) => {
    mapRef.current = map;
  };

  if (loadError) {
    return (
      <Card className="overflow-hidden shadow-card h-[500px]">
        <div className="relative w-full h-full bg-gradient-to-br from-accent to-muted flex items-center justify-center">
          <div className="text-center p-6">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="font-display font-semibold text-lg mb-2">Map Error</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Failed to load Google Maps. Please check your API key configuration.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (!isLoaded) {
    return (
      <Card className="overflow-hidden shadow-card h-[500px]">
        <div className="relative w-full h-full bg-gradient-to-br from-accent to-muted flex items-center justify-center">
          <div className="text-center p-6">
            <MapPin className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
            <h3 className="font-display font-semibold text-lg mb-2">Loading Map...</h3>
          </div>
        </div>
      </Card>
    );
  }

  // No API key provided
  if (!import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
    return (
      <Card className="overflow-hidden shadow-card h-[500px]">
        <div className="relative w-full h-full bg-gradient-to-br from-accent to-muted flex items-center justify-center">
          <div className="text-center p-6">
            <MapPin className="h-12 w-12 text-primary mx-auto mb-4" />
            <h3 className="font-display font-semibold text-lg mb-2">Interactive Map</h3>
            <p className="text-sm text-muted-foreground max-w-xs mb-4">
              Add your Google Maps API key to enable real-time property locations and nearby POI markers
            </p>
            <div className="bg-card rounded-lg p-4 text-left text-xs">
              <p className="font-mono text-muted-foreground mb-2">Add to .env:</p>
              <code className="block bg-muted p-2 rounded">
                VITE_GOOGLE_MAPS_API_KEY=your_key_here
              </code>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden shadow-card h-[500px]">
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={mapCenterMemo}
        zoom={12}
        options={mapOptions}
        onLoad={onMapLoad}
      >
        {/* Info Window */}
        {selectedMarker && (
          <InfoWindow
            position={{ lat: selectedMarker.lat, lng: selectedMarker.lon }}
            onCloseClick={() => setSelectedMarker(null)}
          >
            <div className="p-2 max-w-xs">
              <h4 className="font-display font-semibold text-sm mb-1">
                {selectedMarker.title}
              </h4>
              <p className="text-xs text-muted-foreground mb-2">
                {selectedMarker.location}
              </p>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary" className="text-xs">
                  {selectedMarker.rooms} BHK
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {selectedMarker.area_sqft} sqft
                </Badge>
              </div>
              <p className="text-lg font-bold text-primary">
                ₹{selectedMarker.price.toLocaleString()}
                <span className="text-xs font-normal text-muted-foreground">/mo</span>
              </p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </Card>
  );
};

export default MapView;
