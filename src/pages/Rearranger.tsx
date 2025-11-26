import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Home, ArrowLeft, RotateCcw, Save, Lightbulb, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Canvas as FabricCanvas, Image as FabricImage, Rect, Text } from "fabric";

interface DetectedItem {
  name: string;
  category: string;
  position: {
    x_percent: number;
    y_percent: number;
    width_percent: number;
    height_percent: number;
  };
  rotation_degrees: number;
}

interface PlacementSuggestion {
  item_name: string;
  suggested_position: {
    x_percent: number;
    y_percent: number;
    rotation_degrees: number;
  };
  reason: string;
  priority: string;
  improvement_type: string;
}

interface DesignSuggestions {
  detected_items?: DetectedItem[];
  furniture_placement_suggestions?: PlacementSuggestion[];
  [key: string]: any;
}

const Rearranger = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [detectedItems, setDetectedItems] = useState<DetectedItem[]>([]);
  const [suggestions, setSuggestions] = useState<PlacementSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const itemObjectsRef = useRef<Map<string, { box: Rect; label: Text }>>(new Map());

  useEffect(() => {
    loadProjectData();
  }, [id]);

  const loadProjectData = async () => {
    try {
      // Get project images
      const { data: images } = await supabase
        .from("project_images")
        .select("*")
        .eq("project_id", id)
        .eq("image_type", "before")
        .limit(1);

      if (!images || images.length === 0) {
        toast.error("No room image found");
        return;
      }

      setImageUrl(images[0].image_url);

      // Get AI analysis
      const { data: analysis } = await supabase
        .from("ai_analyses")
        .select("design_suggestions")
        .eq("project_id", id)
        .single();

      if (analysis?.design_suggestions) {
        const suggestions = analysis.design_suggestions as DesignSuggestions;
        setDetectedItems(suggestions.detected_items || []);
        setSuggestions(suggestions.furniture_placement_suggestions || []);
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Failed to load room data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!canvasRef.current || !imageUrl || fabricCanvas) return;

    const initCanvas = async () => {
      const canvas = new FabricCanvas(canvasRef.current!, {
        width: 800,
        height: 600,
        backgroundColor: "#f5f5f5",
      });

      // Load room image
      const img = await FabricImage.fromURL(imageUrl, {
        crossOrigin: "anonymous",
      });

      // Scale image to fit canvas
      const scale = Math.min(
        canvas.width! / img.width!,
        canvas.height! / img.height!
      );
      img.scale(scale);
      img.set({
        selectable: false,
        evented: false,
      });
      canvas.add(img);
      canvas.sendObjectToBack(img);

      // Add detected furniture items as draggable boxes
      itemObjectsRef.current.clear();
      
      detectedItems.forEach((item, index) => {
        const box = new Rect({
          left: (item.position.x_percent / 100) * canvas.width!,
          top: (item.position.y_percent / 100) * canvas.height!,
          width: (item.position.width_percent / 100) * canvas.width!,
          height: (item.position.height_percent / 100) * canvas.height!,
          fill: "rgba(59, 130, 246, 0.3)",
          stroke: "#3b82f6",
          strokeWidth: 2,
          angle: item.rotation_degrees,
          cornerColor: "#3b82f6",
          cornerSize: 10,
          transparentCorners: false,
        });

        const label = new Text(item.name, {
          left: (item.position.x_percent / 100) * canvas.width!,
          top: (item.position.y_percent / 100) * canvas.height! - 20,
          fontSize: 14,
          fill: "#1e40af",
          backgroundColor: "rgba(255, 255, 255, 0.9)",
          padding: 4,
          selectable: false,
        });

        canvas.add(box);
        canvas.add(label);

        // Store references for easy access
        itemObjectsRef.current.set(item.name, { box, label });

        // Link label to box movement
        box.on("moving", () => {
          label.set({
            left: box.left!,
            top: box.top! - 20,
          });
          canvas.renderAll();
        });

        box.on("rotating", () => {
          label.set({
            left: box.left!,
            top: box.top! - 20,
          });
          canvas.renderAll();
        });
      });

      setFabricCanvas(canvas);
      toast.success("Room loaded! Drag furniture to rearrange.");
    };

    initCanvas();

    return () => {
      if (fabricCanvas) {
        fabricCanvas.dispose();
      }
    };
  }, [imageUrl, detectedItems]);

  const applySuggestion = (suggestion: PlacementSuggestion) => {
    if (!fabricCanvas) {
      toast.error("Canvas not ready");
      return;
    }

    if (!suggestion.suggested_position) {
      toast.error("Invalid suggestion data");
      console.error("Missing suggested_position:", suggestion);
      return;
    }

    // Get the stored objects for this item
    const itemObjects = itemObjectsRef.current.get(suggestion.item_name);
    
    if (!itemObjects) {
      toast.error(`Could not find ${suggestion.item_name}`);
      console.error("Available items:", Array.from(itemObjectsRef.current.keys()));
      return;
    }

    const { box, label } = itemObjects;

    // Animate the box to the new position
    box.animate(
      {
        left: (suggestion.suggested_position.x_percent / 100) * fabricCanvas.width!,
        top: (suggestion.suggested_position.y_percent / 100) * fabricCanvas.height!,
        angle: suggestion.suggested_position.rotation_degrees || 0,
      },
      {
        duration: 500,
        onChange: () => fabricCanvas.renderAll(),
        onComplete: () => {
          // Update associated label position
          label.set({
            left: box.left!,
            top: box.top! - 20,
          });
          fabricCanvas.renderAll();
          toast.success(`Applied: ${suggestion.reason}`);
        },
      }
    );
  };

  const resetLayout = () => {
    if (!fabricCanvas) {
      toast.error("Canvas not ready");
      return;
    }

    if (detectedItems.length === 0) {
      toast.error("No items to reset");
      return;
    }

    detectedItems.forEach((item) => {
      if (!item.position) {
        console.error("Item missing position:", item);
        return;
      }

      const itemObjects = itemObjectsRef.current.get(item.name);
      
      if (itemObjects) {
        const { box, label } = itemObjects;
        
        box.set({
          left: (item.position.x_percent / 100) * fabricCanvas.width!,
          top: (item.position.y_percent / 100) * fabricCanvas.height!,
          angle: item.rotation_degrees || 0,
        });

        label.set({
          left: box.left!,
          top: box.top! - 20,
        });
      }
    });

    fabricCanvas.renderAll();
    toast.success("Layout reset to original");
  };

  const saveLayout = () => {
    if (!fabricCanvas) {
      toast.error("Canvas not ready");
      return;
    }

    try {
      const dataUrl = fabricCanvas.toDataURL({
        format: "png",
        quality: 1,
        multiplier: 2,
      });

      const link = document.createElement("a");
      link.download = `room-layout-${id}.png`;
      link.href = dataUrl;
      link.click();

      toast.success("Layout saved!");
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save layout");
    }
  };

  const generateUpdatedImage = async () => {
    if (!fabricCanvas) {
      toast.error("Canvas not ready");
      return;
    }

    setIsGenerating(true);
    toast.loading("Generating updated room image with AI...");

    try {
      // Get current positions of all items
      const currentPositions = Array.from(itemObjectsRef.current.entries()).map(
        ([name, { box }]) => {
          const item = detectedItems.find((i) => i.name === name);
          return {
            name,
            category: item?.category || "furniture",
            original_position: item?.position,
            current_position: {
              x_percent: ((box.left || 0) / fabricCanvas.width!) * 100,
              y_percent: ((box.top || 0) / fabricCanvas.height!) * 100,
              width_percent: ((box.width || 0) / fabricCanvas.width!) * 100,
              height_percent: ((box.height || 0) / fabricCanvas.height!) * 100,
            },
            rotation_degrees: box.angle || 0,
          };
        }
      );

      // Call edge function to generate updated image
      const { data, error } = await supabase.functions.invoke("generate-updated-room", {
        body: {
          original_image_url: imageUrl,
          current_positions: currentPositions,
        },
      });

      if (error) throw error;

      if (data?.image) {
        setGeneratedImageUrl(data.image);
        toast.success("Updated room image generated!");
      } else {
        throw new Error("No image returned from AI");
      }
    } catch (error) {
      console.error("Error generating image:", error);
      toast.error("Failed to generate updated image");
    } finally {
      setIsGenerating(false);
      toast.dismiss();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-accent/5 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading room...</p>
        </div>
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
          <Button variant="ghost" onClick={() => navigate(`/results/${id}`)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Results
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Canvas Area */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold">Virtual Furniture Rearranger</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={resetLayout}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reset
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    onClick={generateUpdatedImage}
                    disabled={isGenerating}
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    {isGenerating ? "Generating..." : "Generate Updated Image"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={saveLayout}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>
              </div>
              <div className="border border-border rounded-lg overflow-hidden bg-muted">
                <canvas ref={canvasRef} />
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                💡 Drag furniture boxes to rearrange. Rotate using corner handles. Click suggestions on the right to apply AI recommendations.
              </p>
            </Card>

            {/* Generated Image Preview */}
            {generatedImageUrl && (
              <Card className="p-6 mt-4">
                <h3 className="text-xl font-semibold mb-4">AI-Generated Updated Room</h3>
                <img
                  src={generatedImageUrl}
                  alt="AI-generated updated room"
                  className="w-full rounded-lg border border-border"
                />
                <p className="text-sm text-muted-foreground mt-3">
                  ✨ This is how your room looks with the new furniture arrangement!
                </p>
              </Card>
            )}
          </div>

          {/* Suggestions Panel */}
          <div className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-primary" />
                  AI Suggestions
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSuggestions(!showSuggestions)}
                >
                  {showSuggestions ? "Hide" : "Show"}
                </Button>
              </div>

              {showSuggestions && suggestions.length > 0 ? (
                <div className="space-y-3">
                  {suggestions
                    .sort((a, b) => {
                      const priority = { high: 3, medium: 2, low: 1 };
                      return (
                        priority[b.priority as keyof typeof priority] -
                        priority[a.priority as keyof typeof priority]
                      );
                    })
                    .map((suggestion, index) => (
                      <div
                        key={index}
                        className="p-3 border border-border rounded-lg bg-card hover:bg-accent/5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <p className="font-medium text-sm">{suggestion.item_name}</p>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${
                                suggestion.priority === "high"
                                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                  : suggestion.priority === "medium"
                                  ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                                  : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              }`}
                            >
                              {suggestion.priority}
                            </span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => applySuggestion(suggestion)}
                          >
                            Apply
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">{suggestion.reason}</p>
                        <p className="text-xs text-primary font-medium">
                          {suggestion.improvement_type}
                        </p>
                      </div>
                    ))}
                </div>
              ) : showSuggestions ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No placement suggestions available
                </p>
              ) : null}
            </Card>

            <Card className="p-4">
              <h3 className="text-lg font-semibold mb-3">Detected Furniture</h3>
              <div className="space-y-2">
                {detectedItems.map((item, index) => (
                  <div
                    key={index}
                    className="p-2 border border-border rounded bg-card text-sm"
                  >
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {item.category}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Rearranger;
