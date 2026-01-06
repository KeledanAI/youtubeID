import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RequestBody {
  handles: string[];
}

interface ChannelResult {
  handle: string;
  channelId: string | null;
  error?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const youtubeApiKey = Deno.env.get("YOUTUBE_API_KEY");
    
    if (!youtubeApiKey) {
      return new Response(
        JSON.stringify({ error: "YouTube API key not configured" }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const { handles }: RequestBody = await req.json();

    if (!handles || !Array.isArray(handles) || handles.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid request: handles array required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const results: ChannelResult[] = await Promise.all(
      handles.map(async (handle) => {
        try {
          const cleanHandle = handle.replace(/^@/, '');
          
          const url = `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${encodeURIComponent(cleanHandle)}&key=${youtubeApiKey}`;
          
          const response = await fetch(url);
          const data = await response.json();

          if (!response.ok) {
            return {
              handle,
              channelId: null,
              error: data.error?.message || "API error",
            };
          }

          if (data.items && data.items.length > 0) {
            return {
              handle,
              channelId: data.items[0].id,
            };
          }

          return {
            handle,
            channelId: null,
            error: "Channel not found",
          };
        } catch (error) {
          return {
            handle,
            channelId: null,
            error: error instanceof Error ? error.message : "Unknown error",
          };
        }
      })
    );

    return new Response(
      JSON.stringify({ results }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Internal server error",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});