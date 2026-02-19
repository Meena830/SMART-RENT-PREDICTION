import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Navigation } from 'lucide-react';

interface POI {
  name: string;
  lat: number;
  lon: number;
  address: string;
  rating: number;
  types: string[];
  distance?: number;
}

interface POIListProps {
  pois: POI[];
  title: string;
}

const POIList = ({ pois, title }: POIListProps) => {
  if (pois.length === 0) return null;

  return (
    <Card className="p-4">
      <h3 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
        <MapPin className="h-5 w-5 text-primary" />
        {title}
      </h3>
      
      <div className="space-y-3">
        {pois.map((poi, index) => (
          <div 
            key={index}
            className="flex items-start justify-between p-3 rounded-lg border border-border hover:bg-accent transition-colors"
          >
            <div className="flex-1">
              <h4 className="font-medium text-foreground">{poi.name}</h4>
              <p className="text-sm text-muted-foreground mt-1">{poi.address}</p>
              <div className="flex items-center gap-2 mt-2">
                {poi.rating > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    ⭐ {poi.rating}
                  </Badge>
                )}
                {poi.distance && (
                  <Badge variant="outline" className="text-xs">
                    <Navigation className="h-3 w-3 mr-1" />
                    {poi.distance.toFixed(1)} km
                  </Badge>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default POIList;
