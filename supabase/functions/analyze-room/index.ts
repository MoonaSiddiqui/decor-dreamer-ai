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
    const { projectId, imageUrl, imageUrls, roomType, culturalStyle, roomSize, emotionMood, minBudget, maxBudget } = await req.json();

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

    // Emotion/Mood-based design psychology
    const moodPsychology = {
      calm: {
        colors: ["soft blues", "muted greens", "light grays", "warm whites", "pastel tones"],
        lighting: "soft, diffused lighting with warm temperature (2700-3000K), dimmable options, avoid harsh direct lights",
        principles: "minimize clutter, use natural materials, incorporate plants, gentle curves over sharp edges"
      },
      productive: {
        colors: ["energizing blues", "focused greens", "neutral grays", "accents of yellow or orange"],
        lighting: "bright task lighting (4000-5000K), focused desk lamps, minimal shadows in work areas",
        principles: "organized storage, ergonomic furniture, minimal distractions, clear workspace zones"
      },
      luxurious: {
        colors: ["deep jewel tones", "rich golds", "elegant blacks", "champagne", "burgundy"],
        lighting: "layered lighting with statement fixtures, warm ambient (2700K), accent lighting on art/features",
        principles: "premium materials (marble, velvet, brass), symmetry, sophisticated patterns, high-end finishes"
      },
      warm: {
        colors: ["warm terracotta", "soft oranges", "golden yellows", "rich browns", "cream"],
        lighting: "warm ambient lighting (2700-3000K), table lamps, candle-like fixtures, soft glow",
        principles: "textured fabrics, layered textiles, wood accents, inviting seating arrangements"
      },
      energetic: {
        colors: ["vibrant reds", "bright oranges", "bold yellows", "energetic purples", "lime greens"],
        lighting: "bright daylight-like lighting (4000-5000K), colorful accent lights, dynamic fixtures",
        principles: "bold patterns, contrasting colors, open flow, statement pieces, active zones"
      },
      kid_friendly: {
        colors: ["cheerful primaries", "soft pastels", "playful multi-colors", "bright but not overwhelming"],
        lighting: "bright safe lighting (3500-4000K), nightlights, no sharp fixtures, adjustable brightness",
        principles: "rounded furniture, washable materials, safe storage, interactive elements, designated play zones"
      },
      study_focused: {
        colors: ["calming blues", "focused greens", "neutral tones", "minimal accent colors"],
        lighting: "high-quality task lighting (4000-5000K), reduced glare, consistent illumination",
        principles: "minimal distractions, ergonomic setup, organized storage, quiet color palette, designated study area"
      },
      cozy: {
        colors: ["warm neutrals", "soft browns", "gentle grays", "muted earth tones"],
        lighting: "warm intimate lighting (2700K), multiple light sources at various heights, soft ambient glow",
        principles: "plush textiles, layered fabrics, intimate furniture arrangement, soft surfaces, personal touches"
      }
    };

    const selectedMood = emotionMood && moodPsychology[emotionMood as keyof typeof moodPsychology] 
      ? moodPsychology[emotionMood as keyof typeof moodPsychology] 
      : null;

    // DesignEstimator AI Analysis
    const aiPrompt = `You are DesignEstimator, an AI interior-design and cost-estimation expert for Pakistan.

INPUTS PROVIDED:
- Room type: ${roomType}
- Room size: ${roomSize || "estimated from images"}
- Cultural style: ${selectedCulturalStyle}
- Emotion/Mood Goal: ${emotionMood || "balanced/neutral"}
- Budget range: ${minBudget || 50000} to ${maxBudget || 200000} PKR
- Location: Pakistan
- Currency: PKR

${selectedMood ? `
EMOTION-BASED DESIGN REQUIREMENTS (${emotionMood.toUpperCase()}):
Apply color psychology and lighting principles to create a ${emotionMood} atmosphere:

COLOR PALETTE:
- Primary colors: ${selectedMood.colors.join(", ")}
- Use these colors strategically in walls, furniture, and accents
- Balance bold colors with neutrals for harmony

LIGHTING STRATEGY:
- ${selectedMood.lighting}
- Layer ambient, task, and accent lighting appropriately
- Consider natural light interaction with artificial sources

DESIGN PRINCIPLES:
- ${selectedMood.principles}
- Every design choice should reinforce the ${emotionMood} mood
- Use psychology of space, color, and light to achieve emotional goals
` : ""}

CRITICAL: Design for the ${roomSize || "detected"} room size. Recommend appropriately-scaled furniture and layouts.

REQUIRED PIPELINE - Follow ALL steps:

1. IMAGE ANALYSIS
- Detect ALL existing furniture, fixtures, materials, lighting, flooring, wall colors
- For EACH furniture item, estimate its position in the room (approximate x, y coordinates as percentages from top-left, e.g., 20%, 30%)
- Estimate furniture dimensions relative to room (width and height as percentage of room, e.g., 15%, 10%)
- Detect furniture orientation/rotation (facing direction)
- Estimate room dimensions using visible reference objects (door ≈ 0.9m, standard chair ≈ 0.5m)
- Verify room size matches user input (${roomSize || "not specified - estimate it"})
- Identify problem areas (damaged walls, poor lighting, cluttered zones, awkward layouts)
- Output detected items with confidence scores (0-1)

2. GENERATE COMPLETE BILL OF MATERIALS (BOM)
For EACH recommended item provide:
- Name (specific, e.g., "3-seater fabric sofa")
- Quantity
- Dimensions/size (e.g., "200cm x 90cm x 80cm")
- Material & finish (e.g., "fabric upholstery, wooden legs")
- Category: furniture/lighting/decor/paint/flooring/hardware/textiles/electrical
- Waste factor (%) where applicable (e.g., paint: 10%, tiles: 15%)
- Installation task required (if any)
- Priority: must-have/recommended/optional
- Unit price in PKR (use local market benchmarks)

3. COST ESTIMATION (use Pakistani market prices)
Price sources: Daraz, Interwood, Habitt, Lucky Furnishers, HomeCentre, local markets
For EACH item:
- Unit price (PKR)
- Quantity
- Subtotal
- Estimated shipping (if applicable)
- Taxes/VAT (if applicable)
- Confidence score (0-1)
- Price assumptions if uncertain

4. LABOR & INSTALLATION COSTS
Estimate based on Pakistani market rates:
- Painting: PKR 40-60 per sq ft
- Electrical installation: PKR 500-1500 per point
- Furniture assembly: PKR 500-2000 per item
- Curtain installation: PKR 300-800 per window
- Flooring installation: PKR 50-150 per sq ft
Label estimates clearly if rates are assumed.

5. OTHER COSTS
- Tools & supplies: nails, screws, adhesive, tape, paint rollers, brushes (itemized)
- Finishing materials
- Waste/extra materials (based on waste factor)
- 10% contingency

6. TOTALS & BREAKDOWN
- Per-item cost
- Per-category summary (furniture total, lighting total, etc.)
- Room grand total
- Budget fit analysis

7. SHOPPING RECOMMENDATIONS - "SHOP THE LOOK PK"
For EACH item in the BOM, provide:
- Product name (specific, searchable)
- Category
- Where to buy in Pakistan:
  * Daraz (with search keywords)
  * Interwood (if furniture)
  * Habitt (if home decor/furniture)
  * Lucky Furnishers (if furniture)
  * Urban Galleria (if decor/accessories)
  * Local markets (specify: "Jama Cloth Market, Karachi" or similar)
  * Plant nurseries (if plants: specify local areas)
  * Carpet/rug sellers (if textiles)

For EACH recommended store:
- Estimated price range in PKR
- Search keywords/product suggestions
- Direct Daraz links when possible (format: https://www.daraz.pk/catalog/?q=SEARCH_TERM)
- Store-specific recommendations

Provide 3 budget tiers for each major item:
- Low Budget (30-50% of mid price)
- Mid Budget (recommended)
- Premium (150-200% of mid price)

8. THREE DESIGN OPTIONS (CRITICAL)
Provide complete plans for:

a) BASIC (lowest cost, ~60-70% of max budget)
   - Essential items only
   - Budget materials
   - DIY-friendly
   - List all items with prices

b) RECOMMENDED (balanced, ~80-90% of max budget)
   - ${selectedCulturalStyle} aesthetic
   - Quality materials
   - Professional installation
   - Best value for money
   - List all items with prices

c) PREMIUM (highest quality, full budget)
   - Premium materials
   - Designer pieces
   - Full professional service
   - Luxury ${selectedCulturalStyle} style
   - List all items with prices

9. CONFIDENCE & ASSUMPTIONS
For each major cost category:
- Confidence score (0-1)
- List assumptions made
- Recommendations to improve accuracy

CULTURAL REQUIREMENTS:
- Apply ${selectedCulturalStyle} aesthetic: ${culturalStyles[culturalStyle as keyof typeof culturalStyles]}
- Use local decor patterns (ajrak, truck-art, jharokha, phulkari)
- Climate-friendly fabrics for Pakistan's weather
- Local craftsmanship and materials
- Pakistani color psychology

HEAT MAP ANALYSIS:
- Visual clutter zones (urgency: high/medium/low)
- Outdated items (urgency: high/medium/low)
- Mismatched colors (urgency: high/medium/low)
- Poor lighting spots (urgency: high/medium/low)
- Unused space (urgency: high/medium/low)
- Over-furnished areas (urgency: high/medium/low)

Return JSON with this EXACT structure:
{
  "meta": {
    "room_type": "${roomType}",
    "style": "${selectedCulturalStyle}",
    "estimated_dimensions": "e.g., 12ft x 15ft",
    "estimated_area_sqft": 180,
    "analysis_date": "ISO date",
    "currency": "PKR"
  },
  "detected_items": [
    {
      "name": "item name",
      "category": "furniture/lighting/decor/fixture",
      "condition": "good/fair/poor",
      "confidence": 0.95,
      "position": {
        "x_percent": 20,
        "y_percent": 30,
        "width_percent": 15,
        "height_percent": 10
      },
      "rotation_degrees": 0,
      "notes": "any relevant details"
    }
  ],
  "furniture_placement_suggestions": [
    {
      "item_name": "reference to detected item name",
      "suggested_position": {
        "x_percent": 25,
        "y_percent": 35,
        "rotation_degrees": 45
      },
      "reason": "why this placement is better (e.g., better flow, more space, feng shui, lighting)",
      "priority": "high/medium/low",
      "improvement_type": "repositioning/rotation/removal/spacing"
    }
  ],
  "bom": [
    {
      "id": "item_001",
      "name": "Specific item name",
      "quantity": 1,
      "dimensions": "LxWxH or size",
      "material": "material description",
      "finish": "finish description",
      "category": "furniture/lighting/decor/paint/flooring/hardware/textiles/electrical",
      "waste_factor_percent": 10,
      "installation_task": "task description or null",
      "priority": "must-have/recommended/optional",
      "unit_price_pkr": 0,
      "subtotal_pkr": 0,
      "shipping_pkr": 0,
      "tax_pkr": 0,
      "total_pkr": 0,
      "confidence": 0.85,
      "assumptions": ["list any assumptions"],
      "where_to_buy": ["Store 1", "Store 2"],
      "search_terms": "search keywords"
    }
  ],
  "shopping_recommendations": [
    {
      "item_id": "reference to BOM item_id",
      "item_name": "Item name",
      "category": "furniture/decor/lighting/etc",
      "budget_tiers": {
        "low": {
          "price_range_pkr": [5000, 10000],
          "stores": [
            {
              "name": "Daraz",
              "product_suggestion": "Specific product name or search term",
              "search_url": "https://www.daraz.pk/catalog/?q=product+search",
              "estimated_price_pkr": 7500
            },
            {
              "name": "Local Market",
              "location": "Specific market name and area",
              "product_suggestion": "What to ask for",
              "estimated_price_pkr": 6000
            }
          ],
          "notes": "Budget-friendly options, may have basic features"
        },
        "mid": {
          "price_range_pkr": [15000, 25000],
          "stores": [
            {
              "name": "Interwood/Habitt/Lucky Furnishers",
              "product_suggestion": "Specific product line or style",
              "estimated_price_pkr": 20000
            },
            {
              "name": "Daraz",
              "product_suggestion": "Mid-range product search term",
              "search_url": "https://www.daraz.pk/catalog/?q=product+search",
              "estimated_price_pkr": 18000
            }
          ],
          "notes": "Recommended quality, good value for money"
        },
        "premium": {
          "price_range_pkr": [35000, 50000],
          "stores": [
            {
              "name": "Urban Galleria/Interwood/Habitt",
              "product_suggestion": "Premium product line",
              "estimated_price_pkr": 42000
            },
            {
              "name": "Daraz",
              "product_suggestion": "Premium/imported options",
              "search_url": "https://www.daraz.pk/catalog/?q=premium+product",
              "estimated_price_pkr": 38000
            }
          ],
          "notes": "High-end options with premium materials and finishes"
        }
      },
      "alternatives": [
        {
          "description": "Alternative product suggestion",
          "price_pkr": 0,
          "where_to_find": "Store name or location"
        }
      ],
      "priority": "must-have/recommended/optional"
    }
  ],
  "cost_breakdown": {
    "categories": {
      "furniture": 0,
      "lighting": 0,
      "decor": 0,
      "paint": 0,
      "flooring": 0,
      "textiles": 0,
      "hardware": 0,
      "electrical": 0
    },
    "labor": {
      "painting_sqft": 0,
      "painting_rate_pkr": 50,
      "painting_total_pkr": 0,
      "electrical_points": 0,
      "electrical_rate_pkr": 1000,
      "electrical_total_pkr": 0,
      "furniture_assembly_items": 0,
      "furniture_assembly_total_pkr": 0,
      "other_labor_pkr": 0,
      "labor_subtotal_pkr": 0
    },
    "other_costs": {
      "tools_supplies_pkr": 0,
      "waste_materials_pkr": 0,
      "contingency_percent": 10,
      "contingency_pkr": 0,
      "other_subtotal_pkr": 0
    },
    "materials_total_pkr": 0,
    "labor_total_pkr": 0,
    "other_total_pkr": 0,
    "grand_total_pkr": 0,
    "cost_per_sqft_pkr": 0
  },
  "plans": {
    "basic": {
      "name": "Basic Plan",
      "description": "Essential items, budget-friendly",
      "target_budget_percent": 65,
      "items": ["item IDs from BOM"],
      "total_materials_pkr": 0,
      "total_labor_pkr": 0,
      "total_other_pkr": 0,
      "grand_total_pkr": 0,
      "highlights": ["key feature 1", "key feature 2"]
    },
    "recommended": {
      "name": "Recommended Plan",
      "description": "Balanced quality and cost with ${selectedCulturalStyle} style",
      "target_budget_percent": 85,
      "items": ["item IDs from BOM"],
      "total_materials_pkr": 0,
      "total_labor_pkr": 0,
      "total_other_pkr": 0,
      "grand_total_pkr": 0,
      "highlights": ["key feature 1", "key feature 2"]
    },
    "premium": {
      "name": "Premium Plan",
      "description": "Luxury ${selectedCulturalStyle} design with premium materials",
      "target_budget_percent": 100,
      "items": ["item IDs from BOM"],
      "total_materials_pkr": 0,
      "total_labor_pkr": 0,
      "total_other_pkr": 0,
      "grand_total_pkr": 0,
      "highlights": ["key feature 1", "key feature 2"]
    }
  },
  "heat_map": [
    {
      "issue": "Problem description",
      "category": "visual_clutter|outdated_items|mismatched_colors|poor_lighting|unused_space|over_furnished",
      "urgency": "high|medium|low",
      "location": "Specific area",
      "estimated_cost_to_fix_pkr": 0
    }
  ],
  "assumptions": [
    "List all major assumptions made in pricing and estimation"
  ],
  "summary": "1-2 paragraph overview of the room analysis and recommendations",
  "color_palette": {
    "detected_colors": [{"name": "Color name", "hex": "#HEX"}],
    "recommended_colors": [{"name": "Color name", "hex": "#HEX", "purpose": "walls/accents/etc"}]
  }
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
      let jsonStr = aiContent.trim();
      
      // Remove markdown code block markers
      if (jsonStr.startsWith('```')) {
        // Match ```json or ``` followed by content and ending ```
        const codeBlockMatch = jsonStr.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/);
        if (codeBlockMatch) {
          jsonStr = codeBlockMatch[1].trim();
        } else {
          // Try to remove just the opening and closing markers
          jsonStr = jsonStr.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '').trim();
        }
      }
      
      analysisResult = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Failed to parse AI response. First 500 chars:", aiContent.substring(0, 500));
      console.error("Parse error:", parseError);
      throw new Error("Failed to parse AI analysis. Please try again.");
    }

    // Store comprehensive analysis in database
    const { error: insertError } = await supabaseClient.from("ai_analyses").insert({
      project_id: projectId,
      design_suggestions: {
        meta: analysisResult.meta,
        detected_items: analysisResult.detected_items,
        furniture_placement_suggestions: analysisResult.furniture_placement_suggestions,
        summary: analysisResult.summary,
        plans: analysisResult.plans,
        assumptions: analysisResult.assumptions,
      },
      color_analysis: analysisResult.color_palette,
      budget_recommendations: {
        bom: analysisResult.bom,
        cost_breakdown: analysisResult.cost_breakdown,
        plans: analysisResult.plans,
      },
      heat_map_analysis: analysisResult.heat_map || [],
      shopping_recommendations: analysisResult.shopping_recommendations || [],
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
