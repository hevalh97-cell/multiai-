import { NextResponse } from "next/server";

type Model = "OpenAI" | "Gemini" | "Claude";
type Mode = "compare" | "team";

async function askOpenAI(prompt: string, suppliedKey?: string) {
  const key = suppliedKey || process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is missing");
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-4.1", input: prompt })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || "OpenAI request failed");
  return d.output?.flatMap((x: { content?: { text?: string }[] }) => x.content || []).map((x: { text?: string }) => x.text || "").join("\n") || "No response";
}

async function askGemini(prompt: string, suppliedKey?: string) {
  const key = suppliedKey || process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || "Gemini request failed");
  return d.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("\n") || "No response";
}

async function askClaude(prompt: string, suppliedKey?: string) {
  const key = suppliedKey || process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY is missing");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
    body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1200, messages: [{ role: "user", content: prompt }] })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || "Claude request failed");
  return d.content?.map((p: { text?: string }) => p.text || "").join("\n") || "No response";
}

const providers: Record<Model, (prompt: string, key?: string) => Promise<string>> = { OpenAI: askOpenAI, Gemini: askGemini, Claude: askClaude };

export async function POST(req: Request) {
  try {
    const body = await req.json() as { prompt?: string; mode?: Mode; models?: Model[]; apiKeys?: Partial<Record<Model, string>> };
    const prompt = body.prompt?.trim();
    const models = (body.models || []).filter((m): m is Model => m in providers);
    const apiKeys = body.apiKeys || {};
    if (!prompt) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    if (!models.length) return NextResponse.json({ error: "Select at least one model." }, { status: 400 });

    const results = await Promise.all(models.map(async model => {
      try { return { model, text: await providers[model](prompt, apiKeys[model]) }; }
      catch (e) { return { model, text: `Unavailable: ${e instanceof Error ? e.message : "Provider error"}` }; }
    }));

    if (body.mode === "team" && results.length > 1) {
      const combined = results.map(r => `### ${r.model}\n${r.text}`).join("\n\n");
      try {
        const synthesis = await askOpenAI(`You are the coordinator of an AI team. Synthesize the following model responses into one clear, accurate answer. Identify disagreements and uncertainty.\n\nUser request: ${prompt}\n\nResponses:\n${combined}`, apiKeys.OpenAI);
        return NextResponse.json({ answer: synthesis, answers: [{ model: "OpenAI", text: synthesis }] });
      } catch {
        return NextResponse.json({ answer: "The models responded, but OpenAI synthesis is unavailable. See their individual responses.", answers: results });
      }
    }
    return NextResponse.json({ answers: results });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}