import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface CostBreakdown {
  categories: Record<string, number>;
  labor: {
    labor_subtotal_pkr: number;
    painting_total_pkr?: number;
    electrical_total_pkr?: number;
    furniture_assembly_total_pkr?: number;
  };
  other_costs: {
    tools_supplies_pkr: number;
    waste_materials_pkr: number;
    contingency_pkr: number;
  };
  materials_total_pkr: number;
  labor_total_pkr: number;
  other_total_pkr: number;
  grand_total_pkr: number;
  cost_per_sqft_pkr?: number;
}

export const CostBreakdown = ({ breakdown }: { breakdown: CostBreakdown }) => {
  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined || amount === null) return 'PKR 0';
    return `PKR ${amount.toLocaleString()}`;
  };

  const getCategoryPercentage = (amount: number) => {
    return (amount / breakdown.grand_total_pkr) * 100;
  };

  // Safely access nested objects with defaults
  const labor = breakdown.labor || { labor_subtotal_pkr: 0 };
  const otherCosts = breakdown.other_costs || { 
    tools_supplies_pkr: 0, 
    waste_materials_pkr: 0, 
    contingency_pkr: 0 
  };
  const categories = breakdown.categories || {};

  return (
    <Card>
      <CardHeader>
        <CardTitle>Detailed Cost Breakdown</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Materials by Category */}
        <div>
          <h3 className="font-semibold mb-3">Materials by Category</h3>
          <div className="space-y-3">
            {Object.entries(categories).map(([category, amount]) => (
              amount > 0 && (
                <div key={category}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize">{category.replace('_', ' ')}</span>
                    <span className="font-semibold">{formatCurrency(amount)}</span>
                  </div>
                  <Progress value={getCategoryPercentage(amount)} />
                </div>
              )
            ))}
          </div>
        </div>

        {/* Labor Costs */}
        <div>
          <h3 className="font-semibold mb-3">Labor & Installation</h3>
          <div className="space-y-2 text-sm">
            {labor.painting_total_pkr && labor.painting_total_pkr > 0 && (
              <div className="flex justify-between">
                <span>Painting</span>
                <span>{formatCurrency(labor.painting_total_pkr)}</span>
              </div>
            )}
            {labor.electrical_total_pkr && labor.electrical_total_pkr > 0 && (
              <div className="flex justify-between">
                <span>Electrical Work</span>
                <span>{formatCurrency(labor.electrical_total_pkr)}</span>
              </div>
            )}
            {labor.furniture_assembly_total_pkr && labor.furniture_assembly_total_pkr > 0 && (
              <div className="flex justify-between">
                <span>Furniture Assembly</span>
                <span>{formatCurrency(labor.furniture_assembly_total_pkr)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold pt-2 border-t">
              <span>Total Labor</span>
              <span>{formatCurrency(breakdown.labor_total_pkr || 0)}</span>
            </div>
          </div>
        </div>

        {/* Other Costs */}
        <div>
          <h3 className="font-semibold mb-3">Additional Costs</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Tools & Supplies</span>
              <span>{formatCurrency(otherCosts.tools_supplies_pkr)}</span>
            </div>
            <div className="flex justify-between">
              <span>Waste Materials</span>
              <span>{formatCurrency(otherCosts.waste_materials_pkr)}</span>
            </div>
            <div className="flex justify-between">
              <span>Contingency (10%)</span>
              <span>{formatCurrency(otherCosts.contingency_pkr)}</span>
            </div>
          </div>
        </div>

        {/* Grand Total */}
        <div className="pt-4 border-t space-y-2">
          <div className="flex justify-between text-lg font-bold">
            <span>Grand Total</span>
            <span className="text-primary">{formatCurrency(breakdown.grand_total_pkr)}</span>
          </div>
          {breakdown.cost_per_sqft_pkr && (
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Cost per sq ft</span>
              <span>{formatCurrency(breakdown.cost_per_sqft_pkr)}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
