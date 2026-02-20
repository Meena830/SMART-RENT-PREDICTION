import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Home, Ruler, TrendingDown, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import type { PropertyListing } from '@/pages/Index';

interface ListingCardProps {
  property: PropertyListing;
  onClick: () => void;
}

const ListingCard = ({ property, onClick }: ListingCardProps) => {
  const percentDiff = property.predictedPrice
    ? ((property.price - property.predictedPrice) / property.predictedPrice) * 100
    : 0;
  const isGoodDeal = percentDiff < 0;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <Card
        onClick={onClick}
        className="overflow-hidden cursor-pointer hover:shadow-card-hover transition-all border border-border"
      >
        <div className="grid grid-cols-12 gap-4 p-4">
          {/* Image */}
          <div className="col-span-4">
            <div className="relative w-full h-32 bg-muted rounded-lg overflow-hidden group">
              <img
                src={property.images?.[0] || property.image || "/placeholder.svg"}
                alt={property.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                {property.predictedPrice && Math.abs(percentDiff) > 1 && (
                  <div className={`${isGoodDeal ? 'bg-green-500' : 'bg-red-500'} text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow-sm`}>
                    {isGoodDeal ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                    {Math.abs(percentDiff).toFixed(0)}%
                  </div>
                )}
                {property.images && property.images.length > 1 && (
                  <span className="bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-md backdrop-blur-sm">
                    1/{property.images.length}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="col-span-8 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-display font-semibold text-foreground text-lg leading-tight">
                    {property.title}
                  </h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="h-3 w-3" />
                    {property.location}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-primary">₹{property.price.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">per month</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-3">
                <Badge variant="secondary" className="text-xs">
                  <Home className="h-3 w-3 mr-1" />
                  {property.rooms} BHK
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  <Ruler className="h-3 w-3 mr-1" />
                  {property.area_sqft} sqft
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {property.furnished}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {property.distance_metro && (
                <span>🚇 {property.distance_metro}km</span>
              )}
              {property.distance_hospital && (
                <span>🏥 {property.distance_hospital}km</span>
              )}
              {property.distance_mall && (
                <span>🛒 {property.distance_mall}km</span>
              )}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
};

export default ListingCard;
