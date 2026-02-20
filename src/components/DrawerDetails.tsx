import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { MapPin, Home, Ruler, Calendar, Phone, Mail } from 'lucide-react';
import type { PropertyListing } from '@/pages/Index';

interface DrawerDetailsProps {
  property: PropertyListing | null;
  onClose: () => void;
}

const DrawerDetails = ({ property, onClose }: DrawerDetailsProps) => {
  if (!property) return null;

  return (
    <Sheet open={!!property} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl font-display">{property.title}</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Image Gallery */}
          <div className="space-y-2">
            <div className="rounded-lg overflow-hidden">
              <img
                src={property.images?.[0] || property.image || "/placeholder.svg"}
                alt={property.title}
                className="w-full h-64 object-cover"
              />
            </div>
            {property.images && property.images.length > 1 && (
              <div className="grid grid-cols-3 gap-2">
                {property.images.slice(1).map((img, idx) => (
                  <div key={idx} className="rounded-md overflow-hidden h-20">
                    <img
                      src={img}
                      alt={`${property.title} - ${idx + 2}`}
                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Price Section */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-4xl font-bold text-primary">₹{property.price.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">per month</p>
            </div>
            {property.predictedPrice && (
              <div className="text-right">
                <p className="text-sm text-muted-foreground">ML Predicted</p>
                <p className="text-2xl font-semibold text-foreground">
                  ₹{property.predictedPrice.toLocaleString()}
                </p>
                <p className={`text-xs ${property.price < property.predictedPrice ? 'text-green-600' : 'text-amber-600'}`}>
                  {property.price < property.predictedPrice ? 'Great Deal!' : 'Above Market'}
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* Key Details */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-accent rounded-lg">
              <Home className="h-6 w-6 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Rooms</p>
              <p className="text-lg font-semibold">{property.rooms} BHK</p>
            </div>
            <div className="text-center p-4 bg-accent rounded-lg">
              <Ruler className="h-6 w-6 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Area</p>
              <p className="text-lg font-semibold">{property.area_sqft} sqft</p>
            </div>
            <div className="text-center p-4 bg-accent rounded-lg">
              <Calendar className="h-6 w-6 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Type</p>
              <p className="text-lg font-semibold">{property.type}</p>
            </div>
          </div>

          {/* Location */}
          <div>
            <h3 className="font-display font-semibold text-lg mb-3">Location</h3>
            <div className="flex items-start gap-2 text-muted-foreground">
              <MapPin className="h-5 w-5 mt-0.5 text-primary" />
              <p>{property.location}</p>
            </div>
          </div>

          {/* Amenities */}
          <div>
            <h3 className="font-display font-semibold text-lg mb-3">Amenities</h3>
            <div className="flex flex-wrap gap-2">
              {property.amenities.map((amenity) => (
                <Badge key={amenity} variant="secondary">
                  {amenity}
                </Badge>
              ))}
            </div>
          </div>

          {/* Nearby POIs */}
          <div>
            <h3 className="font-display font-semibold text-lg mb-3">Nearby Places</h3>
            <div className="space-y-2">
              {property.distance_metro && (
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm">🚇 Nearest Metro</span>
                  <span className="font-semibold">{property.distance_metro} km</span>
                </div>
              )}
              {property.distance_hospital && (
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm">🏥 Hospital</span>
                  <span className="font-semibold">{property.distance_hospital} km</span>
                </div>
              )}
              {property.distance_mall && (
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm">🛒 Shopping Mall</span>
                  <span className="font-semibold">{property.distance_mall} km</span>
                </div>
              )}
            </div>
          </div>

          {/* Contact Actions */}
          <div className="flex gap-3">
            <Button className="flex-1 bg-primary hover:bg-primary-hover">
              <Phone className="h-4 w-4 mr-2" />
              Contact Owner
            </Button>
            <Button variant="outline" className="flex-1">
              <Mail className="h-4 w-4 mr-2" />
              Request Info
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default DrawerDetails;
