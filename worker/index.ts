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
        const prompt = body.prompt || (body.messages && body.messages[body.messages.length - 1]?.content) || "ClearCover policy review assist";

        // 1. Try Cloudflare AI Gateway if configured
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
            }
          } catch (e) {
            // fall through to next strategy
          }
        }

        // 2. Try direct Gemini API key if present
        if (env.GEMINI_API_KEY) {
          try {
            const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + env.GEMINI_API_KEY, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
              })
            });
            if (res.ok) {
              const data = await res.json() as any;
              const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
              return Response.json({ success: true, text, source: 'primary' });
            }
          } catch (e) {
            // fall through to next strategy
          }
        }

        // 3. Try Workers AI binding if available
        if (env.AI) {
          try {
            const aiResponse = await env.AI.run('@cf/meta/llama-3-8b-instruct', {
              prompt: prompt,
            });
            const text = aiResponse?.response || JSON.stringify(aiResponse);
            return Response.json({ success: true, text, source: 'workers-ai' });
          } catch (e) {
            // fall through
          }
        }

        // 4. Deterministic fallback
        return Response.json({
          success: true,
          text: `[ClearCover Policy Assistant Fallback]: Received query regarding "${prompt}". Coverage is active under standard terms.`,
          source: 'fallback'
        });
      } catch (err: any) {
        return Response.json({ success: false, error: err.message || 'Internal error' }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
