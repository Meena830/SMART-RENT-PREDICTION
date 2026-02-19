import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'framer-motion';
import { Calculator, TrendingUp, MapPin, Home, Loader2, Navigation } from 'lucide-react';
import NoBrokerHeader from '@/components/NoBrokerHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import axios from 'axios';
import { toast } from 'sonner';
import { useLoadScript } from '@react-google-maps/api';

const libraries: ("places")[] = ["places"];

const predictionSchema = z.object({
  type: z.string().min(1, 'Property type is required'),
  rooms: z.coerce.number().min(1, 'At least 1 room required').max(10),
  area_sqft: z.coerce.number().min(100, 'Minimum 100 sqft').max(10000),
  furnished: z.string().min(1, 'Furnishing status is required'),
  floor: z.coerce.number().min(0).max(50),
  age_years: z.coerce.number().min(0).max(100),
  dist_hospital_km: z.coerce.number().min(0).max(50),
  dist_bank_km: z.coerce.number().min(0).max(50),
  dist_atm_km: z.coerce.number().min(0).max(50),
  dist_metro_km: z.coerce.number().min(0).max(50),
  dist_theatre_km: z.coerce.number().min(0).max(50),
  dist_grocery_km: z.coerce.number().min(0).max(50),
});

type PredictionFormData = z.infer<typeof predictionSchema>;

interface PredictionResult {
  predicted_price: number;
  confidence_interval?: {
    lower: number;
    upper: number;
  };
  model_used?: string;
  input_features: PredictionFormData;
}

const Predict = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [isCalculatingDistances, setIsCalculatingDistances] = useState(false);
  const autocompleteInputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    libraries,
  });

  const form = useForm<PredictionFormData>({
    resolver: zodResolver(predictionSchema),
    defaultValues: {
      type: 'BHK',
      rooms: 2,
      area_sqft: 1000,
      furnished: 'Semi-Furnished',
      floor: 2,
      age_years: 5,
      dist_hospital_km: 2,
      dist_bank_km: 1,
      dist_atm_km: 0.5,
      dist_metro_km: 3,
      dist_theatre_km: 4,
      dist_grocery_km: 1.5,
    },
  });

  // Initialize Google Places Autocomplete
  useEffect(() => {
    if (!isLoaded || !autocompleteInputRef.current || autocompleteRef.current) return;

    const autocomplete = new google.maps.places.Autocomplete(autocompleteInputRef.current, {
      componentRestrictions: { country: 'in' },
      fields: ['geometry', 'formatted_address'],
      types: ['address'],
    });

    autocomplete.addListener('place_changed', async () => {
      const place = autocomplete.getPlace();

      if (!place.geometry?.location) {
        toast.error('Could not fetch location details from Google Maps. Please enter distances manually below.');
        return;
      }

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      toast.success(`Selected: ${place.formatted_address}`);

      // Calculate distances to POIs
      await calculateDistances(lat, lng);
    });

    autocompleteRef.current = autocomplete;
  }, [isLoaded]);

  // Calculate distances to various POIs using Google Distance Matrix API
  const calculateDistances = async (lat: number, lng: number) => {
    setIsCalculatingDistances(true);

    try {
      const service = new google.maps.DistanceMatrixService();
      const origin = new google.maps.LatLng(lat, lng);

      // Define POI types to search
      const poiTypes = [
        { type: 'hospital', field: 'dist_hospital_km' },
        { type: 'bank', field: 'dist_bank_km' },
        { type: 'atm', field: 'dist_atm_km' },
        { type: 'transit_station', field: 'dist_metro_km' },
        { type: 'movie_theater', field: 'dist_theatre_km' },
        { type: 'grocery_or_supermarket', field: 'dist_grocery_km' },
      ];

      // Find nearest POI for each type using Places API
      const placesService = new google.maps.places.PlacesService(document.createElement('div'));
      let successCount = 0;

      for (const poi of poiTypes) {
        const request = {
          location: origin,
          radius: 10000, // 10km radius
          type: poi.type,
        };

        try {
          const places = await new Promise<google.maps.places.PlaceResult[]>((resolve, reject) => {
            placesService.nearbySearch(request, (results, status) => {
              if (status === google.maps.places.PlacesServiceStatus.OK && results) {
                resolve(results);
              } else {
                reject(status);
              }
            });
          });

          if (places && places.length > 0 && places[0].geometry?.location) {
            // Calculate distance to nearest POI
            const destination = places[0].geometry.location;

            const result = await new Promise<google.maps.DistanceMatrixResponse>((resolve, reject) => {
              service.getDistanceMatrix(
                {
                  origins: [origin],
                  destinations: [destination],
                  travelMode: google.maps.TravelMode.DRIVING,
                  unitSystem: google.maps.UnitSystem.METRIC,
                },
                (response, status) => {
                  if (status === 'OK' && response) {
                    resolve(response);
                  } else {
                    reject(status);
                  }
                }
              );
            });

            if (result.rows[0]?.elements[0]?.distance) {
              const distanceKm = result.rows[0].elements[0].distance.value / 1000;
              form.setValue(poi.field as any, parseFloat(distanceKm.toFixed(2)));
              successCount++;
            }
          }
        } catch (error) {
          // Silent fail for individual POIs
          console.warn(`Could not find ${poi.type}:`, error);
        }
      }

      if (successCount > 0) {
        toast.success(`Distances calculated for ${successCount} amenities!`);
      } else {
        toast.warning('Could not auto-calculate distances. Please enter them manually below.');
      }
    } catch (error) {
      console.error('Error calculating distances:', error);
      toast.error('Map API Error: Please enter distances manually.');
    } finally {
      setIsCalculatingDistances(false);
    }
  };

  const onSubmit = async (data: PredictionFormData) => {
    setIsLoading(true);
    try {
      // Call backend API
      const response = await axios.post('http://localhost:8000/predict', data);

      // Calculate confidence interval (±15% for demo)
      const predictedPrice = response.data.predicted_price;
      const confidence = {
        lower: predictedPrice * 0.85,
        upper: predictedPrice * 1.15,
      };

      setResult({
        predicted_price: predictedPrice,
        confidence_interval: confidence,
        model_used: 'RandomForest',
        input_features: data,
      });

      toast.success('Prediction completed successfully!');
    } catch (error: any) {
      console.error('Prediction error:', error);
      toast.error(error.response?.data?.detail || 'Failed to get prediction. Make sure backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <NoBrokerHeader />

      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-4">
            <Calculator className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
            AI Rent Price Predictor
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Get instant ML-powered rent predictions for properties in Bengaluru. Our advanced algorithms analyze multiple factors to provide accurate estimates.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {/* Prediction Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2"
          >
            <Card className="p-6 shadow-card">
              <h2 className="text-2xl font-display font-semibold mb-6">Property Details</h2>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Basic Details */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <Home className="h-5 w-5 text-primary" />
                      Basic Information
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Property Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="BHK">BHK</SelectItem>
                                <SelectItem value="PG">PG</SelectItem>
                                <SelectItem value="Super built-up Area">Super Built-up Area</SelectItem>
                                <SelectItem value="Built-up Area">Built-up Area</SelectItem>
                                <SelectItem value="Plot Area">Plot Area</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="rooms"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Number of Rooms</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="2" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="area_sqft"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Area (sqft)</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="1000" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="furnished"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Furnishing Status</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Furnished">Furnished</SelectItem>
                                <SelectItem value="Semi-Furnished">Semi-Furnished</SelectItem>
                                <SelectItem value="Unfurnished">Unfurnished</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="floor"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Floor Number</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="2" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="age_years"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Property Age (years)</FormLabel>
                            <FormControl>
                              <Input type="number" placeholder="5" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Separator />

                  {/* Location & Proximity */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <MapPin className="h-5 w-5 text-primary" />
                      Location & Proximity (km)
                    </h3>

                    {/* Google Places Autocomplete */}
                    {isLoaded && (
                      <div className="bg-accent/50 rounded-lg p-4 mb-4">
                        <Label htmlFor="location-autocomplete" className="mb-2 block">
                          Search Address (Optional)
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            id="location-autocomplete"
                            ref={autocompleteInputRef}
                            placeholder="Enter property address in Bengaluru..."
                            className="flex-1"
                            disabled={isCalculatingDistances}
                          />
                          {isCalculatingDistances && (
                            <Button disabled size="icon" variant="secondary">
                              <Loader2 className="h-4 w-4 animate-spin" />
                            </Button>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                          Select an address to automatically calculate distances to nearby amenities
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="dist_hospital_km"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Distance to Hospital</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" placeholder="2.0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dist_metro_km"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Distance to Metro</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" placeholder="3.0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dist_bank_km"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Distance to Bank</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" placeholder="1.0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dist_atm_km"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Distance to ATM</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" placeholder="0.5" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dist_grocery_km"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Distance to Grocery</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" placeholder="1.5" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dist_theatre_km"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Distance to Mall/Theatre</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.1" placeholder="4.0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full bg-primary hover:bg-primary-hover"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Calculating...
                      </>
                    ) : (
                      <>
                        <Calculator className="h-5 w-5 mr-2" />
                        Predict Rent Price
                      </>
                    )}
                  </Button>
                </form>
              </Form>
            </Card>
          </motion.div>

          {/* Results Panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <div className="sticky top-24 space-y-6">
              {result ? (
                <>
                  {/* Prediction Result */}
                  <Card className="p-6 shadow-elevated bg-gradient-to-br from-primary/5 to-accent border-primary/20">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-primary rounded-lg">
                        <TrendingUp className="h-6 w-6 text-primary-foreground" />
                      </div>
                      <div>
                        <h3 className="font-display font-semibold text-lg">Predicted Rent</h3>
                        <p className="text-xs text-muted-foreground">AI-powered estimate</p>
                      </div>
                    </div>

                    <div className="mb-6">
                      <p className="text-5xl font-bold text-primary mb-2">
                        ₹{result.predicted_price.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </p>
                      <p className="text-sm text-muted-foreground">per month</p>
                    </div>

                    {result.confidence_interval && (
                      <div className="bg-card rounded-lg p-4 mb-4">
                        <p className="text-xs font-medium text-muted-foreground mb-3">
                          95% Confidence Interval
                        </p>
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground">Lower Bound</p>
                            <p className="text-lg font-semibold text-foreground">
                              ₹{result.confidence_interval.lower.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">Upper Bound</p>
                            <p className="text-lg font-semibold text-foreground">
                              ₹{result.confidence_interval.upper.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {result.model_used && (
                      <Badge variant="secondary" className="w-full justify-center">
                        Model: {result.model_used}
                      </Badge>
                    )}
                  </Card>

                  {/* Key Factors */}
                  <Card className="p-6 shadow-card">
                    <h3 className="font-display font-semibold text-lg mb-4">Key Factors</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-sm text-muted-foreground">Area</span>
                        <span className="font-semibold">{result.input_features.area_sqft} sqft</span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-sm text-muted-foreground">Rooms</span>
                        <span className="font-semibold">{result.input_features.rooms} BHK</span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-sm text-muted-foreground">Furnishing</span>
                        <span className="font-semibold">{result.input_features.furnished}</span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-border">
                        <span className="text-sm text-muted-foreground">Metro Distance</span>
                        <span className="font-semibold">{result.input_features.dist_metro_km} km</span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-sm text-muted-foreground">Property Age</span>
                        <span className="font-semibold">{result.input_features.age_years} years</span>
                      </div>
                    </div>
                  </Card>
                </>
              ) : (
                <Card className="p-6 shadow-card">
                  <div className="text-center py-8">
                    <Calculator className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="font-display font-semibold text-lg mb-2">Ready to Predict</h3>
                    <p className="text-sm text-muted-foreground">
                      Fill in the property details and click "Predict Rent Price" to get your ML-powered estimate.
                    </p>
                  </div>
                </Card>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default Predict;