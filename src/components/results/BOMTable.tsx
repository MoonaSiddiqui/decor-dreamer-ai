import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface BOMItem {
  id: string;
  name: string;
  quantity: number;
  unit?: string;
  dimensions?: string;
  material?: string;
  category: string;
  priority: string;
  unit_price_pkr: number;
  total_pkr: number;
  confidence: number;
  where_to_buy?: string[];
  sourcing_notes?: string;
  alternatives?: string[];
}

export const BOMTable = ({ items }: { items: BOMItem[] }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "must-have": return "destructive";
      case "recommended": return "default";
      case "optional": return "secondary";
      default: return "outline";
    }
  };

  const formatCurrency = (amount: number) => {
    return `PKR ${amount.toLocaleString()}`;
  };

  const totalCost = items.reduce((sum, item) => sum + item.total_pkr, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Detailed Cost Breakdown - Bill of Materials</CardTitle>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Total Project Cost</div>
            <div className="text-2xl font-bold text-primary">{formatCurrency(totalCost)}</div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px]">Item Details</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Specs</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Priority</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    <div className="space-y-2">
                      <div className="font-semibold">{item.name}</div>
                      {item.material && (
                        <div className="text-xs text-muted-foreground">
                          📦 Material: {item.material}
                        </div>
                      )}
                      {item.where_to_buy && item.where_to_buy.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          🏪 <span className="font-medium">Buy from:</span> {item.where_to_buy.join(", ")}
                        </div>
                      )}
                      {item.sourcing_notes && (
                        <div className="text-xs text-muted-foreground italic">
                          💡 {item.sourcing_notes}
                        </div>
                      )}
                      {item.alternatives && item.alternatives.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          🔄 <span className="font-medium">Alternatives:</span> {item.alternatives.join(", ")}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{item.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-center">
                      <div className="font-medium">{item.quantity}</div>
                      {item.unit && (
                        <div className="text-xs text-muted-foreground">{item.unit}</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.dimensions || "-"}
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(item.unit_price_pkr)}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(item.total_pkr)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPriorityColor(item.priority)}>
                      {item.priority}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/50 font-bold">
                <TableCell colSpan={5} className="text-right">Grand Total</TableCell>
                <TableCell className="text-right text-lg text-primary">
                  {formatCurrency(totalCost)}
                </TableCell>
                <TableCell></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
