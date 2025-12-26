import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Share2, AlertCircle, AlertTriangle, Home, Palette, Lightbulb, FileText } from "lucide-react";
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
    let cancelled = false;

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const fetchResults = async () => {
      try {
        const { data: projectData, error: projectError } = await supabase
          .from("projects")
          .select("*")
          .eq("id", id)
          .single();

        if (projectError) throw projectError;
        if (cancelled) return;
        setProject(projectData);

        const { data: beforeImgs } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "before");

        if (!cancelled && beforeImgs) setBeforeImages(beforeImgs);

        const { data: afterImg } = await supabase
          .from("project_images")
          .select("*")
          .eq("project_id", id)
          .eq("image_type", "after")
          .maybeSingle();

        if (!cancelled && afterImg) setAfterImage(afterImg);

        // Analysis can take a moment to be written; poll briefly before showing "No analysis found"
        const maxAttempts = 12; // ~24s
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const { data: analysisData, error: analysisError } = await supabase
            .from("ai_analyses")
            .select("*")
            .eq("project_id", id)
            .maybeSingle();

          if (cancelled) return;

          if (analysisData) {
            setAnalysis({
              design_suggestions: analysisData.design_suggestions as any,
              color_analysis: analysisData.color_analysis as any,
              budget_recommendations: analysisData.budget_recommendations as any,
              heat_map_analysis: analysisData.heat_map_analysis as any,
            });
            break;
          }

          // If analysis isn't there yet, only keep polling while project is processing
          const shouldKeepPolling =
            projectData?.status === "processing" ||
            (analysisError &&
              (analysisError as any).code === "PGRST116" /* no rows */);

          if (!shouldKeepPolling) break;
          await sleep(2000);
        }
      } catch (error: any) {
        toast.error("Failed to load results");
        console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchResults();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard!");
  };

  if (loading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <Card className="p-8 text-center shadow-card">
          <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-lg text-foreground mb-4">No analysis found</p>
          <Button onClick={() => navigate("/dashboard")}>Back to Dashboard</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero">
      {/* Decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-40 right-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-40 left-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-border/50 glass sticky top-0">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/dashboard")}>
            <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform">
              <Home className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">DesignMind AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={handleShare} className="shadow-soft">
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
          </div>
        </div>
      </header>

      <div className="relative z-10 container mx-auto px-4 py-12">
        {/* Title Section */}
        <div className="mb-10 animate-fade-in-up">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3 tracking-tight">Design Analysis</h1>
          {analysis.design_suggestions.meta && (
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="secondary" className="text-sm px-3 py-1">
                {analysis.design_suggestions.meta.room_type}
              </Badge>
              <Badge variant="outline" className="text-sm px-3 py-1">
                {analysis.design_suggestions.meta.style}
              </Badge>
              {analysis.design_suggestions.meta.estimated_dimensions && (
                <Badge variant="outline" className="text-sm px-3 py-1">
                  {analysis.design_suggestions.meta.estimated_dimensions}
                </Badge>
              )}
            </div>
          )}
        </div>

        {analysis.design_suggestions.summary && (
          <Alert className="mb-8 border-accent/30 bg-accent/5 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <Lightbulb className="h-5 w-5 text-accent" />
            <AlertTitle className="text-lg font-semibold">Analysis Summary</AlertTitle>
            <AlertDescription className="text-base mt-2">{analysis.design_suggestions.summary}</AlertDescription>
          </Alert>
        )}

        {/* Room Transformation */}
        <Card className="mb-8 shadow-card border-border/50 overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="h-1 gradient-accent" />
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-2xl">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              Room Transformation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4 text-muted-foreground">Before</h3>
                <div className="grid grid-cols-2 gap-4">
                  {beforeImages.map((image, index) => (
                    <img
                      key={index}
                      src={image.image_url}
                      alt={`Before ${index + 1}`}
                      className="w-full h-48 object-cover rounded-xl shadow-soft"
                    />
                  ))}
                </div>
              </div>
              {afterImage && (
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-primary">After (AI Generated)</h3>
                  <img
                    src={afterImage.image_url}
                    alt="After"
                    className="w-full h-96 object-cover rounded-xl shadow-card"
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Detected Items */}
        {analysis.design_suggestions.detected_items && 
         analysis.design_suggestions.detected_items.length > 0 && (
          <Card className="mb-8 shadow-card border-border/50 overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <CardHeader>
              <CardTitle className="text-xl">Detected Items in Your Room</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                {analysis.design_suggestions.detected_items.map((item, index) => (
                  <div key={index} className="border border-border/50 rounded-xl p-4 bg-card/50 hover:shadow-soft transition-shadow">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-semibold text-foreground">{item.name}</h4>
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
                    <div className="text-sm text-muted-foreground mt-3">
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
          <div className="mb-8 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
            <BOMTable items={analysis.budget_recommendations.within_budget_items} />
          </div>
        )}

        {/* Exceeded Budget Items */}
        {analysis.budget_recommendations.exceeded_budget_items && 
         analysis.budget_recommendations.exceeded_budget_items.length > 0 && (
          <Card className="mb-8 border-amber-300/50 shadow-card overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
            <div className="h-1 bg-gradient-to-r from-amber-400 to-amber-500" />
            <CardHeader className="bg-amber-50/50 dark:bg-amber-950/20">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Over-Budget Suggestions (Optional Upgrades)
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-2">
                These items exceed your budget but could be considered as future upgrades.
              </p>
            </CardHeader>
            <CardContent className="pt-6">
              <BOMTable items={analysis.budget_recommendations.exceeded_budget_items} />
            </CardContent>
          </Card>
        )}

        {/* Fallback for old data */}
        {analysis.budget_recommendations.bom && 
         analysis.budget_recommendations.bom.length > 0 &&
         !analysis.budget_recommendations.within_budget_items && (
          <div className="mb-8">
            <BOMTable items={analysis.budget_recommendations.bom} />
          </div>
        )}

        {analysis.budget_recommendations.cost_breakdown && (
          <div className="mb-8 animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
            <CostBreakdown breakdown={analysis.budget_recommendations.cost_breakdown} />
          </div>
        )}

        {/* Heat Map Analysis */}
        {analysis.heat_map_analysis && analysis.heat_map_analysis.length > 0 && (
          <Card className="mb-8 shadow-card border-border/50 overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.7s' }}>
            <CardHeader>
              <CardTitle className="text-xl">Problem Areas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analysis.heat_map_analysis.map((issue, index) => (
                  <div 
                    key={index} 
                    className={`p-5 rounded-xl border-l-4 ${
                      issue.urgency === 'high' ? 'border-destructive bg-destructive/5' :
                      issue.urgency === 'medium' ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20' :
                      'border-accent bg-accent/5'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-semibold text-foreground">{issue.issue}</h4>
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
                      <p className="text-sm font-semibold text-primary mt-3">
                        Estimated fix cost: PKR {issue.estimated_cost_to_fix_pkr.toLocaleString()}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Color Analysis */}
        <Card className="mb-8 shadow-card border-border/50 overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.8s' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center">
                <Palette className="w-5 h-5 text-accent" />
              </div>
              Color Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              <div>
                <h4 className="font-semibold mb-4 text-foreground">Detected Colors</h4>
                <div className="flex flex-wrap gap-4">
                  {analysis.color_analysis.detected_colors.map((color, index) => (
                    <div key={index} className="flex items-center gap-3 bg-muted/50 rounded-xl p-3 pr-5">
                      <div
                        className="w-12 h-12 rounded-lg shadow-soft border border-border/50"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div>
                        <div className="font-medium text-foreground">{color.name}</div>
                        <div className="text-sm text-muted-foreground">{color.hex}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {analysis.color_analysis.recommended_colors && 
               analysis.color_analysis.recommended_colors.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-4 text-foreground">Recommended Colors</h4>
                  <div className="flex flex-wrap gap-4">
                    {analysis.color_analysis.recommended_colors.map((color, index) => (
                      <div key={index} className="flex items-center gap-3 bg-accent/5 rounded-xl p-3 pr-5 border border-accent/20">
                        <div
                          className="w-12 h-12 rounded-lg shadow-soft border border-border/50"
                          style={{ backgroundColor: color.hex }}
                        />
                        <div>
                          <div className="font-medium text-foreground">{color.name}</div>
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

        {/* Assumptions */}
        {analysis.design_suggestions.assumptions && 
         analysis.design_suggestions.assumptions.length > 0 && (
          <Card className="shadow-card border-border/50 animate-fade-in-up" style={{ animationDelay: '0.9s' }}>
            <CardHeader>
              <CardTitle className="text-xl">Assumptions & Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {analysis.design_suggestions.assumptions.map((assumption, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm">
                    <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">{assumption}</span>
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