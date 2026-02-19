import { Button } from '@/components/ui/button';
import { Home, Menu, User, Heart } from 'lucide-react';

const NoBrokerHeader = () => {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-r from-primary to-primary-hover p-2 rounded-lg">
              <Home className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground">
                Smart Rent
              </h1>
              <p className="text-xs text-muted-foreground">The House Rent Prediction</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <a href="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              Buy
            </a>
            <a href="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              Rent
            </a>
            <a href="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              PG/Hostels
            </a>
            <a href="/predict" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              Predict Price
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="hidden md:inline-flex">
              <Heart className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="hidden md:inline-flex">
              <User className="h-5 w-5" />
            </Button>
            <Button size="sm" className="bg-primary hover:bg-primary-hover">
              Post Property
            </Button>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default NoBrokerHeader;
