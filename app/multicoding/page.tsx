"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUp, Check, Code2, ExternalLink, Eye, FileCode2, Globe, KeyRound, LoaderCircle, Monitor, Rocket, Save, Smartphone, Sparkles, Terminal, X } from "lucide-react";

const starter = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>My first website</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Inter, system-ui, sans-serif; color: #f7f8fc; background: radial-gradient(circle at 20% 20%, #26345d, #0b0d16 60%); }
    main { width: min(680px, calc(100% - 32px)); padding: 56px 36px; border: 1px solid #ffffff25; border-radius: 28px; background: #ffffff0d; text-align: center; box-shadow: 0 30px 100px #0006; }
    span { color: #9eb4ff; font-size: 13px; letter-spacing: .15em; text-transform: uppercase; }
    h1 { font-size: clamp(36px, 8vw, 64px); letter-spacing: -.06em; margin: 18px 0; }
    p { color: #c4cbe0; line-height: 1.7; }
    a { display: inline-block; margin-top: 20px; padding: 13px 20px; color: #111827; background: #c8d5ff; border-radius: 999px; text-decoration: none; font-weight: 700; }
  </style>
</head>
<body><main><span>Built with MultiCoding</span><h1>Your idea starts here.</h1><p>Describe what you want to build and let MultiCoding turn it into a working website.</p><a href="#start">Let's build</a></main></body>
</html>`;

type Tab = "preview" | "code";
export default function MultiCodingPage() {
  const [prompt, setPrompt] = useState("");
  const [code, setCode] = useState(starter);
  const [tab, setTab] = useState<Tab>("preview");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [projectName, setProjectName] = useState("my-first-website");
  const [vercelToken, setVercelToken] = useState("");
  const [teamId, setTeamId] = useState("");
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [liveUrl, setLiveUrl] = useState("");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const keys = JSON.parse(localStorage.getItem("multiai-provider-keys") || "{}");
      if (keys.OpenAI) setApiKey(keys.OpenAI);
      const project = localStorage.getItem("multicoding-project");
      if (project) {
        const parsed = JSON.parse(project);
        if (parsed.code) setCode(parsed.code);
        if (parsed.name) setProjectName(parsed.name);
        if (parsed.prompt) setPrompt(parsed.prompt);
      }
    } catch { /* ignore invalid local data */ }
  }, []);

  const save = () => {
    localStorage.setItem("multicoding-project", JSON.stringify({code, name:projectName, prompt}));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const generate = async () => {
    if (!prompt.trim() || busy) return;
    if (!apiKey.trim()) {
      setMessage("Lägg till din OpenAI API-nyckel i MultiAI-inställningarna först.");
      return;
    }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/multicoding/generate", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({prompt, apiKey, currentCode:code})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Kunde inte skapa koden.");
      setCode(data.code);
      setTab("preview");
      setMessage("Koden är uppdaterad. Granska resultatet i preview.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Ett fel uppstod.");
    } finally { setBusy(false); }
  };

  const publish = async () => {
    if (!vercelToken.trim()) { setMessage("Ange en Vercel access token för att publicera."); return; }
    setPublishing(true); setMessage(""); setLiveUrl("");
    try {
      const response = await fetch("/api/multicoding/publish", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name:projectName, html:code, token:vercelToken, teamId:teamId.trim() || undefined})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Publiceringen misslyckades.");
      setLiveUrl(data.url);
      setMessage(data.ready ? "Webbplatsen är publicerad!" : "Deployen har startat. Länken kan behöva någon minut innan den fungerar.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Publiceringen misslyckades.");
    } finally { setPublishing(false); }
  };

  const slugValid = /^[a-z0-9][a-z0-9-]{0,62}$/.test(projectName);
  const previewWidth = device === "mobile" ? "390px" : "100%";

  return <main className="mcShell">
    <aside className="mcSidebar">
      <Link href="/" className="mcBrand"><span className="mcBrandIcon"><Sparkles size={16}/></span> MultiAI</Link>
      <div className="mcNavLabel">WORKSPACE</div>
      <Link href="/" className="mcNav"><ArrowLeft size={16}/> Back to chat</Link>
      <div className="mcNav active"><Code2 size={16}/> MultiCoding</div>
      <div className="mcSidebarBottom"><div className="mcUserIcon">H</div><div><strong>My workspace</strong><small>Personal workspace</small></div></div>
    </aside>
    <section className="mcMain">
      <header className="mcTopbar">
        <div><div className="mcEyebrow">MULTIAI WORKSPACE</div><h1><Code2 size={22}/> MultiCoding</h1></div>
        <div className="mcTopActions"><button className="mcSecondary" onClick={save}><Save size={15}/>{saved ? "Saved" : "Save"}</button><button className="mcPublish" onClick={()=>setPublishOpen(true)}><Rocket size={15}/> Publish</button></div>
      </header>
      <div className="mcWorkspace">
        <section className="mcBuilder">
          <div className="mcPanelTitle"><Sparkles size={16}/> AI BUILDER</div>
          <label className="mcPromptLabel" htmlFor="mc-prompt">What do you want to build?</label>
          <textarea id="mc-prompt" className="mcPrompt" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe a website or web app. Example: Build a responsive online store with product cards, search and a shopping cart."/>
          <button className="mcGenerate" disabled={busy || !prompt.trim()} onClick={generate}>{busy ? <LoaderCircle className="mcSpin" size={16}/> : <Sparkles size={16}/>} {busy ? "Building your app…" : "Generate / update app"}</button>
          <div className="mcHint"><KeyRound size={13}/> Uses your OpenAI API key from MultiAI settings.</div>
          <div className="mcDivider"/>
          <div className="mcPanelTitle"><FileCode2 size={16}/> PROJECT FILE</div>
          <div className="mcFile"><span><FileCode2 size={15}/> index.html</span><span className="mcFileTag">HTML · CSS · JS</span></div>
          <div className="mcFeatureList"><div><Check size={14}/> Edit the code directly</div><div><Check size={14}/> Live preview in a sandbox</div><div><Check size={14}/> Save your project on this device</div><div><Check size={14}/> Publish to a public Vercel URL</div></div>
          {message && <div className="mcMessage">{message}</div>}
          {liveUrl && <a className="mcLiveLink" href={liveUrl} target="_blank" rel="noreferrer"><Globe size={15}/> Open live website <ExternalLink size={13}/></a>}
        </section>
        <section className="mcPreviewPanel">
          <div className="mcPreviewHeader">
            <div className="mcTabs"><button className={tab==="preview"?"selected":""} onClick={()=>setTab("preview")}><Eye size={15}/> Preview</button><button className={tab==="code"?"selected":""} onClick={()=>setTab("code")}><Terminal size={15}/> Code</button></div>
            <div className="mcDeviceSwitch"><button className={device==="desktop"?"selected":""} onClick={()=>setDevice("desktop")} aria-label="Desktop preview"><Monitor size={15}/></button><button className={device==="mobile"?"selected":""} onClick={()=>setDevice("mobile")} aria-label="Mobile preview"><Smartphone size={15}/></button></div>
          </div>
          {tab==="preview" ? <div className="mcCanvas"><div className="mcBrowserBar"><div className="mcTraffic"><i/><i/><i/></div><div className="mcAddress">localhost / preview</div><span className="mcPreviewBadge">LIVE PREVIEW</span></div><div className="mcFrameWrap"><iframe title="Website preview" sandbox="allow-scripts allow-forms allow-modals" srcDoc={code} style={{width:previewWidth,maxWidth:"100%",height:"100%",border:0,background:"#fff",display:"block",margin:"0 auto"}} /></div></div> : <div className="mcEditorWrap"><div className="mcEditorTop"><span>index.html</span><span>{code.length.toLocaleString()} characters</span></div><textarea className="mcEditor" spellCheck={false} value={code} onChange={e=>setCode(e.target.value)} aria-label="Edit HTML source code"/></div>}
        </section>
      </div>
    </section>
    {publishOpen && <div className="mcModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPublishOpen(false)}}><section className="mcModal">
      <div className="mcModalHead"><div><h2>Publish website</h2><p>Deploy your current preview to Vercel.</p></div><button onClick={()=>setPublishOpen(false)} aria-label="Close"><X size={19}/></button></div>
      <label className="mcField">Website name<input value={projectName} onChange={e=>setProjectName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,"-"))} placeholder="my-awesome-site"/></label>
      <div className="mcDomainHint">Your address: <strong>{projectName || "your-site"}.vercel.app</strong></div>
      {!slugValid && <div className="mcError">Använd 1–63 tecken: a–z, 0–9 och bindestreck.</div>}
      <label className="mcField">Vercel access token<input type="password" autoComplete="off" value={vercelToken} onChange={e=>setVercelToken(e.target.value)} placeholder="Paste your Vercel token"/></label>
      <label className="mcField">Team ID <span className="mcOptional">Optional – leave blank for personal account</span><input value={teamId} onChange={e=>setTeamId(e.target.value)} placeholder="team_… (optional)"/></label>
      <div className="mcSecurity"><KeyRound size={15}/> Token is used only for this publish request and is not saved in the project.</div>
      <button className="mcPublish mcPublishFull" disabled={publishing || !slugValid || !vercelToken.trim()} onClick={publish}>{publishing ? <LoaderCircle className="mcSpin" size={16}/> : <Rocket size={16}/>} {publishing ? "Publishing…" : "Deploy to Vercel"}</button>
      {liveUrl && <a className="mcLiveLink" href={liveUrl} target="_blank" rel="noreferrer">{liveUrl} <ExternalLink size={13}/></a>}
    </section></div>}
  </main>;
}
