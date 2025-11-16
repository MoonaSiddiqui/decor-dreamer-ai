import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Download, Share2, AlertCircle } from "lucide-react";
import { BOMTable } from "@/components/results/BOMTable";
import { DesignPlans } from "@/components/results/DesignPlans";
import { CostBreakdown } from "@/components/results/CostBreakdown";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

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
    plans?: {
      basic: any;
      recommended: any;
      premium: any;
    };
    assumptions?: string[];
  };
  color_analysis: {
    detected_colors: Array<{ name: string; hex: string }>;
    recommended_colors?: Array<{ name: string; hex: string; purpose: string }>;
  };
  budget_recommendations: {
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
  const [beforeImageUrls, setBeforeImageUrls] = useState<string[]>([]);
  const [afterImageUrl, setAfterImageUrl] = useState<string>("");

  useEffect(() => {
    const fetchResults = async () => {
      try {
        // Fetch project
        const { data: projectData, error: projectError } = await supabase
          .from("projects")
          .select("*")
          .eq("id", id)
          .single();

        if (projectError) throw projectError;
        setProject(projectData);

        // Fetch before images (all)
        const { data: beforeImages } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "before");

        if (beforeImages && beforeImages.length > 0) {
          setBeforeImageUrls(beforeImages.map(img => img.image_url));
        }

        // Fetch after image
        const { data: afterImage } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "after")
          .single();

        if (afterImage) {
          setAfterImageUrl(afterImage.image_url);
        }

        // Fetch analysis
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
            shopping_recommendations: analysisData.shopping_recommendations as any,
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

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading results...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-accent/5">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/dashboard")}>
            <Home className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold text-foreground">HomeGenius AI</span>
          </div>
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Project Header */}
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">{project?.name}</h1>
            <p className="text-muted-foreground text-lg capitalize">{project?.room_type?.replace("-", " ")}</p>
          </div>

          {/* Before & After Images */}
          {(beforeImageUrls.length > 0 || afterImageUrl) && (
            <div className="grid md:grid-cols-2 gap-6">
              {beforeImageUrls.length > 0 && (
                <Card className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Before ({beforeImageUrls.length})</CardTitle>
                    <CardDescription>Original room photos</CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4">
                    {beforeImageUrls.map((url, index) => (
                      <img key={index} src={url} alt={`Before ${index + 1}`} className="w-full h-auto object-cover rounded-lg" />
                    ))}
                  </CardContent>
                </Card>
              )}
              {afterImageUrl && (
                <Card className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">After (AI Redesign)</CardTitle>
                    <CardDescription>AI-generated improvement</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <img src={afterImageUrl} alt="After" className="w-full h-auto object-cover" />
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Analysis Results */}
          {analysis ? (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Room Heat Map */}
              {analysis.heat_map_analysis && analysis.heat_map_analysis.length > 0 && (
                <Card className="md:col-span-2 border-2 border-destructive/20">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-destructive/10 rounded-lg flex items-center justify-center">
                        <span className="text-2xl">🎯</span>
                      </div>
                      <div>
                        <CardTitle>Room Heat Map Analysis</CardTitle>
                        <CardDescription>Problem areas identified in your room</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3">
                      {analysis.heat_map_analysis.map((issue, index) => {
                        const urgencyColors = {
                          high: "bg-red-100 border-red-300 text-red-800 dark:bg-red-950 dark:border-red-800 dark:text-red-200",
                          medium: "bg-yellow-100 border-yellow-300 text-yellow-800 dark:bg-yellow-950 dark:border-yellow-800 dark:text-yellow-200",
                          low: "bg-green-100 border-green-300 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-200"
                        };
                        const urgencyIcons = {
                          high: "🟥",
                          medium: "🟨",
                          low: "🟩"
                        };
                        return (
                          <div key={index} className={`p-4 rounded-lg border-2 ${urgencyColors[issue.urgency as keyof typeof urgencyColors]}`}>
                            <div className="flex items-start gap-3">
                              <span className="text-2xl">{urgencyIcons[issue.urgency as keyof typeof urgencyIcons]}</span>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold capitalize">{issue.category.replace(/_/g, ' ')}</span>
                                  <span className="text-xs px-2 py-0.5 rounded-full bg-background/50">
                                    {issue.urgency.toUpperCase()}
                                  </span>
                                </div>
                                <p className="text-sm mb-1">{issue.issue}</p>
                                <p className="text-xs opacity-75">📍 {issue.location}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Design Suggestions */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Lightbulb className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Design Suggestions</CardTitle>
                      <CardDescription>
                        Current Style: {analysis.design_suggestions?.style || "Modern"}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.design_suggestions?.suggestions?.map((suggestion, index) => (
                    <div key={index} className="border-l-2 border-primary pl-4">
                      <h4 className="font-semibold text-foreground mb-1">{suggestion.title}</h4>
                      <p className="text-muted-foreground text-sm">{suggestion.description}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Color Analysis */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center">
                      <Palette className="w-5 h-5 text-accent" />
                    </div>
                    <CardTitle>Color Analysis</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-3 text-foreground">Detected Colors</h4>
                    <div className="flex flex-wrap gap-2">
                      {analysis.color_analysis?.detected_colors?.map((color, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <div
                            className="w-8 h-8 rounded-full border-2 border-border shadow-sm"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span className="text-sm text-muted-foreground">{color.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-2 text-foreground">Recommendations</h4>
                    <ul className="space-y-1">
                      {analysis.color_analysis?.recommendations?.map((rec, index) => (
                        <li key={index} className="text-sm text-muted-foreground">• {rec}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Budget Recommendations with Shopping */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-secondary/20 rounded-lg flex items-center justify-center">
                      <Banknote className="w-5 h-5 text-secondary-foreground" />
                    </div>
                    <div>
                      <CardTitle>Budget Plan & Shopping Guide</CardTitle>
                      <CardDescription>
                        Total: {analysis.budget_recommendations?.total_estimate || "N/A"}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysis.budget_recommendations?.items?.map((item, index) => {
                      const priorityColors = {
                        high: "border-red-200 dark:border-red-900",
                        medium: "border-yellow-200 dark:border-yellow-900",
                        low: "border-green-200 dark:border-green-900"
                      };
                      return (
                        <div key={index} className={`p-4 border-l-4 rounded-r-lg bg-card/50 ${priorityColors[item.priority as keyof typeof priorityColors]}`}>
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold text-foreground">{item.item}</h4>
                              <p className="text-lg font-bold text-primary">{item.estimated_cost}</p>
                            </div>
                            <span className="px-2 py-1 text-xs rounded-full bg-background/80 capitalize">
                              {item.priority} Priority
                            </span>
                          </div>
                          {item.where_to_buy && item.where_to_buy.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-border/50">
                              <p className="text-xs text-muted-foreground mb-1">🛒 Where to buy:</p>
                              <div className="flex flex-wrap gap-1">
                                {item.where_to_buy.map((store, idx) => (
                                  <span key={idx} className="text-xs px-2 py-0.5 rounded-md bg-accent/20 text-accent-foreground">
                                    {store}
                                  </span>
                                ))}
                              </div>
                              {item.search_terms && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  🔍 Search: "{item.search_terms}"
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <p className="text-muted-foreground">No analysis available yet</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Results;
