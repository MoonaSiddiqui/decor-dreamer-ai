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
  dimensions?: string;
  material?: string;
  category: string;
  priority: string;
  unit_price_pkr: number;
  total_pkr: number;
  confidence: number;
  where_to_buy?: string[];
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Complete Bill of Materials (BOM)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Dimensions</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    <div>
                      <div>{item.name}</div>
                      {item.material && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {item.material}
                        </div>
                      )}
                      {item.where_to_buy && item.where_to_buy.length > 0 && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Available at: {item.where_to_buy.join(", ")}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{item.category}</Badge>
                  </TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {item.dimensions || "-"}
                  </TableCell>
                  <TableCell>{formatCurrency(item.unit_price_pkr)}</TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(item.total_pkr)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPriorityColor(item.priority)}>
                      {item.priority}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="text-sm">{Math.round(item.confidence * 100)}%</div>
                      <div className="w-12 h-2 bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary"
                          style={{ width: `${item.confidence * 100}%` }}
                        />
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
