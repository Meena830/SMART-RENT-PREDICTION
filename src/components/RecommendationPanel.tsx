import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';
import type { PropertyListing } from '@/pages/Index';

interface RecommendationPanelProps {
  recommendations: PropertyListing[];
  onPropertyClick: (property: PropertyListing) => void;
}

const RecommendationPanel = ({ recommendations, onPropertyClick }: RecommendationPanelProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-12"
    >
      <Card className="p-6 bg-gradient-to-r from-primary/5 to-accent border-primary/20 shadow-elevated">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-primary p-2 rounded-lg">
            <Sparkles className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-2xl font-display font-bold text-foreground">
              AI Recommendations
            </h2>
            <p className="text-sm text-muted-foreground">
              Top picks based on your preferences and ML predictions
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendations.map((property, index) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <Card
                onClick={() => onPropertyClick(property)}
                className="cursor-pointer hover:shadow-card-hover transition-all overflow-hidden"
              >
                <div className="relative">
                  <div className="h-40 bg-muted overflow-hidden group">
                    <img
                      src={property.images?.[0] || property.image || "/placeholder.svg"}
                      alt={property.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <Badge className="absolute top-3 left-3 bg-primary">
                    #{index + 1} Best Match
                  </Badge>
                  {property.images && property.images.length > 1 && (
                    <Badge variant="secondary" className="absolute bottom-3 right-3 bg-black/60 text-white hover:bg-black/70 backdrop-blur-sm border-none">
                      {property.images.length} Photos
                    </Badge>
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-display font-semibold text-foreground mb-1">
                    {property.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">{property.location}</p>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-bold text-primary">
                        ₹{property.price.toLocaleString()}
                      </p>
                      {property.predictedPrice && property.predictedPrice > property.price && (
                        <p className="text-xs text-green-600 flex items-center gap-1 font-medium">
                          <TrendingDown className="h-3 w-3" />
                          ₹{(property.predictedPrice - property.price).toFixed(0)} savings
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge variant="secondary">{property.rooms} BHK</Badge>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </Card>
    </motion.div>
  );
};

export default RecommendationPanel;
