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

    // Cultural style descriptions - refined for practical, realistic design
    // Design rules: Preserve core style identity, adapt to mood, adjust for room type, ensure practicality and realism
    const culturalStyles = {
      pakistani_modern: "modern Pakistani aesthetic with clean lines, local textiles, and contemporary Pakistani furniture",
      italy: "Italian design with premium bold elegance, marble accents, warm neutrals, refined craftsmanship, and sophisticated materials",
      france: "French design with luxurious elegance, opulent chandeliers, ornate moldings, gilded accents, rich velvet fabrics, marble surfaces, classic Parisian grandeur, sophisticated color palette of ivory, gold, and soft pastels, antique-inspired furniture with refined craftsmanship",
      minimalist_pakistani: "minimalist Pakistani style with subtle local touches and clean, functional design",
      desi_luxury: "luxurious Desi style with rich fabrics, ornate details, and premium Pakistani materials",
      japan: "Japanese design with minimal aesthetic, natural materials like wood and bamboo, calm and balanced atmosphere, functional simplicity",
      scandinavia: "Scandinavian design with simple functional approach, light colors, cozy minimalism, natural textures, and practical comfort",
      western: "Western/contemporary international style with modern furniture, neutral palettes, and minimalist design"
    };

    const selectedCulturalStyle = culturalStyles[culturalStyle as keyof typeof culturalStyles] || culturalStyle || culturalStyles.pakistani_modern;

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
- Cultural style: ${culturalStyle} - ${selectedCulturalStyle}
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

CRITICAL CONSTRAINTS:
- DO NOT suggest moving or repositioning windows, doors, or any permanent architectural features
- Windows must remain in their current positions  
- Only suggest moveable furniture and decor changes
- Design for the ${roomSize || "detected"} room size
- Recommend appropriately-scaled furniture and layouts

${minBudget && maxBudget ? `
BUDGET MANAGEMENT:
The user has set a budget range of PKR ${minBudget} to PKR ${maxBudget}. Follow these rules:
1. First, prioritize HIGH PRIORITY items that fit within the budget
2. If the total cost exceeds the maximum budget, separate items into two lists:
   - "within_budget_items": Essential, high-priority items that fit within the maximum budget
   - "exceeded_budget_items": Lower priority, nice-to-have items that exceed the budget
3. Mark all exceeded budget items with priority "low"
4. Items in exceeded_budget_items should be suggestions that could be done later or are optional upgrades
5. Always keep essential repairs and must-have improvements within budget
` : 'No budget specified - provide all recommendations with appropriate priorities.'}

REQUIRED PIPELINE - Follow ALL steps:

1. IMAGE ANALYSIS
- Detect ALL existing furniture (including tables, chairs, sofas, beds, etc.), fixtures, materials, lighting, flooring, wall colors
- Detect ALL decor items (including vases, artwork, plants, cushions, rugs, etc.)
- For EACH furniture item, estimate its position in the room (approximate x, y coordinates as percentages from top-left, e.g., 20%, 30%)
- Estimate furniture dimensions relative to room (width and height as percentage of room, e.g., 15%, 10%)
- Detect furniture orientation/rotation (facing direction)
- Estimate room dimensions using visible reference objects (door ≈ 0.9m, standard chair ≈ 0.5m)
- Verify room size matches user input (${roomSize || "not specified - estimate it"})
- Identify problem areas (damaged walls, poor lighting, cluttered zones, awkward layouts)
- Output detected items with confidence scores (0-1)

2. GENERATE COMPLETE BILL OF MATERIALS (BOM)
IMPORTANT: Include ALL furniture types (tables, chairs, sofas, beds, storage units, etc.) and ALL decor items (vases, artwork, plants, cushions, rugs, wall hangings, etc.)
For EACH recommended item provide:
- Name (specific, e.g., "3-seater fabric sofa", "Coffee table - glass top", "Decorative ceramic vase")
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

7. DETAILED COST BREAKDOWN
Create a single comprehensive renovation plan that maximizes the user's budget.
Break down ONLY new changes, innovations, and repairs with:
- Specific product names and specifications
- Exact quantities needed
- Unit measurements (liters, sqft, pieces, meters)
- Cost per item and total cost
- Material specifications
- Installation requirements

For paint: specify liters needed, coverage area, number of coats
For flooring: specify total sqft, wastage allowance
For furniture: exact dimensions and material specifications
Include ALL installation materials (screws, adhesives, primers, sealants)

DO NOT include costs for existing items that don't need replacement or repair.
Focus ONLY on new purchases, renovations, and necessary repairs.

8. CONFIDENCE & ASSUMPTIONS
For each major cost category:
- Confidence score (0-1)
- List assumptions made
- Recommendations to improve accuracy

CULTURAL REQUIREMENTS:
- Apply ${culturalStyle} style: ${selectedCulturalStyle}
- If Pakistani style: use local decor patterns (ajrak, truck-art, jharokha, phulkari)
- Climate-friendly fabrics for Pakistan's weather
- Local craftsmanship and materials where appropriate
- Consider cultural color preferences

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
    "style": "${culturalStyle}",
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
      "item_name": "MUST exactly match a name from detected_items array - ONLY suggest moving existing detected items",
      "suggested_position": {
        "x_percent": 25,
        "y_percent": 35,
        "rotation_degrees": 45
      },
      "reason": "why this placement is better (e.g., better flow, more space, feng shui, lighting, better functionality)",
      "priority": "high/medium/low",
      "improvement_type": "repositioning/rotation/spacing"
    }
  ],
  "bom": [
    {
      "id": "item_001",
      "name": "Specific item name (e.g., 'White Ceiling Paint - Jotun Essence 18L')",
      "quantity": 1,
      "unit": "liters|sqft|pieces|meters|kg",
      "dimensions": "LxWxH or area or N/A",
      "material": "material/brand/finish specification",
      "category": "furniture|lighting|decor|paint|flooring|hardware|textiles|electrical|plumbing|carpentry",
      "priority": "must-have|recommended|optional",
      "unit_price_pkr": 0,
      "total_pkr": 0,
      "confidence": 0.85,
      "where_to_buy": ["Specific store name 1", "Specific store name 2"],
      "sourcing_notes": "Brief note on where/how to find this in Pakistan",
      "alternatives": ["Alternative product 1", "Alternative product 2"]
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
        tools: [
          {
            type: "function",
            function: {
              name: "provide_room_analysis",
              description: "Provide comprehensive room analysis with BOM and cost breakdown",
              parameters: {
                type: "object",
                properties: {
                  meta: {
                    type: "object",
                    properties: {
                      room_type: { type: "string" },
                      style: { type: "string" },
                      estimated_dimensions: { type: "string" },
                      estimated_area_sqft: { type: "number" },
                      analysis_date: { type: "string" },
                      currency: { type: "string" }
                    },
                    required: ["room_type", "style", "estimated_dimensions", "estimated_area_sqft", "analysis_date", "currency"]
                  },
                  detected_items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        category: { type: "string" },
                        condition: { type: "string" },
                        confidence: { type: "number" },
                        position: {
                          type: "object",
                          properties: {
                            x_percent: { type: "number" },
                            y_percent: { type: "number" },
                            width_percent: { type: "number" },
                            height_percent: { type: "number" }
                          }
                        },
                        rotation_degrees: { type: "number" },
                        notes: { type: "string" }
                      },
                      required: ["name", "category", "condition", "confidence"]
                    }
                  },
                  furniture_placement_suggestions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        item_name: { type: "string" },
                        suggested_position: {
                          type: "object",
                          properties: {
                            x_percent: { type: "number" },
                            y_percent: { type: "number" },
                            rotation_degrees: { type: "number" }
                          }
                        },
                        reason: { type: "string" },
                        priority: { type: "string" },
                        improvement_type: { type: "string" }
                      },
                      required: ["item_name", "reason", "priority"]
                    }
                  },
                   within_budget_items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        name: { type: "string" },
                        quantity: { type: "number" },
                        unit: { type: "string" },
                        dimensions: { type: "string" },
                        material: { type: "string" },
                        category: { type: "string" },
                        priority: { type: "string" },
                        unit_price_pkr: { type: "number" },
                        total_pkr: { type: "number" },
                        confidence: { type: "number" },
                        where_to_buy: { type: "array", items: { type: "string" } },
                        sourcing_notes: { type: "string" },
                        alternatives: { type: "array", items: { type: "string" } }
                      },
                      required: ["id", "name", "quantity", "unit", "category", "priority", "unit_price_pkr", "total_pkr"]
                    }
                  },
                  exceeded_budget_items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        name: { type: "string" },
                        quantity: { type: "number" },
                        unit: { type: "string" },
                        dimensions: { type: "string" },
                        material: { type: "string" },
                        category: { type: "string" },
                        priority: { type: "string", enum: ["low"] },
                        unit_price_pkr: { type: "number" },
                        total_pkr: { type: "number" },
                        confidence: { type: "number" },
                        where_to_buy: { type: "array", items: { type: "string" } },
                        sourcing_notes: { type: "string" },
                        alternatives: { type: "array", items: { type: "string" } }
                      },
                      required: ["id", "name", "quantity", "unit", "category", "priority", "unit_price_pkr", "total_pkr"]
                    }
                  },
                  cost_breakdown: {
                    type: "object",
                    properties: {
                      categories: { type: "object" },
                      labor: { type: "object" },
                      other_costs: { type: "object" },
                      materials_total_pkr: { type: "number" },
                      labor_total_pkr: { type: "number" },
                      other_total_pkr: { type: "number" },
                      grand_total_pkr: { type: "number" },
                      cost_per_sqft_pkr: { type: "number" },
                      within_budget_total_pkr: { type: "number" },
                      exceeded_budget_total_pkr: { type: "number" }
                    },
                    required: ["materials_total_pkr", "labor_total_pkr", "other_total_pkr", "grand_total_pkr"]
                  },
                  heat_map: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        issue: { type: "string" },
                        category: { type: "string" },
                        urgency: { type: "string" },
                        location: { type: "string" },
                        estimated_cost_to_fix_pkr: { type: "number" }
                      },
                      required: ["issue", "category", "urgency", "location"]
                    }
                  },
                  assumptions: {
                    type: "array",
                    items: { type: "string" }
                  },
                  summary: { type: "string" },
                  color_palette: {
                    type: "object",
                    properties: {
                      detected_colors: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            name: { type: "string" },
                            hex: { type: "string" }
                          }
                        }
                      },
                      recommended_colors: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            name: { type: "string" },
                            hex: { type: "string" },
                            purpose: { type: "string" }
                          }
                        }
                      }
                    }
                  }
                },
                required: ["meta", "detected_items", "within_budget_items", "exceeded_budget_items", "cost_breakdown", "summary"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "provide_room_analysis" } }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI API error:", aiResponse.status, errorText);

      // IMPORTANT: Return 200 with a structured error so the client doesn't surface
      // the generic "Edge function returned a non-2xx status code" message.
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: 402,
              message:
                "Out of AI credits. Please add credits in Settings → Workspace → Usage to continue.",
            },
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: 429,
              message: "Rate limit exceeded. Please try again in a few moments.",
            },
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      throw new Error(`AI analysis failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall || toolCall.function?.name !== "provide_room_analysis") {
      throw new Error("No valid AI response");
    }

    const analysisResult = JSON.parse(toolCall.function.arguments);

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
                  text: `Transform this ${roomType} with ${selectedCulturalStyle} interior design.

STYLE APPLICATION RULES:
- Preserve the core identity of the selected style (${culturalStyle})
- Adapt colors, lighting, furniture, and layout to match the mood: ${emotionMood || "balanced"}
- Adjust functionality and layout according to the room type: ${roomType}
- Ensure practicality, comfort, and realism - avoid over-designed or overly fancy results

CRITICAL CONSTRAINTS:
- Maintain the EXACT room dimensions, layout, and spatial constraints
- Keep the same room size and proportions
- Maintain existing architectural elements (windows, doors, ceiling height)
- Preserve the floor area and wall dimensions
- Keep furniture placement realistic for the available space

Apply practical improvements:
- Appropriate lighting suitable for the space and mood
- Furniture scaled correctly to the room, matching the style
- Color palette that reflects ${selectedCulturalStyle} without being excessive
- Tasteful decor that fits the room dimensions and purpose
- Professional interior design that is realistic and livable`,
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
        within_budget_items: analysisResult.within_budget_items || [],
        exceeded_budget_items: analysisResult.exceeded_budget_items || [],
        cost_breakdown: analysisResult.cost_breakdown,
        plans: analysisResult.plans,
      },
      heat_map_analysis: analysisResult.heat_map || [],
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
