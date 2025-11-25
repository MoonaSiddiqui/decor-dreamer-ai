import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLink, Store, TrendingUp, DollarSign } from "lucide-react";

interface Store {
  name: string;
  product_suggestion: string;
  search_url?: string;
  location?: string;
  estimated_price_pkr: number;
}

interface BudgetTier {
  price_range_pkr: [number, number];
  stores: Store[];
  notes: string;
}

interface Alternative {
  description: string;
  price_pkr: number;
  where_to_find: string;
}

interface ShoppingItem {
  item_id: string;
  item_name: string;
  category: string;
  budget_tiers: {
    low: BudgetTier;
    mid: BudgetTier;
    premium: BudgetTier;
  };
  alternatives?: Alternative[];
  priority: string;
}

interface ShoppingRecommendationsProps {
  items: ShoppingItem[];
}

export const ShoppingRecommendations = ({ items }: ShoppingRecommendationsProps) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getCategoryIcon = (category: string) => {
    const icons: { [key: string]: string } = {
      furniture: "🪑",
      lighting: "💡",
      decor: "🎨",
      textiles: "🧵",
      plants: "🌿",
      paint: "🎨",
      flooring: "🔲",
    };
    return icons[category.toLowerCase()] || "🛍️";
  };

  const priorityColors = {
    "must-have": "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    recommended: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    optional: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400",
  };

  if (!items || items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-6 h-6 text-primary" />
            Shop the Look PK
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            No shopping recommendations available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Store className="w-6 h-6 text-primary" />
          Shop the Look PK — Pakistani Store Matches
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Find similar products from top Pakistani retailers with price comparisons
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {items.map((item) => (
          <div
            key={item.item_id}
            className="border border-border rounded-lg p-4 hover:bg-accent/5 transition-colors"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{getCategoryIcon(item.category)}</span>
                <div>
                  <h3 className="font-semibold text-lg">{item.item_name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs capitalize">
                      {item.category}
                    </Badge>
                    <Badge
                      className={`text-xs ${
                        priorityColors[item.priority as keyof typeof priorityColors]
                      }`}
                    >
                      {item.priority}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            <Tabs defaultValue="mid" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="low" className="text-xs">
                  <DollarSign className="w-3 h-3 mr-1" />
                  Budget
                </TabsTrigger>
                <TabsTrigger value="mid" className="text-xs">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Recommended
                </TabsTrigger>
                <TabsTrigger value="premium" className="text-xs">
                  ✨ Premium
                </TabsTrigger>
              </TabsList>

              {(["low", "mid", "premium"] as const).map((tier) => (
                <TabsContent key={tier} value={tier} className="mt-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between bg-muted/50 p-3 rounded-lg">
                      <span className="text-sm font-medium">Price Range:</span>
                      <span className="text-lg font-bold text-primary">
                        {formatCurrency(item.budget_tiers[tier].price_range_pkr[0])} -{" "}
                        {formatCurrency(item.budget_tiers[tier].price_range_pkr[1])}
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground italic">
                      {item.budget_tiers[tier].notes}
                    </p>

                    <div className="grid md:grid-cols-2 gap-4">
                      {item.budget_tiers[tier].stores.map((store, idx) => (
                        <Card key={idx} className="bg-card">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <p className="font-semibold text-sm">{store.name}</p>
                                {store.location && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    📍 {store.location}
                                  </p>
                                )}
                              </div>
                              <Badge variant="secondary" className="text-xs">
                                {formatCurrency(store.estimated_price_pkr)}
                              </Badge>
                            </div>

                            <p className="text-sm mb-3 text-foreground/90">
                              {store.product_suggestion}
                            </p>

                            {store.search_url && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="w-full"
                                onClick={() => window.open(store.search_url, "_blank")}
                              >
                                <ExternalLink className="w-3 h-3 mr-2" />
                                View on {store.name}
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            {item.alternatives && item.alternatives.length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-sm font-medium mb-2">💡 Alternative Options:</p>
                <div className="space-y-2">
                  {item.alternatives.map((alt, idx) => (
                    <div
                      key={idx}
                      className="text-sm bg-muted/30 p-2 rounded flex items-center justify-between"
                    >
                      <div>
                        <span className="text-foreground">{alt.description}</span>
                        <span className="text-muted-foreground text-xs ml-2">
                          • {alt.where_to_find}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {formatCurrency(alt.price_pkr)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
