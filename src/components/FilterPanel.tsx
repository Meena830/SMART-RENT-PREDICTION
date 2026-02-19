import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { SlidersHorizontal } from 'lucide-react';

interface FilterPanelProps {
  filters: {
    minPrice: number;
    maxPrice: number;
    rooms: number;
    furnished: string;
    propertyType: string;
  };
  onFiltersChange: (filters: any) => void;
}

const FilterPanel = ({ filters, onFiltersChange }: FilterPanelProps) => {
  return (
    <Card className="p-5 sticky top-24 shadow-card">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-primary" />
          Filters
        </h3>
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => onFiltersChange({
            minPrice: 0,
            maxPrice: 100000,
            rooms: 0,
            furnished: 'any',
            propertyType: 'any',
          })}
        >
          Reset
        </Button>
      </div>

      <div className="space-y-6">
        {/* Price Range */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Budget (₹/month)</Label>
          <div className="space-y-2">
            <Slider
              value={[filters.minPrice]}
              onValueChange={(value) => onFiltersChange({ ...filters, minPrice: value[0] })}
              max={100000}
              step={1000}
              className="w-full"
            />
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>₹{filters.minPrice.toLocaleString()}</span>
              <span>₹{filters.maxPrice.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Property Type */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Property Type</Label>
          <Select
            value={filters.propertyType}
            onValueChange={(value) => onFiltersChange({ ...filters, propertyType: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">All Types</SelectItem>
              <SelectItem value="BHK">BHK</SelectItem>
              <SelectItem value="PG">PG</SelectItem>
              <SelectItem value="Hostel">Hostel</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Rooms */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Bedrooms</Label>
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((num) => (
              <button
                key={num}
                onClick={() => onFiltersChange({ ...filters, rooms: num })}
                className={`p-2 rounded-lg border transition-all ${
                  filters.rooms === num
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card border-border hover:border-primary'
                }`}
              >
                {num === 0 ? 'Any' : num}
              </button>
            ))}
          </div>
        </div>

        {/* Furnished Status */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Furnishing</Label>
          <Select
            value={filters.furnished}
            onValueChange={(value) => onFiltersChange({ ...filters, furnished: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any</SelectItem>
              <SelectItem value="Furnished">Furnished</SelectItem>
              <SelectItem value="Semi-Furnished">Semi-Furnished</SelectItem>
              <SelectItem value="Unfurnished">Unfurnished</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Amenities */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Amenities</Label>
          <div className="space-y-2">
            {['Gym', 'Parking', 'Swimming Pool', 'Security', 'Power Backup'].map((amenity) => (
              <label key={amenity} className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" className="rounded border-border" />
                <span>{amenity}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default FilterPanel;
