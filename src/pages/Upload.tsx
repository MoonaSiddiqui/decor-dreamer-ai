import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Home, Upload as UploadIcon, ArrowLeft, Loader2, Camera, RotateCw, Sparkles, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";
import { CameraCapture } from "@/components/CameraCapture";

const Upload = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [roomType, setRoomType] = useState("");
  const [culturalStyle, setCulturalStyle] = useState("pakistani_modern");
  const [customStyle, setCustomStyle] = useState("");
  const [isCustomStyle, setIsCustomStyle] = useState(false);
  const [roomSize, setRoomSize] = useState("");
  const [emotionMood, setEmotionMood] = useState("");

  const moodOptions = [
    { value: "calm", label: "😌 Calm", description: "Peaceful & relaxing" },
    { value: "productive", label: "💼 Productive", description: "Focus & efficiency" },
    { value: "luxurious", label: "💎 Luxurious", description: "Elegant & premium" },
    { value: "warm", label: "🔥 Warm", description: "Cozy & inviting" },
    { value: "energetic", label: "⚡ Energetic", description: "Vibrant & dynamic" },
    { value: "kid_friendly", label: "🎨 Kid-Friendly", description: "Playful & safe" },
    { value: "study_focused", label: "📚 Study-Focused", description: "Concentration & learning" },
    { value: "cozy", label: "🛋️ Cozy", description: "Comfortable & intimate" },
  ];

  const designStyles = [
    { value: "pakistani_modern", label: "🏙️ Pakistani Modern" },
    { value: "italy", label: "Italian" },
    { value: "france", label: "French" },
    { value: "minimalist_pakistani", label: "✨ Minimalist Pakistani" },
    { value: "desi_luxury", label: "💎 Desi Luxury" },
    { value: "japan", label: "Japanese" },
    { value: "scandinavia", label: "Scandinavian" },
  ];
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [imageRotations, setImageRotations] = useState<number[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }
      setUser(session.user);
    };

    initAuth();
  }, [navigate]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const validFiles = files.filter(file => {
        if (file.size > 10 * 1024 * 1024) {
          toast.error(`${file.name} is too large. Max size is 10MB`);
          return false;
        }
        return true;
      });
      
      const totalFiles = selectedFiles.length + validFiles.length;
      if (totalFiles > 5) {
        toast.error("Maximum 5 images allowed");
        const remainingSlots = 5 - selectedFiles.length;
        const filesToAdd = validFiles.slice(0, remainingSlots);
        setSelectedFiles([...selectedFiles, ...filesToAdd]);
        setPreviewUrls([...previewUrls, ...filesToAdd.map(f => URL.createObjectURL(f))]);
        setImageRotations([...imageRotations, ...filesToAdd.map(() => 0)]);
      } else {
        setSelectedFiles([...selectedFiles, ...validFiles]);
        setPreviewUrls([...previewUrls, ...validFiles.map(f => URL.createObjectURL(f))]);
        setImageRotations([...imageRotations, ...validFiles.map(() => 0)]);
      }
    }
  };

  const handleCameraClick = () => {
    if (selectedFiles.length >= 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    setCameraOpen(true);
  };

  const handleCameraCapture = (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Photo is too large. Max size is 10MB");
      return;
    }
    
    const totalFiles = selectedFiles.length + 1;
    if (totalFiles > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    
    setSelectedFiles([...selectedFiles, file]);
    setPreviewUrls([...previewUrls, URL.createObjectURL(file)]);
    setImageRotations([...imageRotations, 0]);
  };

  const handleUploadClick = () => {
    if (selectedFiles.length >= 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleRotateImage = (index: number) => {
    setImageRotations(prev => {
      const newRotations = [...prev];
      newRotations[index] = (newRotations[index] + 90) % 360;
      return newRotations;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || selectedFiles.length === 0) {
      toast.error("Please select at least one image");
      return;
    }

    setLoading(true);

    try {
      const finalStyle = isCustomStyle && customStyle ? customStyle : culturalStyle;
      
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          name: projectName,
          room_type: roomType,
          cultural_style: finalStyle,
          status: "processing",
        })
        .select()
        .single();

      if (projectError) throw projectError;

      const uploadedUrls: string[] = [];
      
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const fileExt = file.name.split(".").pop();
        const filePath = `${user.id}/${project.id}-${i}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("room-images")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from("room-images")
          .getPublicUrl(filePath);

        uploadedUrls.push(publicUrl);

        await supabase.from("project_images").insert({
          project_id: project.id,
          image_url: publicUrl,
          image_type: "before",
        });
      }

      const { data: analysisData, error: analysisError } = await supabase.functions.invoke(
        "analyze-room",
        {
          body: {
            projectId: project.id,
            imageUrl: uploadedUrls[0],
            imageUrls: uploadedUrls,
            roomType,
            culturalStyle: finalStyle,
            roomSize,
            emotionMood,
            minBudget: parseInt(minBudget) || 0,
            maxBudget: parseInt(maxBudget) || 0,
          },
        }
      );

      if (analysisError) {
        throw analysisError;
      }

      // Edge function may return HTTP 200 with an error payload (e.g., AI credits / rate limits)
      if ((analysisData as any)?.ok === false) {
        const msg = (analysisData as any)?.error?.message || "Analysis failed";
        toast.error(msg, { duration: 8000 });
        throw new Error(msg);
      }

      toast.success("Analysis complete!");
      navigate(`/results/${project.id}`);
    } catch (error: any) {
      console.error("Upload error:", error);
      
      if (error.message?.includes("402") || error.message?.includes("Payment required") || error.message?.includes("Not enough credits")) {
        toast.error("Out of AI credits. Please add credits in Settings → Workspace → Usage to continue.", {
          duration: 8000,
        });
      } else {
        toast.error(error.message || "Failed to process image");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-hero">
      {/* Decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-40 right-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '-2s' }} />
        <div className="absolute bottom-40 left-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
      </div>

      <header className="relative z-10 border-b border-border/50 glass sticky top-0">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate("/dashboard")}>
            <div className="w-10 h-10 rounded-xl gradient-accent flex items-center justify-center shadow-glow group-hover:scale-105 transition-transform">
              <Home className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">DesignMind AI</span>
          </div>
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="hover:bg-muted">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <div className="relative z-10 container mx-auto px-4 py-12 max-w-3xl">
        <Card className="shadow-card border-border/50 overflow-hidden animate-fade-in-up">
          <div className="h-1 gradient-accent" />
          <CardHeader className="pb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl gradient-accent flex items-center justify-center shadow-glow">
                <Sparkles className="w-7 h-7 text-primary-foreground" />
              </div>
              <div>
                <CardTitle className="text-3xl">Upload Your Room</CardTitle>
                <CardDescription className="text-base mt-1">
                  Upload a photo and let our AI analyze your space
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-2">
                <Label htmlFor="projectName" className="text-sm font-medium">Project Name</Label>
                <Input
                  id="projectName"
                  placeholder="e.g., Living Room Makeover"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="roomType" className="text-sm font-medium">Room Type</Label>
                <Select value={roomType} onValueChange={setRoomType} required>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="living_room">🛋️ Living Room</SelectItem>
                    <SelectItem value="bedroom">🛏️ Bedroom</SelectItem>
                    <SelectItem value="kitchen">🍳 Kitchen</SelectItem>
                    <SelectItem value="bathroom">🚿 Bathroom</SelectItem>
                    <SelectItem value="dining_room">🍽️ Dining Room</SelectItem>
                    <SelectItem value="office">💼 Office</SelectItem>
                    <SelectItem value="commercial">🏢 Commercial Space</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-medium">Room Size</Label>
                <div className="flex gap-3">
                  {[
                    { value: "small", label: "Small", desc: "≤100 sq ft" },
                    { value: "medium", label: "Medium", desc: "100-200 sq ft" },
                    { value: "large", label: "Large", desc: ">200 sq ft" },
                  ].map((size) => (
                    <Button
                      key={size.value}
                      type="button"
                      variant={roomSize === size.value ? "default" : "outline"}
                      onClick={() => setRoomSize(size.value)}
                      className={`flex-1 h-auto py-3 flex flex-col gap-0.5 ${roomSize === size.value ? 'shadow-soft' : ''}`}
                    >
                      <span className="font-medium">{size.label}</span>
                      <span className="text-xs opacity-75">{size.desc}</span>
                    </Button>
                  ))}
                </div>
                {!roomSize && (
                  <p className="text-sm text-muted-foreground">
                    Select room size for accurate recommendations
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Mood & Ambiance</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Select the emotional tone you want for your space
                  </p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {moodOptions.map((mood) => (
                    <Button
                      key={mood.value}
                      type="button"
                      variant={emotionMood === mood.value ? "default" : "outline"}
                      onClick={() => setEmotionMood(mood.value)}
                      className={`h-auto py-3 px-3 flex flex-col items-center gap-1 ${emotionMood === mood.value ? 'shadow-soft' : ''}`}
                    >
                      <span className="text-base">{mood.label}</span>
                      <span className="text-xs opacity-75">{mood.description}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-medium">Design Style</Label>
                <div className="flex flex-wrap gap-2">
                  {designStyles.map((style) => (
                    <Button
                      key={style.value}
                      type="button"
                      variant={!isCustomStyle && culturalStyle === style.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setCulturalStyle(style.value);
                        setIsCustomStyle(false);
                      }}
                      className={`h-auto py-2.5 px-4 ${!isCustomStyle && culturalStyle === style.value ? 'shadow-soft' : ''}`}
                    >
                      {style.label}
                    </Button>
                  ))}
                </div>
                
                <div className="space-y-2 pt-2">
                  <Label htmlFor="customStyle" className="text-sm text-muted-foreground">Or enter your own style</Label>
                  <Input
                    id="customStyle"
                    type="text"
                    placeholder="e.g., Contemporary Bohemian, Industrial Chic..."
                    value={customStyle}
                    onChange={(e) => {
                      setCustomStyle(e.target.value);
                      if (e.target.value) {
                        setIsCustomStyle(true);
                      } else {
                        setIsCustomStyle(false);
                      }
                    }}
                    className="h-12"
                  />
                  {isCustomStyle && customStyle && (
                    <p className="text-sm text-accent">
                      Using custom style: <span className="font-semibold">{customStyle}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minBudget" className="text-sm font-medium">Min Budget (PKR)</Label>
                  <Input
                    id="minBudget"
                    type="number"
                    placeholder="50,000"
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxBudget" className="text-sm font-medium">Max Budget (PKR)</Label>
                  <Input
                    id="maxBudget"
                    type="number"
                    placeholder="200,000"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    className="h-12"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-medium">Room Photos (up to 5)</Label>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary/50 transition-all duration-300 bg-muted/20">
                  {previewUrls.length > 0 ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {previewUrls.map((url, index) => (
                          <div key={index} className="relative group rounded-xl overflow-hidden shadow-soft">
                            <div
                              className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-background/90 backdrop-blur-sm flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-background shadow-soft"
                              onClick={() => handleRotateImage(index)}
                            >
                              <RotateCw className="w-4 h-4 text-foreground" />
                            </div>
                            <img
                              src={url}
                              alt={`Preview ${index + 1}`}
                              className="h-36 w-full object-cover transition-transform duration-300"
                              style={{ transform: `rotate(${imageRotations[index] || 0}deg)` }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-3 justify-center flex-wrap">
                        {selectedFiles.length < 5 && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleCameraClick}
                              className="shadow-soft"
                            >
                              <Camera className="w-4 h-4 mr-2" />
                              Take Photo
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleUploadClick}
                              className="shadow-soft"
                            >
                              <UploadIcon className="w-4 h-4 mr-2" />
                              Add More
                            </Button>
                          </>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setSelectedFiles([]);
                            setPreviewUrls([]);
                            setImageRotations([]);
                          }}
                          className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50"
                        >
                          Clear All
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6 py-4">
                      <div className="w-20 h-20 rounded-full bg-muted mx-auto flex items-center justify-center">
                        <ImageIcon className="w-10 h-10 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-foreground font-medium mb-1">Choose how to add photos</p>
                        <p className="text-sm text-muted-foreground">PNG, JPG, WEBP up to 10MB each</p>
                      </div>
                      <div className="flex gap-3 justify-center flex-wrap">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleCameraClick}
                          className="shadow-soft"
                        >
                          <Camera className="w-5 h-5 mr-2" />
                          Take Photo
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleUploadClick}
                          className="shadow-soft"
                        >
                          <UploadIcon className="w-5 h-5 mr-2" />
                          Upload Files
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-14 text-lg shadow-glow hover:shadow-card transition-all duration-300"
                disabled={loading || selectedFiles.length === 0}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing Your Space...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5" />
                    Analyze Room
                  </span>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      
      <CameraCapture
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
      />
    </div>
  );
};

export default Upload;