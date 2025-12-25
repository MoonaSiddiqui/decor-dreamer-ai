import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Home, Upload as UploadIcon, ArrowLeft, Loader2, Camera, RotateCw } from "lucide-react";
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
      // Create project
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

      // Upload all images
      const uploadedUrls: string[] = [];
      
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const fileExt = file.name.split(".").pop();
        const filePath = `${user.id}/${project.id}-${i}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("room-images")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from("room-images")
          .getPublicUrl(filePath);

        uploadedUrls.push(publicUrl);

        // Save image reference
        await supabase.from("project_images").insert({
          project_id: project.id,
          image_url: publicUrl,
          image_type: "before",
        });
      }

      // Call AI analysis edge function with first image (primary view)
      const { data: analysisData, error: analysisError } = await supabase.functions.invoke(
        "analyze-room",
        {
          body: {
            projectId: project.id,
            imageUrl: uploadedUrls[0], // Primary image for analysis
            imageUrls: uploadedUrls, // All images for context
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
        // Handle specific error types
        if (analysisError.message?.includes("402")) {
          toast.error("Out of AI credits. Please add credits in Settings → Workspace → Usage to continue.");
          throw new Error("Payment required");
        }
        throw analysisError;
      }

      toast.success("Analysis complete!");
      navigate(`/results/${project.id}`);
    } catch (error: any) {
      console.error("Upload error:", error);
      
      // Check if it's a payment/credits error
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
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/10 to-accent/5">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/dashboard")}>
            <Home className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold text-foreground">DesignMind AI</span>
          </div>
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="text-3xl">Upload Your Room</CardTitle>
            <CardDescription className="text-base">
              Upload a photo and let our AI analyze your space
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="projectName">Project Name</Label>
                <Input
                  id="projectName"
                  placeholder="e.g., Living Room Makeover"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                />
              </div>

            <div className="space-y-2">
              <Label htmlFor="roomType">Room Type</Label>
              <Select value={roomType} onValueChange={setRoomType} required>
                <SelectTrigger>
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

            <div className="space-y-3">
              <Label>Room Size</Label>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={roomSize === "small" ? "default" : "outline"}
                  onClick={() => setRoomSize("small")}
                  className="flex-1"
                >
                  Small (≤100 sq ft)
                </Button>
                <Button
                  type="button"
                  variant={roomSize === "medium" ? "default" : "outline"}
                  onClick={() => setRoomSize("medium")}
                  className="flex-1"
                >
                  Medium (100-200 sq ft)
                </Button>
                <Button
                  type="button"
                  variant={roomSize === "large" ? "default" : "outline"}
                  onClick={() => setRoomSize("large")}
                  className="flex-1"
                >
                  Large (&gt;200 sq ft)
                </Button>
              </div>
              {!roomSize && (
                <p className="text-sm text-muted-foreground">
                  Please select room size for accurate design recommendations
                </p>
              )}
            </div>

            <div className="space-y-3">
              <Label>Mood & Ambiance</Label>
              <p className="text-sm text-muted-foreground">
                Select the emotional tone you want for your space
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {moodOptions.map((mood) => (
                  <Button
                    key={mood.value}
                    type="button"
                    variant={emotionMood === mood.value ? "default" : "outline"}
                    onClick={() => setEmotionMood(mood.value)}
                    className="h-auto py-3 px-3 flex flex-col items-center gap-1"
                  >
                    <span className="text-lg">{mood.label}</span>
                    <span className="text-xs opacity-80">{mood.description}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <Label>Design Style</Label>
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
                    className="h-auto py-2 px-4"
                  >
                    {style.label}
                  </Button>
                ))}
              </div>
              
              <div className="space-y-2 mt-4">
                <Label htmlFor="customStyle">Or Enter Your Own Style</Label>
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
                />
                {isCustomStyle && customStyle && (
                  <p className="text-sm text-muted-foreground">
                    Using custom style: <span className="font-semibold">{customStyle}</span>
                  </p>
                )}
              </div>
            </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minBudget">Min Budget (PKR)</Label>
                  <Input
                    id="minBudget"
                    type="number"
                    placeholder="50,000"
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxBudget">Max Budget (PKR)</Label>
                  <Input
                    id="maxBudget"
                    type="number"
                    placeholder="200,000"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <Label>Room Photos (up to 5)</Label>
                {/* Hidden file input */}
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                  {previewUrls.length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {previewUrls.map((url, index) => (
                          <div key={index} className="relative group">
                            <div
                              className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
                              onClick={() => handleRotateImage(index)}
                            >
                              <RotateCw className="w-4 h-4 text-foreground" />
                            </div>
                            <img
                              src={url}
                              alt={`Preview ${index + 1}`}
                              className="h-32 w-full object-cover rounded-lg shadow-md transition-transform duration-300"
                              style={{ transform: `rotate(${imageRotations[index] || 0}deg)` }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-3 justify-center">
                        {selectedFiles.length < 5 && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleCameraClick}
                            >
                              <Camera className="w-4 h-4 mr-2" />
                              Take Photo
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleUploadClick}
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
                        >
                          Clear All
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <UploadIcon className="w-12 h-12 mx-auto text-muted-foreground" />
                      <div className="text-muted-foreground">
                        Choose how to add photos
                      </div>
                      <div className="flex gap-3 justify-center flex-wrap">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleCameraClick}
                        >
                          <Camera className="w-5 h-5 mr-2" />
                          Take Photo
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleUploadClick}
                        >
                          <UploadIcon className="w-5 h-5 mr-2" />
                          Upload Files
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 10MB each (max 5 images)</p>
                    </div>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={loading || selectedFiles.length === 0}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing Your Space...
                  </>
                ) : (
                  <>
                    <UploadIcon className="w-5 h-5 mr-2" />
                    Analyze Room
                  </>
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
