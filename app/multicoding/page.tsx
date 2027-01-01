"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown, Code2, Download, ExternalLink, FileCode2, FolderPlus, Globe, KeyRound, LoaderCircle, Monitor, Plus, Rocket, Save, Smartphone, Sparkles, SquareTerminal, Trash2, X, Play, RotateCcw, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { FileSystemTree, WebContainer } from "@webcontainer/api";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false, loading: () => <div className="mcEditorLoading">Loading code editor…</div> });

type ProjectFiles = Record<string, string>;
type Stack = "html" | "node" | "react" | "next" | "python" | "javascript" | "typescript";
type Template = { id: Stack; name: string; detail: string; files: ProjectFiles; entry: string };

const templates: Template[] = [
  { id: "html", name: "HTML / CSS / JS", detail: "Static website", entry: "index.html", files: {
    "index.html": "<!doctype html>\n<html lang=\"sv\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>My MultiCoding app</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <main><h1>Hello MultiAI!</h1><p>Start building here.</p><button id=\"hello\">Test button</button></main>\n  <script src=\"script.js\"></script>\n</body>\n</html>",
    "style.css": "body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui; background: #101827; color: white; }\nmain { text-align: center; padding: 3rem; }\nbutton { padding: .8rem 1rem; border: 0; border-radius: 10px; cursor: pointer; }",
    "script.js": "document.querySelector('#hello')?.addEventListener('click', () => alert('It works!'));"
  }},
  { id: "node", name: "Node.js + Express", detail: "Backend server", entry: "server.js", files: {
    "package.json": JSON.stringify({name:"multicoding-node-app",version:"1.0.0",type:"module",scripts:{start:"node server.js",dev:"node server.js"},dependencies:{express:"^4.21.2"}},null,2),
    "server.js": "import express from 'express';\nconst app = express();\napp.get('/', (_req, res) => res.send('<h1>Hello from Node.js + Express!</h1>'));\napp.get('/api/health', (_req, res) => res.json({ ok: true }));\nif (process.env.NODE_ENV !== 'production') app.listen(Number(process.env.PORT) || 3000, '0.0.0.0', () => console.log('Server ready on port ' + (process.env.PORT || 3000)));\nexport default app;"
  }},
  { id: "react", name: "React + Vite", detail: "Frontend application", entry: "src/App.jsx", files: {
    "package.json": JSON.stringify({name:"multicoding-react-app",version:"1.0.0",type:"module",scripts:{dev:"vite --host 0.0.0.0",build:"vite build"},dependencies:{react:"^19.0.0","react-dom":"^19.0.0",vite:"^6.0.0"}},null,2),
    "index.html": "<div id=\"root\"></div><script type=\"module\" src=\"/src/main.jsx\"></script>",
    "src/main.jsx": "import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App.jsx';\nimport './style.css';\ncreateRoot(document.getElementById('root')).render(<App />);",
    "src/App.jsx": "export default function App() {\n  return <main><h1>Hello React!</h1><p>Your app is running in MultiCoding.</p><button onClick={() => alert('React works!')}>Test button</button></main>;\n}",
    "src/style.css": "body { margin: 0; font-family: system-ui; background: #101827; color: white; }\nmain { min-height: 100vh; display: grid; place-content: center; text-align: center; gap: 1rem; }\nbutton { padding: .8rem 1rem; border: 0; border-radius: 10px; cursor: pointer; }"
  }},
  { id: "next", name: "Next.js", detail: "Full-stack React app", entry: "app/page.js", files: {
    "package.json": JSON.stringify({name:"multicoding-next-app",version:"1.0.0",scripts:{dev:"next dev -H 0.0.0.0",build:"next build"},dependencies:{next:"^15.1.0",react:"^19.0.0","react-dom":"^19.0.0"}},null,2),
    "app/layout.js": "export const metadata = { title: 'MultiCoding Next app' };\nexport default function RootLayout({ children }) { return <html lang=\"en\"><body>{children}</body></html>; }",
    "app/page.js": "export default function Home() { return <main style={{padding:40,fontFamily:'system-ui'}}><h1>Hello Next.js!</h1><p>Your Next.js app is running.</p></main>; }"
  }},
  { id: "python", name: "Python", detail: "Python scripts (browser runtime)", entry: "main.py", files: {
    "main.py": "print('Hello from Python in MultiCoding!')\nfor number in range(1, 6):\n    print(f'Number: {number}')"
  }},
  { id: "javascript", name: "JavaScript", detail: "Node.js script", entry: "index.js", files: {
    "package.json": JSON.stringify({name:"multicoding-js",version:"1.0.0",type:"module",scripts:{start:"node index.js"}},null,2),
    "index.js": "console.log('Hello from JavaScript!');\nconst total = [1, 2, 3].reduce((sum, n) => sum + n, 0);\nconsole.log('Total:', total);"
  }},
  { id: "typescript", name: "TypeScript", detail: "TypeScript + Node.js", entry: "index.ts", files: {
    "package.json": JSON.stringify({name:"multicoding-ts",version:"1.0.0",type:"module",scripts:{start:"node --experimental-strip-types index.ts"}},null,2),
    "index.ts": "type User = { name: string };\nconst user: User = { name: 'MultiAI' };\nconsole.log('Hello', user.name);"
  }}
];

const languages = ["JavaScript","TypeScript","HTML","CSS","JSON","Python","Node.js","React JSX","PHP","Java","C","C++","C#","Go","Rust","Ruby","SQL","Bash","Markdown","YAML","Vue","Svelte"];
function languageFor(path: string) {
  const ext = path.split(".").pop()?.toLowerCase();
  const map: Record<string,string> = {js:"javascript",jsx:"javascript",ts:"typescript",tsx:"typescript",html:"html",css:"css",json:"json",py:"python",php:"php",java:"java",c:"c",h:"c",cpp:"cpp",cc:"cpp",cs:"csharp",go:"go",rs:"rust",rb:"ruby",sql:"sql",sh:"shell",md:"markdown",yml:"yaml",yaml:"yaml",vue:"html",svelte:"html"};
  return map[ext || ""] || "plaintext";
}
function buildHtmlPreview(files: ProjectFiles, source: string) {
  let html = source || "";
  const css = files["style.css"] || files["styles.css"] || "";
  const js = files["script.js"] || files["main.js"] || "";
  if (css) html = html.replace(/<link[^>]+href=["'](?:\.\/)?(?:style|styles)\.css["'][^>]*>/i, () => "<style>\n" + css + "\n</style>");
  if (js) html = html.replace(/<script[^>]+src=["'](?:\.\/)?(?:script|main)\.js["'][^>]*><\/script>/i, () => "<script>\n" + js + "\n</script>");
  return html;
}

let webContainerPromise: Promise<WebContainer> | null = null;

function buildTree(files: ProjectFiles): FileSystemTree {
  const root: Record<string, any> = {};
  for (const [path, contents] of Object.entries(files)) {
    const parts = path.split("/").filter(Boolean);
    let cursor = root;
    parts.forEach((part, index) => {
      if (index === parts.length - 1) cursor[part] = { file: { contents } };
      else { cursor[part] ||= { directory: {} }; cursor = cursor[part].directory; }
    });
  }
  return root as FileSystemTree;
}
function downloadFiles(files: ProjectFiles, name: string) {
  const payload = JSON.stringify({ name, files }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], {type:"application/json"}));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = (name || "multicoding-project") + ".json"; anchor.click(); URL.revokeObjectURL(url);
}

export default function MultiCodingPage() {
  const [files, setFiles] = useState<ProjectFiles>(templates[0].files);
  const [activeFile, setActiveFile] = useState("index.html");
  const [prompt, setPrompt] = useState("");
  const [stack, setStack] = useState<Stack>("html");
  const [tab, setTab] = useState<"preview"|"terminal">("preview");
  const [busy, setBusy] = useState(false);
  const [runtimeBusy, setRuntimeBusy] = useState(false);
  const [message, setMessage] = useState("Välj ett projekt och tryck på Kör.");
  const [logs, setLogs] = useState<string[]>(["MultiCoding terminal ready."]);
  const [previewUrl, setPreviewUrl] = useState("");
  const [htmlPreview, setHtmlPreview] = useState("");
  const [device, setDevice] = useState<"desktop"|"mobile">("desktop");
  const [projectName, setProjectName] = useState("my-first-project");
  const [apiKey, setApiKey] = useState("");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [activeModel, setActiveModel] = useState("");
  const [aiConversation, setAiConversation] = useState<{role:"user"|"assistant";content:string}[]>([]);
  const [saved, setSaved] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [vercelToken, setVercelToken] = useState("");
  const [teamId, setTeamId] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [sidebar, setSidebar] = useState(true);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [search, setSearch] = useState("");
  const [activeProject, setActiveProject] = useState("My project");
  const [runtimeStatus, setRuntimeStatus] = useState("Not started");
  const newFileModalRef = useRef<HTMLElement | null>(null);
  const publishModalRef = useRef<HTMLElement | null>(null);
  const webRef = useRef<WebContainer | null>(null);
  const runProcessRef = useRef<{kill:()=>void}|null>(null);
  const stopCurrentProcess = () => { const current = runProcessRef.current as {kill:()=>void}|null; if (current) current.kill(); runProcessRef.current = null; };
  const filesRef = useRef(files);
  filesRef.current = files;

  useEffect(() => { if (window.matchMedia("(max-width: 700px)").matches) setSidebar(false); }, []);
  useEffect(() => {
    if (!newFileOpen && !publishOpen) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (newFileOpen && !newFileModalRef.current?.contains(target)) setNewFileOpen(false);
      if (publishOpen && !publishModalRef.current?.contains(target)) setPublishOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setNewFileOpen(false); setPublishOpen(false); } };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [newFileOpen, publishOpen]);

  useEffect(() => {
    try {
      const keys = JSON.parse(localStorage.getItem("multiai-provider-keys") || "{}");
      const modelList = JSON.parse(localStorage.getItem("multiai-selected-models") || "[]");
      const savedActive = localStorage.getItem("multiai-active-model") || "openai/gpt-6.2-sol";
      const valid = Array.isArray(modelList) ? modelList.filter((item): item is string => typeof item === "string") : [];
      if (!valid.includes("openai/gpt-6.2-sol")) valid.unshift("openai/gpt-6.2-sol");
      setAvailableModels(valid);
      const chosen = valid.includes(savedActive) ? savedActive : "openai/gpt-6.2-sol";
      setActiveModel(chosen);
      setApiKey(chosen.startsWith("openai/") ? (keys.OpenAI || "") : (keys.OpenRouter || ""));
      const project = localStorage.getItem("multicoding-project-v2");
      if (project) {
        const parsed = JSON.parse(project);
        if (parsed.files) setFiles(parsed.files);
        if (parsed.stack) setStack(parsed.stack);
        if (parsed.name) setProjectName(parsed.name);
        if (parsed.activeFile) setActiveFile(parsed.activeFile);
        if (parsed.projectName) setActiveProject(parsed.projectName);
      }
    } catch { /* ignore invalid local data */ }
  }, []);

  useEffect(() => { try { const savedConversation = localStorage.getItem("multicoding-ai-conversation-v1:" + activeProject); const parsedHistory = savedConversation ? JSON.parse(savedConversation) : []; setAiConversation(Array.isArray(parsedHistory) ? parsedHistory.filter((item): item is {role:"user"|"assistant";content:string} => (item.role === "user" || item.role === "assistant") && typeof item.content === "string").slice(-40) : []); } catch { setAiConversation([]); } }, [activeProject]);

  useEffect(() => {
    const current = files[activeFile];
    if (stack === "html" && files["index.html"]) setHtmlPreview(buildHtmlPreview(files, files["index.html"]));
    else if (current && activeFile.endsWith(".html")) setHtmlPreview(buildHtmlPreview(files, current));
  }, [files, activeFile, stack]);

  const fileNames = useMemo(() => Object.keys(files).filter(name => name.toLowerCase().includes(search.toLowerCase())).sort(), [files, search]);
  const activeCode = files[activeFile] ?? "";
  const updateFile = (value: string | undefined) => setFiles(old => ({...old, [activeFile]: value ?? ""}));
  const appendLog = (line: string) => setLogs(old => [...old.slice(-180), line]);

  const save = () => {
    localStorage.setItem("multicoding-project-v2", JSON.stringify({files,stack,name:projectName,activeFile,projectName:activeProject}));
    setSaved(true); window.setTimeout(() => setSaved(false), 1800);
  };

  const selectTemplate = (id: Stack) => {
    const chosen = templates.find(t => t.id === id)!;
    if (!window.confirm("Byta projektmall? Det ersätter filerna i den aktuella arbetsytan. Spara först om du vill behålla dem.")) return;
    stopCurrentProcess(); setStack(id); setFiles(chosen.files); setActiveFile(chosen.entry); setPreviewUrl(""); setHtmlPreview(buildHtmlPreview(chosen.files, chosen.files["index.html"] || "")); setLogs(["Project template loaded."]); setRuntimeStatus("Not started"); setMessage(chosen.name + " project created.");
  };

  const bootRuntime = async () => {
    if (webRef.current) return webRef.current;
    setRuntimeStatus("Starting browser Node.js runtime…");
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) throw new Error("Node.js/React/Next-körning i webbläsaren stöds inte på iPhone/iPad ännu. Redigera koden här och kör den på datorn; HTML-preview fungerar på mobilen.");
    if (!(window as any).crossOriginIsolated || !(window as any).SharedArrayBuffer) {
      throw new Error("Node.js körning kräver en kompatibel desktopwebbläsare med cross-origin isolation. HTML-preview fungerar även på iPhone.");
    }
    const { WebContainer } = await import("@webcontainer/api");
    webContainerPromise ||= WebContainer.boot({ forwardPreviewErrors: true }).catch(error => { webContainerPromise = null; throw error; });
    const instance = await webContainerPromise;
    instance.on("server-ready", (_port, url) => { setPreviewUrl(url); setTab("preview"); setRuntimeStatus("Running"); setMessage("Development server is ready."); });
    instance.on("error", error => { setRuntimeStatus("Error"); appendLog("Runtime error: " + error.message); });
    webRef.current = instance;
    return instance;
  };

  const runNodeProject = async () => {
    setRuntimeBusy(true); setTab("terminal"); setLogs(["Starting Node.js runtime…"]); setPreviewUrl("");
    try {
      const instance = await bootRuntime();
      stopCurrentProcess();
      await instance.mount(buildTree(filesRef.current));
      const pkg = filesRef.current["package.json"];
      if (pkg) {
        appendLog("$ npm install");
        const install = await instance.spawn("npm", ["install"]);
        install.output.pipeTo(new WritableStream({ write(data) { appendLog(data); } }));
        const code = await install.exit;
        if (code !== 0) throw new Error("npm install failed. Check terminal output.");
      }
      const packageData = pkg ? JSON.parse(pkg) : {};
      const command = packageData.scripts?.dev ? ["npm", "run", "dev"] : packageData.scripts?.start ? ["npm", "start"] : ["node", filesRef.current["server.js"] ? "server.js" : activeFile];
      appendLog("$ " + command.join(" "));
      const process = await instance.spawn(command[0], command.slice(1));
      stopCurrentProcess(); runProcessRef.current = process;
      process.output.pipeTo(new WritableStream({ write(data) { appendLog(data); } }));
      setMessage("Node.js process started. Waiting for preview if this is a web server.");
      setRuntimeStatus("Starting…");
      setTab("preview");
    } catch (e) {
      appendLog("Error: " + (e instanceof Error ? e.message : "Could not start runtime"));
      setMessage(e instanceof Error ? e.message : "Runtime error");
      setRuntimeStatus("Error");
    } finally { setRuntimeBusy(false); }
  };

  const runPython = async () => {
    setRuntimeBusy(true); setTab("terminal"); setLogs(["Loading Python runtime…"]);
    try {
      const pyodideModule = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js";
      if (!(window as any).loadPyodide) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script"); script.src = pyodideModule; script.crossOrigin = "anonymous"; script.onload = () => resolve(); script.onerror = () => reject(new Error("Could not load Python runtime from CDN.")); document.head.appendChild(script);
        });
      }
      const pyodide = await (window as any).loadPyodide();
      pyodide.setStdout({ batched: (line: string) => appendLog(line) });
      await pyodide.runPythonAsync(filesRef.current[activeFile] || "");
      setRuntimeStatus("Finished"); setMessage("Python script finished.");
    } catch (e) { appendLog("Python error: " + (e instanceof Error ? e.message : "Runtime error")); setRuntimeStatus("Error"); }
    finally { setRuntimeBusy(false); }
  };

  const run = async () => {
    if (stack === "html" || activeFile.endsWith(".html")) {
      setHtmlPreview(buildHtmlPreview(files, files["index.html"] || files[activeFile] || ""));
      setTab("preview"); setRuntimeStatus("Preview ready"); setMessage("HTML preview updated."); return;
    }
    if (stack === "python" || activeFile.endsWith(".py")) { await runPython(); return; }
    if (["node","react","next","javascript","typescript"].includes(stack)) { await runNodeProject(); return; }
    setMessage("This language is supported in the editor. Add a matching runtime to execute it.");
    setTab("terminal"); appendLog("No execution runtime is configured for this language yet.");
  };

  const generate = async () => {
    if (!prompt.trim() || busy) return;
    if (!apiKey.trim()) { setMessage("Add your OpenRouter API key in MultiAI settings first."); return; }
    setBusy(true); setMessage("");
    try {
      const nextHistory = [...aiConversation, {role:"user" as const,content:prompt}].slice(-40);
      const response = await fetch("/api/multicoding/generate", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,apiKey,model:activeModel,history:aiConversation,stack,files})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not generate project.");
      if (!data.files || typeof data.files !== "object") throw new Error("AI returned an invalid project file set.");
      setFiles(data.files); setActiveFile(Object.keys(data.files)[0] || "index.html");
      const updatedConversation = [...nextHistory, {role:"assistant" as const,content:"Updated project files: " + Object.keys(data.files).join(", ")}].slice(-40);
      setAiConversation(updatedConversation); localStorage.setItem("multicoding-ai-conversation-v1:" + activeProject, JSON.stringify(updatedConversation));
      setMessage("AI updated your project files using " + (activeModel || "the selected model") + ". Project context is saved for the next instruction.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Generation failed."); }
    finally { setBusy(false); }
  };

  const createFile = () => {
    const path = newFileName.trim().replace(/^\/+/, "");
    if (!path || path.split("/").some(part => !part || part === "..") || files[path] !== undefined) { setMessage("Use a new valid file path."); return; }
    setFiles(old => ({...old,[path]:""})); setActiveFile(path); setNewFileName(""); setNewFileOpen(false);
  };
  const removeFile = (path: string) => {
    if (!window.confirm("Ta bort " + path + "?")) return;
    if (Object.keys(files).length <= 1) { setMessage("A project must contain at least one file."); return; }
    const next = {...files}; delete next[path]; setFiles(next); if (activeFile === path) setActiveFile(Object.keys(next)[0]);
  };
  const publish = async () => {
    if (!vercelToken.trim()) { setMessage("Add a Vercel token to publish."); return; }
    if (Object.keys(files).some(path => path.includes("..") || path.startsWith("/"))) { setMessage("Invalid file path."); return; }
    setRuntimeBusy(true); setLiveUrl("");
    try {
      const response = await fetch("/api/multicoding/publish", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:projectName,files,stack,token:vercelToken,teamId:teamId.trim() || undefined})});
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Publish failed.");
      setLiveUrl(data.url); setMessage("Deployment created: " + data.readyState);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Publish failed."); }
    finally { setRuntimeBusy(false); }
  };

  const currentTemplate = templates.find(t => t.id === stack);
  return <main className="mcShell">
    {sidebar && <aside className="mcSidebar">
      <div className="mcSidebarHead"><Link href="/" className="mcBrand"><span className="mcBrandIcon"><Sparkles size={16}/></span> MultiAI</Link><button className="mcIconAction mcSidebarClose" onClick={()=>setSidebar(false)} aria-label="Close sidebar"><PanelLeftClose size={17}/></button></div>
      <div className="mcNavLabel">WORKSPACE</div>
      <Link href="/" className="mcNav"><ArrowLeft size={16}/> Back to chat</Link>
      <div className="mcNav active"><Code2 size={16}/> MultiCoding</div>
      <div className="mcNavLabel mcFilesLabel">PROJECT FILES</div>
      <div className="mcProjectTitle"><strong>{activeProject}</strong><button title="New file" onClick={()=>setNewFileOpen(true)}><Plus size={14}/></button></div>
      <input className="mcFileSearch" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search files…"/>
      <div className="mcFileTree">{fileNames.map(file=><div key={file} className={activeFile===file?"mcTreeFile active":"mcTreeFile"}><button onClick={()=>setActiveFile(file)}><FileCode2 size={14}/>{file}</button><button className="mcDeleteFile" title={"Delete "+file} onClick={()=>removeFile(file)}><Trash2 size={13}/></button></div>)}</div>
      <div className="mcSidebarBottom"><div className="mcUserIcon">H</div><div><strong>My workspace</strong><small>Local project</small></div></div>
    </aside>}
    {sidebar && <button className="mcMobileScrim" aria-label="Close sidebar" onClick={()=>setSidebar(false)}/>}
    <section className="mcMain">
      <header className="mcTopbar">
        <div className="mcTopTitle"><button className="mcIconAction" onClick={()=>setSidebar(v=>!v)} aria-label={sidebar?"Close sidebar":"Open sidebar"}>{sidebar?<PanelLeftClose size={17}/>:<PanelLeftOpen size={17}/>}</button><div><div className="mcEyebrow">MULTIAI WORKSPACE</div><h1><Code2 size={22}/> MultiCoding</h1></div></div>
        <div className="mcTopActions">
          <select className="mcStackSelect" value={activeModel} onChange={e=>{const chosen=e.target.value;setActiveModel(chosen);localStorage.setItem("multiai-active-model",chosen);try{const keys=JSON.parse(localStorage.getItem("multiai-provider-keys")||"{}");setApiKey(chosen.startsWith("openai/")?(keys.OpenAI||""):(keys.OpenRouter||""));}catch{setApiKey("");}}} aria-label="AI model">{availableModels.length ? availableModels.map(model=><option key={model} value={model}>{model}</option>) : <option value="">Add model in MultiAI first</option>}</select>
          <select className="mcStackSelect" value={stack} onChange={e=>selectTemplate(e.target.value as Stack)} aria-label="Project type">{templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <button className="mcSecondary" onClick={save}><Save size={15}/>{saved?"Saved":"Save"}</button>
          <button className="mcSecondary" onClick={()=>downloadFiles(files,projectName)} title="Download project as JSON"><Download size={15}/> Export JSON</button>
          <button className="mcRun" onClick={run} disabled={runtimeBusy}>{runtimeBusy?<LoaderCircle className="mcSpin" size={15}/>:<Play size={15}/>} Run</button>
          <button className="mcPublish" onClick={()=>setPublishOpen(true)}><Rocket size={15}/> Publish</button>
        </div>
      </header>
      <div className="mcPromptBar"><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder={activeModel ? `Ask ${activeModel} to change your project…` : "Add an AI model in MultiAI chat settings first…"} rows={1}/><button className="mcGenerate" onClick={generate} disabled={busy || !prompt.trim() || !activeModel}>{busy?<LoaderCircle className="mcSpin" size={15}/>:<Sparkles size={15}/>} {busy?"Building…":"Ask AI to code"}</button></div>
      <div className="mcWorkspace">
        <section className="mcBuilder">
          <div className="mcPanelTitle"><FileCode2 size={16}/> PROJECT EXPLORER</div>
          <div className="mcProjectSummary"><strong>{currentTemplate?.name || "Custom project"}</strong><small>{Object.keys(files).length} files · {runtimeStatus}</small></div>
          <div className="mcQuickActions"><button onClick={()=>setNewFileOpen(true)}><FolderPlus size={15}/> New file</button><button onClick={save}><Save size={15}/> Save</button><button onClick={()=>downloadFiles(files,projectName)}><Download size={15}/> Export JSON</button><button onClick={()=>{setLogs(["Runtime reset requested."]);setRuntimeStatus("Not started");}}><RotateCcw size={15}/> Reset log</button></div>
          <div className="mcFeatureList"><div><Check size={14}/> Multi-file projects</div><div><Check size={14}/> VS Code-style editor</div><div><Check size={14}/> Node.js / npm runtime</div><div><Check size={14}/> Python runtime</div><div><Check size={14}/> HTML live preview</div></div>
          {message && <div className="mcMessage">{message}</div>}
          {liveUrl && <a className="mcLiveLink" href={liveUrl} target="_blank" rel="noreferrer"><Globe size={15}/> Open live project <ExternalLink size={13}/></a>}
        </section>
        <section className="mcPreviewPanel">
          <div className="mcPreviewHeader">
            <div className="mcTabs"><button className={tab==="preview"?"selected":""} onClick={()=>setTab("preview")}>Preview</button><button className={tab==="terminal"?"selected":""} onClick={()=>setTab("terminal")}><SquareTerminal size={14}/> Terminal</button></div>
            <div className="mcDeviceSwitch"><button className={device==="desktop"?"selected":""} onClick={()=>setDevice("desktop")} aria-label="Desktop preview"><Monitor size={15}/></button><button className={device==="mobile"?"selected":""} onClick={()=>setDevice("mobile")} aria-label="Mobile preview"><Smartphone size={15}/></button></div>
          </div>
          {tab==="preview" ? <div className="mcCanvas"><div className="mcBrowserBar"><div className="mcTraffic"><i/><i/><i/></div><div className="mcAddress">{previewUrl || "localhost / preview"}</div><span className="mcPreviewBadge">{runtimeStatus.toUpperCase()}</span></div><div className="mcFrameWrap">{previewUrl ? <iframe title="Node project preview" src={previewUrl} style={{width:device==="mobile"?"390px":"100%",maxWidth:"100%",height:"100%",border:0,background:"#fff",display:"block",margin:"0 auto"}}/> : htmlPreview ? <iframe title="HTML project preview" sandbox="allow-scripts allow-forms allow-modals" srcDoc={htmlPreview} style={{width:device==="mobile"?"390px":"100%",maxWidth:"100%",height:"100%",border:0,background:"#fff",display:"block",margin:"0 auto"}}/> : <div className="mcEmptyPreview">Press Run to start your project.</div>}</div></div> : <div className="mcTerminal"><div className="mcTerminalBar"><span>Terminal output</span><button onClick={()=>setLogs([])}><Trash2 size={13}/> Clear</button></div><pre>{logs.join("") || "Terminal is empty."}</pre></div>}
        </section>
        <section className="mcEditorPanel">
          <div className="mcEditorTop"><span>{activeFile}</span><span>{activeCode.length.toLocaleString()} chars</span></div>
          <Editor height="100%" theme="vs-dark" language={languageFor(activeFile)} path={activeFile} value={activeCode} onChange={updateFile} options={{minimap:{enabled:false},fontSize:13,automaticLayout:true,scrollBeyondLastLine:false,wordWrap:"on",tabSize:2,renderLineHighlight:"all"}}/>
        </section>
      </div>
    </section>
    {newFileOpen && <div className="mcModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setNewFileOpen(false)}}><section className="mcModal" ref={newFileModalRef}><div className="mcModalHead"><div><h2>Create file</h2><p>Use paths such as src/app.js or styles.css.</p></div><button onClick={()=>setNewFileOpen(false)}><X size={18}/></button></div><input className="mcNewFileInput" value={newFileName} onChange={e=>setNewFileName(e.target.value)} placeholder="src/new-file.js"/><button className="mcPublish mcPublishFull" onClick={createFile}>Create file</button></section></div>}
    {publishOpen && <div className="mcModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPublishOpen(false)}}><section className="mcModal" ref={publishModalRef}><div className="mcModalHead"><div><h2>Publish project</h2><p>Publishes your current project to Vercel. Build settings are selected from the project type.</p></div><button onClick={()=>setPublishOpen(false)}><X size={18}/></button></div><label className="mcField">Website name<input value={projectName} onChange={e=>setProjectName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,"-"))}/></label><label className="mcField">Vercel access token<input type="password" value={vercelToken} onChange={e=>setVercelToken(e.target.value)} placeholder="Vercel token"/></label><label className="mcField">Team ID (optional)<input value={teamId} onChange={e=>setTeamId(e.target.value)}/></label><button className="mcPublish mcPublishFull" disabled={runtimeBusy || !vercelToken.trim()} onClick={publish}>{runtimeBusy?<LoaderCircle className="mcSpin" size={15}/>:<Rocket size={15}/>} Deploy</button>{liveUrl && <a className="mcLiveLink" href={liveUrl} target="_blank" rel="noreferrer">{liveUrl}</a>}</section></div>}
  </main>;
}
