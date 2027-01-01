import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Stack = "html" | "node" | "react" | "next" | "python" | "javascript" | "typescript";

export async function POST(req: Request) {
  try {
    const body = await req.json() as { prompt?: string; apiKey?: string; model?: string; history?: {role:"user"|"assistant";content:string}[]; stack?: Stack; files?: Record<string,string> };
    const prompt = body.prompt?.trim();
    const stack = body.stack || "html";
    const model = typeof body.model === "string" && body.model.length > 0 && body.model.length < 180 ? body.model : "openai/gpt-6.2-sol";
    const apiKey = body.apiKey?.trim() || (model.startsWith("openai/") ? process.env.OPENAI_API_KEY || "" : process.env.OPENROUTER_API_KEY || "");
    const history = Array.isArray(body.history) ? body.history.filter((item): item is {role:"user"|"assistant";content:string} => (item.role === "user" || item.role === "assistant") && typeof item.content === "string" && item.content.length <= 20000).slice(-40) : [];
    const currentFiles = body.files || {};
    if (!prompt || prompt.length > 12000) return NextResponse.json({error:"Describe what you want to build (max 12,000 characters)."}, {status:400});
    if (!apiKey) return NextResponse.json({error:"API key is missing. Add the selected provider key in MultiAI settings."}, {status:400});
    const serialized = JSON.stringify(currentFiles);
    if (serialized.length > 500_000) return NextResponse.json({error:"Project is too large for AI editing in this version."},{status:413});

    const stackGuide: Record<Stack,string> = {
      html: "Create a static multi-file HTML/CSS/JavaScript website. Use index.html as the entry point.",
      node: "Create a Node.js server project. Use package.json and server.js. Bind the server to 0.0.0.0 and use process.env.PORT || 3000.",
      react: "Create a React + Vite project. Include package.json, index.html, src/main.jsx, src/App.jsx and any CSS. Vite must bind to 0.0.0.0.",
      next: "Create a Next.js App Router project. Include package.json, app/layout.js and app/page.js. Configure dev script with next dev -H 0.0.0.0.",
      python: "Create a Python project with main.py. Use only packages that are available in Pyodide or explain optional packages in README.md.",
      javascript: "Create a Node.js JavaScript project with package.json and index.js.",
      typescript: "Create a Node.js TypeScript project with package.json and index.ts."
    };
    const instructions = `You are MultiCoding, a senior full-stack engineer. Return ONLY a valid JSON object with this exact shape: {"files":{"relative/path.ext":"complete file contents"}}. Do not wrap JSON in markdown. Do not include absolute paths, ".." path segments, binary files, node_modules, .git, or secrets. Keep each file under 150 KB and the total project under 500 KB. Include all required source, config and package files. Ensure the project runs with the selected runtime. Use responsive, accessible UI where applicable.\nSelected project type: ${stack}.\nRequirements: ${stackGuide[stack] || stackGuide.html}\nUser request: ${prompt}\nCurrent project files (update these without removing working features unless asked): ${serialized}`;
    const isOpenAI = model.startsWith("openai/");
    const response = await fetch(isOpenAI ? "https://api.openai.com/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions", {
      method:"POST",
      headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json",...(isOpenAI ? {} : {"HTTP-Referer":"https://multiai.app","X-Title":"MultiAI MultiCoding"})},
      body:JSON.stringify({model:isOpenAI ? model.replace(/^openai\//,"") : model,messages:[{role:"system",content:instructions},...history,{role:"user",content:prompt}],response_format:{type:"json_object"}})
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({error:data.error?.message || "OpenRouter request failed."},{status:response.status});
    const output = data.choices?.[0]?.message?.content?.trim() || "";
    let parsed: any;
    try { parsed = JSON.parse(output); } catch { return NextResponse.json({error:"AI returned invalid project JSON. Try again."},{status:502}); }
    if (!parsed.files || typeof parsed.files !== "object" || Array.isArray(parsed.files)) return NextResponse.json({error:"AI returned an invalid project structure."},{status:502});
    const safeFiles: Record<string,string> = {};
    for (const [path,content] of Object.entries(parsed.files)) {
      if (typeof path !== "string" || path.startsWith("/") || path.split("/").some(part => !part || part === "..") || ["node_modules",".git"].some(part=>path.split("/").includes(part))) continue;
      if (typeof content !== "string" || content.length > 150_000) continue;
      safeFiles[path] = content;
    }
    if (!Object.keys(safeFiles).length || JSON.stringify(safeFiles).length > 500_000) return NextResponse.json({error:"AI returned an empty or oversized project."},{status:502});
    return NextResponse.json({files:safeFiles});
  } catch {
    return NextResponse.json({error:"Invalid request."},{status:400});
  }
}
