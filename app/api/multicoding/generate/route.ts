import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json() as { prompt?: string; apiKey?: string; currentCode?: string };
    const prompt = body.prompt?.trim();
    const apiKey = body.apiKey?.trim();
    if (!prompt || prompt.length > 12000) return NextResponse.json({error:"Beskriv vad du vill bygga (max 12 000 tecken)."}, {status:400});
    if (!apiKey) return NextResponse.json({error:"OpenAI API-nyckel saknas. Lägg till den i MultiAI-inställningarna."}, {status:400});
    if (body.currentCode && body.currentCode.length > 300_000) return NextResponse.json({error:"Projektfilen är för stor för AI-redigering i den här versionen."},{status:413});
    const instructions = `You are MultiCoding, an expert web developer. Return ONLY one complete, self-contained HTML document. Put all CSS inside a style tag and all JavaScript inside script tags. Do not use markdown fences or explanations. The document must be responsive, accessible, polished, and functional. Use no external build tools or package installs. If existing code is supplied, modify and improve it while preserving working features unless the user asks otherwise. User request: ${prompt}`;
    const response = await fetch("https://api.openai.com/v1/responses", {
      method:"POST",
      headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json"},
      body:JSON.stringify({model:"gpt-4.1",input:[{role:"system",content:[{type:"input_text",text:instructions}]},{role:"user",content:[{type:"input_text",text:body.currentCode ? "Current HTML to update:\\n"+body.currentCode : "Create the first version from scratch."}]}]})
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({error:data.error?.message || "OpenAI request failed."},{status:response.status});
    let code = (data.output || []).flatMap((item:{content?:{type?:string;text?:string}[]})=>item.content||[]).filter((part:{type?:string})=>part.type==="output_text").map((part:{text?:string})=>part.text||"").join("\n").trim();
    code = code.replace(/^\`\`\`(?:html)?\s*/i,"").replace(/\s*\`\`\`$/,"");
    if (!code.toLowerCase().includes("<html") && !code.toLowerCase().includes("<!doctype")) return NextResponse.json({error:"AI returned invalid HTML. Try again with a more specific request."},{status:502});
    return NextResponse.json({code});
  } catch {
    return NextResponse.json({error:"Invalid request."},{status:400});
  }
}
