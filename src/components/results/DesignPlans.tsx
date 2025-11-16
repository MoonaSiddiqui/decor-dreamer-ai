import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";

interface Plan {
  name: string;
  description: string;
  target_budget_percent: number;
  grand_total_pkr: number;
  total_materials_pkr: number;
  total_labor_pkr: number;
  highlights: string[];
}

interface DesignPlansProps {
  basic: Plan;
  recommended: Plan;
  premium: Plan;
}

export const DesignPlans = ({ basic, recommended, premium }: DesignPlansProps) => {
  const formatCurrency = (amount: number) => {
    return `PKR ${amount.toLocaleString()}`;
  };

  const plans = [
    { ...basic, key: "basic", variant: "outline" as const, highlight: false },
    { ...recommended, key: "recommended", variant: "default" as const, highlight: true },
    { ...premium, key: "premium", variant: "secondary" as const, highlight: false },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Three Design Options</h2>
      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <Card 
            key={plan.key} 
            className={plan.highlight ? "border-primary shadow-lg" : ""}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                {plan.highlight && (
                  <Badge className="bg-primary">Recommended</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                {plan.description}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-2xl font-bold">
                    {formatCurrency(plan.grand_total_pkr)}
                  </span>
                  <Badge variant={plan.variant}>
                    {plan.target_budget_percent}% of budget
                  </Badge>
                </div>
                
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Materials:</span>
                    <span>{formatCurrency(plan.total_materials_pkr)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Labor:</span>
                    <span>{formatCurrency(plan.total_labor_pkr)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t space-y-2">
                <p className="font-semibold text-sm">Key Features:</p>
                <ul className="space-y-2">
                  {plan.highlights.map((highlight, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
