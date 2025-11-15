import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { projectId, imageUrl, imageUrls, roomType, culturalStyle, minBudget, maxBudget } = await req.json();

    if (!projectId || !imageUrl) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const allImageUrls = imageUrls || [imageUrl];

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseClient = createClient(supabaseUrl, supabaseKey);

    // Cultural style descriptions
    const culturalStyles = {
      pakistani_modern: "modern Pakistani aesthetic with clean lines, local textiles, and contemporary Pakistani furniture",
      traditional_sindhi: "traditional Sindhi aesthetic with ajrak patterns, mirror work, and vibrant regional colors",
      mughal_islamic: "Mughal/Indo-Islamic design with jharokha-inspired elements, intricate patterns, and royal aesthetics",
      minimalist_pakistani: "minimalist Pakistani style with subtle local touches and clean, functional design",
      desi_luxury: "luxurious Desi style with rich fabrics, ornate details, and premium Pakistani materials",
      punjabi_heritage: "Punjabi heritage design with traditional phulkari motifs, warm colors, and cultural elements",
      balochi_textile: "Balochi textile-inspired design with geometric patterns, earthy tones, and tribal artistry"
    };

    const selectedCulturalStyle = culturalStyles[culturalStyle as keyof typeof culturalStyles] || culturalStyles.pakistani_modern;

    // Call AI to analyze the image
    const aiPrompt = `You are an expert interior designer specializing in Pakistani aesthetics. Analyze this ${roomType} image and provide:
1. Design style assessment with ${selectedCulturalStyle} influence and 5 specific culturally-relevant design suggestions
2. Color palette analysis with hex codes (considering Pakistani color preferences and climate)
3. Comprehensive budget breakdown in PKR with shopping recommendations
4. Room heat map analysis identifying problem areas

CULTURAL DESIGN REQUIREMENTS:
- Apply ${selectedCulturalStyle} aesthetic throughout suggestions
- Use local decor patterns (e.g., ajrak, truck-art colors, jharokha elements, phulkari motifs)
- Recommend climate-friendly fabrics suitable for Pakistan's weather
- Consider local craftsmanship and materials
- Incorporate Pakistani color psychology and preferences

CRITICAL BUDGET REQUIREMENTS:
- TOTAL BUDGET: ${minBudget || 50000} to ${maxBudget || 200000} PKR
- The sum of ALL items MUST stay within this TOTAL budget range
- Include ALL major items: furniture (sofas, tables, chairs), AC/cooling, lighting (lamps, fixtures), wall decor (paintings, art), textiles (curtains, cushions, rugs), and accessories
- Distribute the total budget across all items proportionally
- Each item cost should be realistic for Pakistan market
- For each budget item, suggest WHERE to buy it (Daraz, Interwood, Habitt, Lucky Furnishers, Urban Galleria, local markets)

HEAT MAP ANALYSIS:
Identify and categorize problem areas in the room:
- Visual clutter zones (urgency: high/medium/low)
- Outdated items (urgency: high/medium/low)
- Mismatched colors (urgency: high/medium/low)
- Poor lighting spots (urgency: high/medium/low)
- Unused space (urgency: high/medium/low)
- Over-furnished areas (urgency: high/medium/low)

Return JSON with this exact structure:
{
  "style": "Style name with cultural influence",
  "suggestions": [
    {"title": "Suggestion title", "description": "Detailed culturally-relevant description"}
  ],
  "detected_colors": [
    {"name": "Color name", "hex": "#HEXCODE"}
  ],
  "color_recommendations": [
    "Specific color recommendation 1",
    "Specific color recommendation 2"
  ],
  "budget_items": [
    {
      "item": "Item name (e.g., 2-seater sofa, LED ceiling lamp, wall painting)", 
      "estimated_cost": "PKR X,XXX", 
      "priority": "high/medium/low",
      "where_to_buy": ["Store name 1", "Store name 2"],
      "search_terms": "search terms for finding this item online"
    }
  ],
  "total_estimate": "PKR X,XXX (must be within ${minBudget}-${maxBudget} range)",
  "heat_map": [
    {
      "issue": "Problem description",
      "category": "visual_clutter|outdated_items|mismatched_colors|poor_lighting|unused_space|over_furnished",
      "urgency": "high|medium|low",
      "location": "Specific area in the room"
    }
  ]
}`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: aiPrompt },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI API error:", aiResponse.status, errorText);
      throw new Error(`AI analysis failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content;

    if (!aiContent) {
      throw new Error("No AI response content");
    }

    // Generate redesigned "after" image
    let afterImageUrl = null;
    try {
      const imageGenResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Transform this ${roomType} with ${selectedCulturalStyle} interior design improvements. 
                  
CRITICAL: Maintain the EXACT room dimensions, layout, and spatial constraints visible in the original image.
- Keep the same room size and proportions
- Maintain existing architectural elements (windows, doors, ceiling height)
- Preserve the floor area and wall dimensions
- Keep furniture placement realistic for the available space

Apply improvements:
- Better lighting suitable for the space
- Culturally appropriate furniture scaled correctly to the room
- Improved color palette with ${selectedCulturalStyle} elements
- Stylish decor that fits the room dimensions
- Professional interior design that respects the actual space available`,
                },
                {
                  type: "image_url",
                  image_url: { url: imageUrl },
                },
              ],
            },
          ],
          modalities: ["image", "text"],
        }),
      });

      if (imageGenResponse.ok) {
        const imageGenData = await imageGenResponse.json();
        const generatedImageBase64 = imageGenData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

        if (generatedImageBase64) {
          // Upload generated image to storage
          const base64Data = generatedImageBase64.replace(/^data:image\/\w+;base64,/, "");
          const buffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
          
          const afterFileName = `${projectId}/after-${Date.now()}.png`;
          const { error: uploadError } = await supabaseClient.storage
            .from("room-images")
            .upload(afterFileName, buffer, {
              contentType: "image/png",
              upsert: true,
            });

          if (!uploadError) {
            const { data: urlData } = supabaseClient.storage
              .from("room-images")
              .getPublicUrl(afterFileName);
            
            afterImageUrl = urlData.publicUrl;

            // Store after image reference
            await supabaseClient.from("project_images").insert({
              project_id: projectId,
              image_url: afterImageUrl,
              image_type: "after",
            });
          }
        }
      }
    } catch (imageError) {
      console.error("Image generation error:", imageError);
      // Continue without after image
    }

    // Parse AI response
    let analysisResult;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = aiContent.match(/```json\n?([\s\S]*?)\n?```/) || 
                       aiContent.match(/```\n?([\s\S]*?)\n?```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : aiContent;
      analysisResult = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Failed to parse AI response:", aiContent);
      // Fallback to mock data
      const totalBudget = maxBudget || minBudget || 100000;
      analysisResult = {
        style: "Modern Contemporary",
        suggestions: [
          { title: "Add Ambient Lighting", description: "Install warm LED strips behind furniture" },
          { title: "Texture Layers", description: "Add cushions and throws for depth" },
          { title: "Wall Art", description: "Large canvas pieces for focal points" },
          { title: "Plants", description: "Indoor plants for fresh atmosphere" },
          { title: "Furniture Arrangement", description: "Optimize flow and functionality" },
        ],
        detected_colors: [
          { name: "Warm White", hex: "#FAF9F6" },
          { name: "Soft Beige", hex: "#D4C5B9" },
          { name: "Charcoal", hex: "#36454F" },
        ],
        color_recommendations: [
          "Add terracotta accents for warmth",
          "Consider sage green for natural touch",
          "Deep navy blue for sophistication",
        ],
        budget_items: [
          { item: "3-Seater Sofa", estimated_cost: `PKR ${Math.floor(totalBudget * 0.35).toLocaleString()}`, priority: "high" },
          { item: "Coffee Table", estimated_cost: `PKR ${Math.floor(totalBudget * 0.15).toLocaleString()}`, priority: "high" },
          { item: "LED Ceiling Light", estimated_cost: `PKR ${Math.floor(totalBudget * 0.12).toLocaleString()}`, priority: "high" },
          { item: "Wall Paintings (Set of 3)", estimated_cost: `PKR ${Math.floor(totalBudget * 0.15).toLocaleString()}`, priority: "medium" },
          { item: "Decorative Cushions & Throw", estimated_cost: `PKR ${Math.floor(totalBudget * 0.08).toLocaleString()}`, priority: "medium" },
          { item: "Table Lamp", estimated_cost: `PKR ${Math.floor(totalBudget * 0.08).toLocaleString()}`, priority: "medium" },
          { item: "Indoor Plants with Pots", estimated_cost: `PKR ${Math.floor(totalBudget * 0.07).toLocaleString()}`, priority: "low" },
        ],
        total_estimate: `PKR ${totalBudget.toLocaleString()}`,
      };
    }

    // Store analysis in database
    const { error: insertError } = await supabaseClient.from("ai_analyses").insert({
      project_id: projectId,
      design_suggestions: {
        style: analysisResult.style,
        suggestions: analysisResult.suggestions,
      },
      color_analysis: {
        detected_colors: analysisResult.detected_colors,
        recommendations: analysisResult.color_recommendations,
      },
      budget_recommendations: {
        items: analysisResult.budget_items,
        total_estimate: analysisResult.total_estimate,
      },
      heat_map_analysis: analysisResult.heat_map || [],
      shopping_recommendations: {
        items: analysisResult.budget_items || [],
      },
    });

    if (insertError) {
      console.error("Database insert error:", insertError);
      throw insertError;
    }

    // Update project status
    await supabaseClient
      .from("projects")
      .update({ status: "completed" })
      .eq("id", projectId);

    return new Response(
      JSON.stringify({ success: true, analysis: analysisResult }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in analyze-room:", error);
    const errorMessage = error instanceof Error ? error.message : "Analysis failed";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
