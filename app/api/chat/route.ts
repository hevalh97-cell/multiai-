import { NextResponse } from "next/server";
import { currentUser, getChatIntegrationContext } from "@/lib/integrations/server";

type Mode = "compare" | "team";

async function askModel(prompt: string, model: string, apiKeys: { OpenRouter?: string; OpenAI?: string }, online = false, history?: { role: "user" | "assistant"; content: string }[]) {
  const isOpenAI = model.startsWith("openai/");
  const key = isOpenAI ? (apiKeys.OpenAI || process.env.OPENAI_API_KEY || "") : (apiKeys.OpenRouter || process.env.OPENROUTER_API_KEY || "");
  if (!key) throw new Error(isOpenAI ? "Add an OpenAI API key in Models & API keys." : "Add an OpenRouter API key in Models & API keys.");
  const endpoint = isOpenAI ? "https://api.openai.com/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
  const providerModel = isOpenAI ? model.slice("openai/".length) : (online ? model + ":online" : model);
  const r = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(isOpenAI ? {} : { "HTTP-Referer": "https://multiai.app", "X-Title": "MultiAI" }) },
    body: JSON.stringify({ model: providerModel, messages: history?.length ? history : [{ role: "user", content: prompt }] })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || `AI provider request failed (${r.status})`);
  return d.choices?.[0]?.message?.content || "No response";
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as { prompt?: string; mode?: Mode; models?: string[]; apiKeys?: { OpenRouter?: string; OpenAI?: string }; webSearch?: boolean; messages?: {role?: string; content?: string}[] };
    const prompt = body.prompt?.trim();
    const models = Array.isArray(body.models) ? body.models.filter((m): m is string => typeof m === "string" && m.length > 0 && m.length < 180).slice(0, 8) : [];

    const history = Array.isArray(body.messages) ? body.messages.filter((m): m is {role:"user"|"assistant";content:string} => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.length <= 20000).slice(-40) : [];
    if (!prompt) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    const user = await currentUser();
    const appContext = user ? await getChatIntegrationContext(user.id, prompt) : "";
    const enrichedHistory = history.length
      ? history.map((message, index) => index === history.length - 1 && message.role === "user" ? { ...message, content: message.content + appContext } : message)
      : [{ role: "user" as const, content: prompt + appContext }];

    if (!models.length) return NextResponse.json({ error: "Select at least one model." }, { status: 400 });

    const results = await Promise.all(models.map(async model => {
      try { return { model, text: await askModel(prompt, model, body.apiKeys || {}, Boolean(body.webSearch), enrichedHistory) }; }
      catch (e) { return { model, text: `Unavailable: ${e instanceof Error ? e.message : "Provider error"}` }; }
    }));

    if (body.mode === "team" && results.length > 1) {
      const combined = results.map(r => `### ${r.model}\n${r.text}`).join("\n\n");
      try {
        const synthesisHistory = [...enrichedHistory, { role: "user" as const, content: `Synthesize the AI team responses to the latest request into one clear, accurate answer. Identify disagreements and uncertainty.\n\nResponses:\n${combined}` }].slice(-40);
        const synthesis = await askModel(prompt, models[0], body.apiKeys || {}, false, synthesisHistory);
        return NextResponse.json({ answer: synthesis, answers: [{ model: "AI team synthesis", text: synthesis }] });
      } catch {
        return NextResponse.json({ answer: "The models responded, but synthesis failed. See their individual responses.", answers: results });
      }
    }
    return NextResponse.json({ answers: results });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}