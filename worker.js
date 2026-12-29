const SARVAM_URL = "https://api.sarvam.ai/text-to-speech";
const LANGUAGES = new Set(["hi-IN","en-IN","bn-IN","gu-IN","kn-IN","ml-IN","mr-IN","od-IN","pa-IN","ta-IN","te-IN"]);
const MODELS = new Set(["bulbul:v4-flash","bulbul:v3"]);
const CODECS = new Set(["wav","mp3","flac","aac"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (url.pathname !== "/api/tts") return Response.json({error:"Not found."},{status:404});
    const headers = {
      "Content-Type":"application/json",
      "Cache-Control":"no-store",
      "Access-Control-Allow-Origin":url.origin,
      "Access-Control-Allow-Headers":"Content-Type",
      "Access-Control-Allow-Methods":"POST, OPTIONS",
      "Vary":"Origin"
    };
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return Response.json({error:"Method not allowed."},{status:405,headers});
    if (!env.SARVAM_API_KEY) return Response.json({error:"Server is missing SARVAM_API_KEY. Add it as a Worker secret."},{status:500,headers});
    try {
      const body = await request.json();
      const text = typeof body.text === "string" ? body.text.trim() : "";
      const language_code = body.language_code;
      const model = body.model;
      const speaker = typeof body.speaker === "string" ? body.speaker.trim() : "";
      const pace = Number(body.pace ?? 1);
      const pitch = Number(body.pitch ?? 0);
      const output_audio_codec = body.output_audio_codec ?? "wav";
      if (!text || text.length > 2500) return Response.json({error:"Text must contain 1–2,500 characters."},{status:400,headers});
      if (!LANGUAGES.has(language_code)) return Response.json({error:"Unsupported language."},{status:400,headers});
      if (!MODELS.has(model)) return Response.json({error:"Unsupported voice model."},{status:400,headers});
      if (!speaker || speaker.length > 80) return Response.json({error:"A valid speaker ID is required."},{status:400,headers});
      if (!Number.isFinite(pace) || pace < 0.5 || pace > 2) return Response.json({error:"Speed must be between 0.5 and 2.0."},{status:400,headers});
      if (!Number.isFinite(pitch) || pitch < -0.5 || pitch > 0.5) return Response.json({error:"Pitch must be between -0.5 and 0.5."},{status:400,headers});
      if (!CODECS.has(output_audio_codec)) return Response.json({error:"Unsupported audio format."},{status:400,headers});
      const upstream = await fetch(SARVAM_URL,{
        method:"POST",
        headers:{"api-subscription-key":env.SARVAM_API_KEY,"Content-Type":"application/json"},
        body:JSON.stringify({text,language_code,model,speaker,pace,pitch,output_audio_codec})
      });
      const data = await upstream.json().catch(()=>({}));
      if (!upstream.ok) {
        const message = data.error?.message || data.message || data.error || `Sarvam API error (${upstream.status}).`;
        return Response.json({error:typeof message === "string" ? message : "Sarvam rejected the request. Check model and speaker ID."},{status:upstream.status,headers});
      }
      return Response.json(data,{status:200,headers});
    } catch {
      return Response.json({error:"Invalid request or server error."},{status:400,headers});
    }
  }
};