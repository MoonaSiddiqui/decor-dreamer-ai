import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, ArrowLeft, Palette, Lightbulb, Banknote } from "lucide-react";
import { toast } from "sonner";

interface Analysis {
  design_suggestions: {
    style: string;
    suggestions: Array<{ title: string; description: string }>;
  };
  color_analysis: {
    detected_colors: Array<{ name: string; hex: string }>;
    recommendations: string[];
  };
  budget_recommendations: {
    items: Array<{ item: string; estimated_cost: string; priority: string }>;
    total_estimate: string;
  };
}

const Results = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [beforeImageUrl, setBeforeImageUrl] = useState<string>("");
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

        // Fetch before image
        const { data: beforeImage } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "before")
          .single();

        if (beforeImage) {
          setBeforeImageUrl(beforeImage.image_url);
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
          {(beforeImageUrl || afterImageUrl) && (
            <div className="grid md:grid-cols-2 gap-6">
              {beforeImageUrl && (
                <Card className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Before</CardTitle>
                    <CardDescription>Original room</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <img src={beforeImageUrl} alt="Before" className="w-full h-auto object-cover" />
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

              {/* Budget Recommendations */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                      <Banknote className="w-5 h-5 text-secondary-foreground" />
                    </div>
                    <CardTitle>Budget Plan</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    {analysis.budget_recommendations?.items?.map((item, index) => (
                      <div key={index} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                        <div>
                          <p className="font-medium text-foreground">{item.item}</p>
                          <p className="text-xs text-muted-foreground capitalize">Priority: {item.priority}</p>
                        </div>
                        <span className="text-sm font-semibold text-primary">{item.estimated_cost}</span>
                      </div>
                    ))}
                  </div>
                  {analysis.budget_recommendations?.total_estimate && (
                    <div className="pt-4 border-t border-border">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-foreground">Total Estimate</span>
                        <span className="text-lg font-bold text-primary">
                          {analysis.budget_recommendations.total_estimate}
                        </span>
                      </div>
                    </div>
                  )}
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
