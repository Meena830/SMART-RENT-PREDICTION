import { useState } from 'react';
import { Search, MapPin, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface SearchBarProps {
  onSearch: (query: string) => void;
  onLocationSelect: (location: { lat: number; lng: number }) => void;
}

const SearchBar = ({ onSearch, onLocationSelect }: SearchBarProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setIsSearching(true);
      onSearch(searchQuery);
      // Simulate API call
      setTimeout(() => setIsSearching(false), 1000);
    }
  };

  return (
    <div className="w-full">
      <div className="relative flex items-center gap-2 bg-card rounded-xl p-3 shadow-card border border-border">
        <div className="flex items-center gap-2 flex-1">
          <MapPin className="h-5 w-5 text-primary" />
          <Input
            type="text"
            placeholder="Search for locality, landmark, project, or builder"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
          />
        </div>
        <Button 
          onClick={handleSearch}
          disabled={isSearching}
          className="bg-primary hover:bg-primary-hover px-8"
        >
          {isSearching ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              <Search className="h-5 w-5 mr-2" />
              Search
            </>
          )}
        </Button>
      </div>

      {/* Quick Filters */}
      <div className="flex items-center gap-3 mt-4 overflow-x-auto pb-2">
        {['Whitefield', 'Marathahalli', 'Koramangala', 'HSR Layout', 'Electronic City'].map((area) => (
          <button
            key={area}
            onClick={() => {
              setSearchQuery(area);
              onSearch(area);
            }}
            className="flex-shrink-0 px-4 py-2 rounded-full border border-border bg-card hover:bg-accent hover:border-primary transition-all text-sm font-medium text-foreground"
          >
            {area}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SearchBar;
