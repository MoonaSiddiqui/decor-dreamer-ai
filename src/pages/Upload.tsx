import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Home, Upload as UploadIcon, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";

const Upload = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [roomType, setRoomType] = useState("");
  const [culturalStyle, setCulturalStyle] = useState("pakistani_modern");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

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
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size must be less than 10MB");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !selectedFile) {
      toast.error("Please select an image");
      return;
    }

    setLoading(true);

    try {
      // Create project
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          name: projectName,
          room_type: roomType,
          cultural_style: culturalStyle,
          status: "processing",
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Upload image
      const fileExt = selectedFile.name.split(".").pop();
      const filePath = `${user.id}/${project.id}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("room-images")
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("room-images")
        .getPublicUrl(filePath);

      // Save image reference
      await supabase.from("project_images").insert({
        project_id: project.id,
        image_url: publicUrl,
        image_type: "before",
      });

      // Call AI analysis edge function
      const { data: analysisData, error: analysisError } = await supabase.functions.invoke(
        "analyze-room",
        {
          body: {
            projectId: project.id,
            imageUrl: publicUrl,
            roomType,
            culturalStyle,
            minBudget: parseInt(minBudget) || 0,
            maxBudget: parseInt(maxBudget) || 0,
          },
        }
      );

      if (analysisError) throw analysisError;

      toast.success("Analysis complete!");
      navigate(`/results/${project.id}`);
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to process image");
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
            <span className="text-xl font-bold text-foreground">HomeGenius AI</span>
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
                  <SelectItem value="living-room">Living Room</SelectItem>
                  <SelectItem value="bedroom">Bedroom</SelectItem>
                  <SelectItem value="kitchen">Kitchen</SelectItem>
                  <SelectItem value="lounge">Lounge</SelectItem>
                  <SelectItem value="office">Office</SelectItem>
                  <SelectItem value="dining-room">Dining Room</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="culturalStyle">Cultural Design Style</Label>
              <Select value={culturalStyle} onValueChange={setCulturalStyle} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select cultural style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pakistani_modern">🏙️ Pakistani Modern</SelectItem>
                  <SelectItem value="traditional_sindhi">🎨 Traditional Sindhi</SelectItem>
                  <SelectItem value="mughal_islamic">🕌 Mughal/Indo-Islamic</SelectItem>
                  <SelectItem value="minimalist_pakistani">✨ Minimalist Pakistani</SelectItem>
                  <SelectItem value="desi_luxury">💎 Desi Luxury</SelectItem>
                  <SelectItem value="punjabi_heritage">🌾 Punjabi Heritage</SelectItem>
                  <SelectItem value="balochi_textile">🧵 Balochi Textile</SelectItem>
                </SelectContent>
              </Select>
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
                <Label htmlFor="image">Room Photo</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                  {previewUrl ? (
                    <div className="space-y-4">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="max-h-64 mx-auto rounded-lg shadow-md"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl(null);
                        }}
                      >
                        Change Image
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <UploadIcon className="w-12 h-12 mx-auto text-muted-foreground" />
                      <div className="text-muted-foreground">
                        <Label htmlFor="image" className="cursor-pointer text-primary hover:underline">
                          Click to upload
                        </Label>
                        {" or drag and drop"}
                      </div>
                      <p className="text-xs text-muted-foreground">PNG, JPG, WEBP up to 10MB</p>
                      <Input
                        id="image"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                        required
                      />
                    </div>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={loading || !selectedFile}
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
    </div>
  );
};

export default Upload;
