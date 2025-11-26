import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { original_image_url, current_positions } = await req.json();

    if (!original_image_url || !current_positions) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build detailed prompt describing the furniture rearrangement
    const movementDescriptions = current_positions
      .map((item: any) => {
        const orig = item.original_position;
        const curr = item.current_position;
        
        if (!orig) return null;

        const xDiff = curr.x_percent - orig.x_percent;
        const yDiff = curr.y_percent - orig.y_percent;
        const rotDiff = (item.rotation_degrees || 0) - (item.original_position?.rotation_degrees || 0);

        let description = `${item.name} (${item.category})`;
        
        if (Math.abs(xDiff) > 5 || Math.abs(yDiff) > 5) {
          description += ` moved`;
          if (Math.abs(xDiff) > 5) {
            description += xDiff > 0 ? " to the right" : " to the left";
          }
          if (Math.abs(yDiff) > 5) {
            description += yDiff > 0 ? " downward" : " upward";
          }
        }
        
        if (Math.abs(rotDiff) > 10) {
          description += ` and rotated ${Math.round(rotDiff)} degrees`;
        }
        
        return description !== `${item.name} (${item.category})` ? description : null;
      })
      .filter(Boolean);

    const prompt = movementDescriptions.length > 0
      ? `Update this room interior to reflect the following furniture rearrangements: ${movementDescriptions.join(", ")}. Maintain the same room style, lighting, and aesthetic. Keep the walls, flooring, and windows unchanged. Only move the specified furniture items to their new positions naturally and realistically. Ensure the room looks cohesive and well-designed with the new arrangement.`
      : `Refresh and enhance this room interior image while keeping all furniture in their current positions. Maintain the same style, lighting, and aesthetic quality.`;

    console.log("Generating image with prompt:", prompt);

    // Call Lovable AI image editing
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: prompt
              },
              {
                type: "image_url",
                image_url: {
                  url: original_image_url
                }
              }
            ]
          }
        ],
        modalities: ["image", "text"]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 429 }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Please add credits to your Lovable workspace." }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 402 }
        );
      }

      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const generatedImageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!generatedImageUrl) {
      throw new Error("No image returned from AI");
    }

    console.log("Successfully generated updated room image");

    return new Response(
      JSON.stringify({ image: generatedImageUrl }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error in generate-updated-room:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error occurred" 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
