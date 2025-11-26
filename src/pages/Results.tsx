import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, Share2, AlertCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BOMTable } from "@/components/results/BOMTable";
import { CostBreakdown } from "@/components/results/CostBreakdown";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Analysis {
  design_suggestions: {
    meta?: {
      room_type: string;
      style: string;
      estimated_dimensions?: string;
      estimated_area_sqft?: number;
    };
    detected_items?: Array<{
      name: string;
      category: string;
      condition: string;
      confidence: number;
    }>;
    summary?: string;
    assumptions?: string[];
  };
  color_analysis: {
    detected_colors: Array<{ name: string; hex: string }>;
    recommended_colors?: Array<{ name: string; hex: string; purpose: string }>;
  };
  budget_recommendations: {
    within_budget_items?: Array<any>;
    exceeded_budget_items?: Array<any>;
    bom?: Array<any>;
    cost_breakdown?: any;
    plans?: any;
  };
  heat_map_analysis?: Array<{
    issue: string;
    category: string;
    urgency: string;
    location: string;
    estimated_cost_to_fix_pkr?: number;
  }>;
}

const Results = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [beforeImages, setBeforeImages] = useState<Array<{ image_url: string }>>([]);
  const [afterImage, setAfterImage] = useState<{ image_url: string } | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const { data: projectData, error: projectError } = await supabase
          .from("projects")
          .select("*")
          .eq("id", id)
          .single();

        if (projectError) throw projectError;
        setProject(projectData);

        const { data: beforeImgs } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "before");

        if (beforeImgs) setBeforeImages(beforeImgs);

        const { data: afterImg } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "after")
          .single();

        if (afterImg) setAfterImage(afterImg);

        const { data: analysisData } = await supabase
          .from("ai_analyses")
          .select("*")
          .eq("project_id", id)
          .single();

        if (analysisData) {
          setAnalysis({
            design_suggestions: analysisData.design_suggestions as any,
            color_analysis: analysisData.color_analysis as any,
            budget_recommendations: analysisData.budget_recommendations as any,
            heat_map_analysis: analysisData.heat_map_analysis as any,
          });
        }
      } catch (error: any) {
        toast.error("Failed to load results");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [id]);

  const handleDownload = () => {
    toast.success("Generating PDF report...");
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard!");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading results...</div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">No analysis found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate("/dashboard")}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">DesignEstimator Results</h1>
            {analysis.design_suggestions.meta && (
              <p className="text-muted-foreground">
                {analysis.design_suggestions.meta.room_type} • {analysis.design_suggestions.meta.style}
                {analysis.design_suggestions.meta.estimated_dimensions && 
                  ` • ${analysis.design_suggestions.meta.estimated_dimensions}`}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(`/rearranger/${id}`)}>
              🪑 Virtual Rearranger
            </Button>
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
            <Button onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download Report
            </Button>
          </div>
        </div>

        {analysis.design_suggestions.summary && (
          <Alert className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Analysis Summary</AlertTitle>
            <AlertDescription>{analysis.design_suggestions.summary}</AlertDescription>
          </Alert>
        )}

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Room Transformation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Before</h3>
                <div className="grid grid-cols-2 gap-4">
                  {beforeImages.map((image, index) => (
                    <img
                      key={index}
                      src={image.image_url}
                      alt={`Before ${index + 1}`}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                  ))}
                </div>
              </div>
              {afterImage && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">After (AI Generated)</h3>
                  <img
                    src={afterImage.image_url}
                    alt="After"
                    className="w-full h-96 object-cover rounded-lg"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {analysis.design_suggestions.detected_items && 
         analysis.design_suggestions.detected_items.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Detected Items in Your Room</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                {analysis.design_suggestions.detected_items.map((item, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold">{item.name}</h4>
                        <Badge variant="outline" className="mt-1">{item.category}</Badge>
                      </div>
                      <Badge variant={
                        item.condition === 'good' ? 'secondary' :
                        item.condition === 'fair' ? 'default' :
                        'destructive'
                      }>
                        {item.condition}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-2">
                      Confidence: {Math.round(item.confidence * 100)}%
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Within Budget Items */}
        {analysis.budget_recommendations.within_budget_items && 
         analysis.budget_recommendations.within_budget_items.length > 0 && (
          <div className="mb-8">
            <BOMTable items={analysis.budget_recommendations.within_budget_items} />
          </div>
        )}

        {/* Exceeded Budget Items - shown separately */}
        {analysis.budget_recommendations.exceeded_budget_items && 
         analysis.budget_recommendations.exceeded_budget_items.length > 0 && (
          <Card className="mb-8 border-amber-200 dark:border-amber-800">
            <CardHeader className="bg-amber-50 dark:bg-amber-950/20">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Over-Budget Suggestions (Optional Upgrades)
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                These items exceed your budget but could be considered as future upgrades or optional improvements.
              </p>
            </CardHeader>
            <CardContent className="pt-6">
              <BOMTable items={analysis.budget_recommendations.exceeded_budget_items} />
            </CardContent>
          </Card>
        )}

        {/* Fallback for old data structure */}
        {analysis.budget_recommendations.bom && 
         analysis.budget_recommendations.bom.length > 0 &&
         !analysis.budget_recommendations.within_budget_items && (
          <div className="mb-8">
            <BOMTable items={analysis.budget_recommendations.bom} />
          </div>
        )}

        {analysis.budget_recommendations.cost_breakdown && (
          <div className="mb-8">
            <CostBreakdown breakdown={analysis.budget_recommendations.cost_breakdown} />
          </div>
        )}

        {analysis.heat_map_analysis && analysis.heat_map_analysis.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Room Heat Map - Problem Areas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analysis.heat_map_analysis.map((issue, index) => (
                  <div 
                    key={index} 
                    className={`p-4 rounded-lg border-l-4 ${
                      issue.urgency === 'high' ? 'border-red-500 bg-red-50 dark:bg-red-950/20' :
                      issue.urgency === 'medium' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20' :
                      'border-green-500 bg-green-50 dark:bg-green-950/20'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold">{issue.issue}</h4>
                      <Badge variant={
                        issue.urgency === 'high' ? 'destructive' :
                        issue.urgency === 'medium' ? 'default' :
                        'secondary'
                      }>
                        {issue.urgency} urgency
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Category: {issue.category.replace('_', ' ')}
                    </p>
                    <p className="text-sm text-muted-foreground mb-1">
                      Location: {issue.location}
                    </p>
                    {issue.estimated_cost_to_fix_pkr && issue.estimated_cost_to_fix_pkr > 0 && (
                      <p className="text-sm font-semibold mt-2">
                        Estimated fix cost: PKR {issue.estimated_cost_to_fix_pkr.toLocaleString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Color Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <h4 className="font-semibold mb-4">Detected Colors</h4>
                <div className="flex flex-wrap gap-4">
                  {analysis.color_analysis.detected_colors.map((color, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div
                        className="w-12 h-12 rounded-lg border-2 border-border"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div>
                        <div className="font-medium">{color.name}</div>
                        <div className="text-sm text-muted-foreground">{color.hex}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {analysis.color_analysis.recommended_colors && 
               analysis.color_analysis.recommended_colors.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-4">Recommended Colors</h4>
                  <div className="flex flex-wrap gap-4">
                    {analysis.color_analysis.recommended_colors.map((color, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div
                          className="w-12 h-12 rounded-lg border-2 border-border"
                          style={{ backgroundColor: color.hex }}
                        />
                        <div>
                          <div className="font-medium">{color.name}</div>
                          <div className="text-sm text-muted-foreground">{color.purpose}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {analysis.design_suggestions.assumptions && 
         analysis.design_suggestions.assumptions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Assumptions & Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {analysis.design_suggestions.assumptions.map((assumption, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <span>{assumption}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Results;
