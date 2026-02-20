import { useState, useEffect } from 'react';
import NoBrokerHeader from '@/components/NoBrokerHeader';
import SearchBar from '@/components/SearchBar';
import FilterPanel from '@/components/FilterPanel';
import ListingCard from '@/components/ListingCard';
import MapView from '@/components/MapView';
import RecommendationPanel from '@/components/RecommendationPanel';
import DrawerDetails from '@/components/DrawerDetails';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useToast } from '@/components/ui/use-toast';

export interface PropertyListing {
  id: string;
  title: string;
  price: number;
  predictedPrice?: number;
  area_sqft: number;
  rooms: number;
  type: string;
  furnished: string;
  location: string;
  lat: number;
  lon: number;
  amenities: string[];
  image: string;
  images?: string[];
  distance_metro?: number;
  distance_hospital?: number;
  distance_mall?: number;
}

const Index = () => {
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [recommendations, setRecommendations] = useState<PropertyListing[]>([]);
  const [mapCenter, setMapCenter] = useState({ lat: 12.9716, lng: 77.5946 });
  const [filters, setFilters] = useState({
    minPrice: 0,
    maxPrice: 100000,
    rooms: 0,
    furnished: 'any',
    propertyType: 'any',
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Load initial listings (simulate search for "Bengaluru")
  useEffect(() => {
    handleSearch('Bengaluru');
  }, []);

  const handleSearch = async (query: string) => {
    setIsLoading(true);
    try {
      // 1. Geocode the location
      const geocoder = new google.maps.Geocoder();

      let lat = mapCenter.lat;
      let lng = mapCenter.lng;

      try {
        const results = await new Promise<google.maps.GeocoderResult[]>((resolve, reject) => {
          geocoder.geocode({ address: query + ', Karnataka' }, (results, status) => {
            if (status === 'OK' && results && results[0]) {
              resolve(results);
            } else {
              reject(status);
            }
          });
        });

        if (results && results[0]) {
          lat = results[0].geometry.location.lat();
          lng = results[0].geometry.location.lng();
          setMapCenter({ lat, lng });
        }
      } catch (e) {
        console.warn('Geocoding failed, using default location', e);
      }

      // 2. Fetch listings from backend
      const response = await axios.get('http://localhost:8000/recommend', {
        params: {
          lat: lat,
          lon: lng,
          limit: 50,
          location_query: query,
          max_budget: filters.maxPrice || 100000,
          min_rooms: filters.rooms || 1
        }
      });

      if (response.data.status === 'success') {
        const backendListings = response.data.recommendations.map((item: any) => ({
          id: item.id,
          title: item.title,
          price: item.price,
          predictedPrice: item.predicted_price,
          area_sqft: item.area_sqft,
          rooms: item.rooms,
          type: item.type,
          furnished: item.furnished,
          location: item.location,
          lat: item.lat || lat, // Fallback if backend doesn't send
          lon: item.lon || lng,
          amenities: item.amenities || [],
          image: item.image || "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80",
          images: item.images || ["https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80"],
          distance_metro: item.distance_metro,
          distance_hospital: item.distance_hospital,
          distance_mall: item.distance_mall
        }));

        setListings(backendListings);
        setRecommendations(backendListings.slice(0, 3));
      }

    } catch (error) {
      console.error("Search failed:", error);
      toast({
        title: "Error fetching properties",
        description: "Could not fetch properties for this location.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <NoBrokerHeader />

      <main className="container mx-auto px-4 py-6">
        <SearchBar
          onSearch={handleSearch}
          onLocationSelect={(loc) => setMapCenter(loc)}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          {/* Filter Panel - Left Sidebar */}
          <aside className="lg:col-span-3">
            <FilterPanel
              filters={filters}
              onFiltersChange={setFilters}
            />
          </aside>

          {/* Main Content Area */}
          <section className="lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-display font-bold text-foreground">
                  Properties in Bengaluru
                </h2>
                <span className="text-sm text-muted-foreground">
                  {listings.length} properties found
                </span>
              </div>

              {/* Listings */}
              <div className="space-y-4 max-h-[calc(100vh-280px)] overflow-y-auto pr-2">
                {isLoading ? (
                  <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : listings.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center py-12"
                  >
                    <p className="text-muted-foreground">
                      No properties found. Try a different search.
                    </p>
                  </motion.div>
                ) : (
                  listings.map((property, index) => (
                    <motion.div
                      key={property.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <ListingCard
                        property={property}
                        onClick={() => setSelectedProperty(property)}
                      />
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* Map View - Right Sidebar */}
          <aside className="lg:col-span-3">
            <div className="sticky top-6">
              <MapView
                center={mapCenter}
                properties={listings}
                onPropertySelect={setSelectedProperty}
              />
            </div>
          </aside>
        </div>

        {/* Recommendations Section */}
        {recommendations.length > 0 && (
          <RecommendationPanel
            recommendations={recommendations}
            onPropertyClick={setSelectedProperty}
          />
        )}
      </main>

      {/* Property Details Drawer */}
      <DrawerDetails
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </div>
  );
};

export default Index;
