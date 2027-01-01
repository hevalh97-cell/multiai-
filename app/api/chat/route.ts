import { NextResponse } from "next/server";

type Mode = "compare" | "team";

export async function GET() {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/models?limit=500&sort=most-popular", { next: { revalidate: 3600 } });
    if (!response.ok) throw new Error("Model catalog unavailable");
    const payload = await response.json();
    const raw = Array.isArray(payload.data) ? payload.data : [];
    const models = raw
      .filter((m: any) => m?.id && m?.name && (!m?.architecture?.output_modalities || m.architecture.output_modalities.includes("text")))
      .filter((m: any) => m?.id?.includes("/"))
      .slice(0, 40)
      .map((m: any) => ({ id: m.id, name: m.name }));
    return NextResponse.json({ models });
  } catch {
    return NextResponse.json({ models: [], error: "Could not load live model catalog." }, { status: 502 });
  }
}

async function askOpenRouter(prompt: string, model: string, key: string, online = false, history?: { role: "user" | "assistant"; content: string }[]) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": "https://multiai.app", "X-Title": "MultiAI" },
    body: JSON.stringify({ model: online ? model + ":online" : model, messages: history?.length ? history : [{ role: "user", content: prompt }] })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || `OpenRouter request failed (${r.status})`);
  return d.choices?.[0]?.message?.content || "No response";
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as { prompt?: string; mode?: Mode; models?: string[]; apiKeys?: { OpenRouter?: string }; webSearch?: boolean; messages?: {role?: string; content?: string}[] };
    const prompt = body.prompt?.trim();
    const models = Array.isArray(body.models) ? body.models.filter((m): m is string => typeof m === "string" && m.length > 0 && m.length < 180).slice(0, 8) : [];
    const key = body.apiKeys?.OpenRouter || process.env.OPENROUTER_API_KEY || "";\n    const history = Array.isArray(body.messages) ? body.messages.filter((m): m is {role:"user"|"assistant";content:string} => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.length <= 20000).slice(-24) : [];
    if (!prompt) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    if (!key) return NextResponse.json({ error: "Add your OpenRouter API key in Models & API keys." }, { status: 400 });
    if (!models.length) return NextResponse.json({ error: "Select at least one model." }, { status: 400 });

    const results = await Promise.all(models.map(async model => {
      try { return { model, text: await askOpenRouter(prompt, model, key, Boolean(body.webSearch), history) }; }
      catch (e) { return { model, text: `Unavailable: ${e instanceof Error ? e.message : "Provider error"}` }; }
    }));

    if (body.mode === "team" && results.length > 1) {
      const combined = results.map(r => `### ${r.model}\n${r.text}`).join("\n\n");
      try {
        const synthesis = await askOpenRouter(`You coordinate an AI team. Synthesize these responses into one clear, accurate answer. Identify disagreements and uncertainty.\n\nUser request: ${prompt}\n\nResponses:\n${combined}`, "openai/gpt-4.1", key);
        return NextResponse.json({ answer: synthesis, answers: [{ model: "openai/gpt-4.1 · Team synthesis", text: synthesis }] });
      } catch {
        return NextResponse.json({ answer: "The models responded, but synthesis failed. See their individual responses.", answers: results });
      }
    }
    return NextResponse.json({ answers: results });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}