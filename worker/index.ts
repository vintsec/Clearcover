interface Env {
  AI: any;
  GEMINI_API_KEY?: string;
  CF_ACCOUNT_ID?: string;
  CF_GATEWAY_ID?: string;
  CF_API_TOKEN?: string;
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env, ctx: any): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/assist' && request.method === 'POST') {
      try {
        const body = await request.json() as { prompt?: string; messages?: any[] };
        const prompt = body.prompt || (body.messages && body.messages[body.messages.length - 1]?.content) || "Policy review assist";

        // Tier 1: Cloudflare AI Gateway
        if (env.CF_ACCOUNT_ID && env.CF_GATEWAY_ID && env.CF_API_TOKEN) {
          try {
            const gatewayUrl = `https://gateway.ai.cloudflare.com/v1/${env.CF_ACCOUNT_ID}/${env.CF_GATEWAY_ID}/compat/chat/completions`;
            const res = await fetch(gatewayUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${env.CF_API_TOKEN}`,
              },
              body: JSON.stringify({
                model: 'gemini-2.5-flash',
                messages: [{ role: 'user', content: prompt }]
              })
            });
            if (res.ok) {
              const data = await res.json() as any;
              const text = data.choices?.[0]?.message?.content || data.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";
              return Response.json({ success: true, text, source: 'gateway' });
            } else {
              console.warn("AI Gateway response not ok:", res.status);
            }
          } catch (e) {
            console.warn("AI Gateway tier failed:", e);
          }
        }

        // Tier 2: Direct Gemini API (using x-goog-api-key header)
        if (env.GEMINI_API_KEY) {
          try {
            const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': env.GEMINI_API_KEY
              },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
              })
            });
            if (res.ok) {
              const data = await res.json() as any;
              const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
              return Response.json({ success: true, text, source: 'primary' });
            } else {
              console.warn("Gemini API response not ok:", res.status);
            }
          } catch (e) {
            console.warn("Gemini API tier failed:", e);
          }
        }

        // Tier 3: Workers AI Binding
        if (env.AI) {
          try {
            const aiResponse = await env.AI.run('@cf/meta/llama-3-8b-instruct', { prompt });
            const text = aiResponse?.response || JSON.stringify(aiResponse);
            return Response.json({ success: true, text, source: 'workers-ai' });
          } catch (e) {
            console.warn("Workers AI tier failed:", e);
          }
        }

        // Tier 4: Deterministic Fallback
        return Response.json({
          success: true,
          text: `[CarePulse Policy Assistant Fallback]: Received query regarding "${prompt}". Coverage is active under standard terms and statutory appeal guidelines.`,
          source: 'fallback'
        });
      } catch (err: any) {
        console.error("Worker /api/assist error:", err);
        return Response.json({ success: false, error: err.message || 'Internal error' }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
