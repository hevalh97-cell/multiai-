"use client";

import { useMemo, useState, useEffect } from "react";
import { ArrowDown, ArrowUp, AudioLines, Check, ChevronDown, CirclePlus, Copy, Ellipsis, Menu, MessageSquare, Paperclip, Plus, Search, Settings2, Sparkles, SquarePen, Users, X, PanelLeftClose, PanelLeftOpen, KeyRound, Code2 } from "lucide-react";

type Mode = "compare" | "team";
type Model = string;
type Keys = { OpenRouter: string; OpenAI: string; Gemini: string; Claude: string };
const blankKeys: Keys = { OpenRouter: "", OpenAI: "", Gemini: "", Claude: "" };
type CatalogModel = { id: string; name: string; description?: string };
type Message = { role: "user" | "assistant"; text: string; answers?: { model: string; text: string }[] };

const providerColor = (id: string) => {
  const provider = id.split("/")[0];
  return ({ openai:"#10a37f", anthropic:"#d97757", google:"#4285f4", "x-ai":"#8b8bff", deepseek:"#4c8cff", "meta-llama":"#7c9cff", mistralai:"#f59e0b", qwen:"#22a06b", moonshotai:"#a78bfa", minimax:"#e879a8", "z-ai":"#60a5fa", perplexity:"#20b8a5", cohere:"#d97757", microsoft:"#60a5fa", amazon:"#f59e0b", nvidia:"#76b900" } as Record<string,string>)[provider] || "#999";
};

export default function Home() {
  const [mode, setMode] = useState<Mode>("compare");
  const [models, setModels] = useState<Model[]>(["openai/gpt-4.1"]);
  const [catalog, setCatalog] = useState<CatalogModel[]>([]);
  useEffect(() => { fetch("/api/chat").then(r => r.json()).then(d => setCatalog(Array.isArray(d.models) ? d.models.slice(0,40) : [])).catch(() => {}); }, []);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [error, setError] = useState("");
  const [chatTitle, setChatTitle] = useState("New chat");
  const [settings, setSettings] = useState(false);
  const [keys, setKeys] = useState<Keys>(blankKeys);
  const [keysLoaded, setKeysLoaded] = useState(false);
  useEffect(() => { try { const saved = localStorage.getItem("multiai-provider-keys"); if (saved) setKeys({ ...blankKeys, ...JSON.parse(saved) }); } catch {} setKeysLoaded(true); }, []);
  useEffect(() => { if (keysLoaded) localStorage.setItem("multiai-provider-keys", JSON.stringify(keys)); }, [keys, keysLoaded]);
  const configured = (_m: Model) => Boolean(keys.OpenRouter.trim());

  const toggleModel = (m: Model) => setModels(old => old.includes(m) ? old.filter(x => x !== m) : [...old, m]);
  const send = async () => {
    const text = prompt.trim();
    if (!text || busy) return;
    const readyModels = models.filter(configured);
    if (!readyModels.length) { setError("Add an API key in Models & API keys first."); setSettings(true); return; }
    setPrompt("");
    setError("");
    setChatTitle(text.length > 32 ? text.slice(0, 32) + "…" : text);
    setMessages(old => [...old, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: text, mode, models: readyModels, apiKeys: keys }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setMessages(old => [...old, { role: "assistant", text: data.answer || "", answers: data.answers || [] }]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Request failed.";
      setError(msg);
      setMessages(old => [...old, { role: "assistant", text: "I couldn't get an answer. Check the provider API keys in your server environment and try again." }]);
    } finally { setBusy(false); }
  };

  const suggestions = useMemo(() => [
    ["✦", "Help me understand a difficult topic", "Explain a complex topic in simple steps, then give me an example."],
    ["⌘", "Compare different ideas", "Compare three approaches to solving a problem and explain the trade-offs."],
    ["↗", "Build something new", "Help me plan and build a useful project from scratch."]
  ], []);

  return <main className="shell">
    {sidebar && <aside className="sidebar">
      <div className="sideTop"><div className="brand"><span className="brandWord">MultiAI</span></div><button className="iconBtn" onClick={() => setSidebar(false)} aria-label="Close sidebar"><PanelLeftClose size={19}/></button></div>
      <button className="sideAction active" onClick={() => { setMessages([]); setChatTitle("New chat"); setError(""); }}><SquarePen size={17}/> New chat <span className="shortcut">⌘ K</span></button>
      <button className="sideAction"><Search size={17}/> Search chats</button>
      <div className="sideLabel">WORKSPACE</div>
      <button className="sideAction"><Users size={17}/> AI team</button>
      <a className="sideAction" href="/multicoding" style={{textDecoration:"none"}}><Code2 size={17}/> MultiCoding</a>
      <button className="sideAction" onClick={() => setSettings(true)}><Settings2 size={17}/> Models & API keys</button>
      <div className="sideLabel recentLabel">RECENTS</div>
      {messages.length > 0 && <button className="historyItem"><MessageSquare size={15}/><span>{chatTitle}</span></button>}
      <div className="sideBottom"><div className="profile"><div className="avatar">H</div><div><strong>My workspace</strong><small>Personal plan</small></div><Ellipsis size={18}/></div></div>
    </aside>}
    <section className="main">
      <header className="topbar">
        <div className="topLeft">{!sidebar && <button className="iconBtn" onClick={() => setSidebar(true)}><PanelLeftOpen size={19}/></button>}<button className="modelTrigger" onClick={() => setMenu(!menu)}>MultiAI <ChevronDown size={15}/></button>{menu && <div className="dropdown"><div className="dropTitle">Choose AI models</div>{catalog.map(m => <button key={m.id} className="modelOption" onClick={() => configured(m.id) && toggleModel(m.id)}><span className="modelDot" style={{background:providerColor(m.id)}}/>{m.name}<small>{m.id}</small>{models.includes(m.id) && <Check size={16}/>}</button>)}<div className="dropHint">Select from 40 models · requires OpenRouter key</div></div>}</div>
        <div className="topRight"><span className="statusDot"/> <span>Multi-model workspace</span></div>
      </header>

      <div className="conversation">
        {messages.length === 0 ? <div className="welcome">
          <h1>What can I help with?</h1>
          <div className="modeSwitch"><button className={mode === "compare" ? "selected" : ""} onClick={() => setMode("compare")}><MessageSquare size={16}/> Compare</button><button className={mode === "team" ? "selected" : ""} onClick={() => setMode("team")}><Users size={16}/> AI team</button></div>
          <div className="suggestions">{suggestions.map(([icon,title,body]) => <button className="suggestion" key={title} onClick={() => setPrompt(body)}><span>{icon}</span><strong>{title}</strong></button>)}</div>
        </div> : <div className="thread">{messages.map((m,i) => <div className={m.role === "user" ? "userMessage" : "assistantMessage"} key={i}>{m.role === "user" ? <><div className="userBubble">{m.text}</div></> : <><div className="assistantHead"><div className="brandMini"><Sparkles size={13}/></div><strong>{mode === "team" ? "AI team synthesis" : "Model responses"}</strong></div>{m.answers?.length ? <div className={mode === "team" ? "teamAnswer" : "answerGrid"}>{m.answers.map(a => <article className="answerCard" key={a.model}><div className="answerHead"><span className="modelDot" style={{background:providerColor(a.model)}}/><strong>{a.model}</strong><button className="iconBtn tiny" onClick={() => navigator.clipboard?.writeText(a.text)}><Copy size={14}/></button></div><p>{a.text}</p></article>)}</div> : <p className="plainAnswer">{m.text}</p>}</>}</div>)}{busy && <div className="loading"><span/><span/><span/> Asking your models…</div>}</div>}
      </div>
      <div className="composerWrap">
        <div className="composer">
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Message MultiAI…" rows={1}/>
          <div className="composerBottom"><div className="composerTools"><button className="toolBtn" title="Attach file (coming soon)"><Paperclip size={17}/></button><button className="toolBtn" title="Add model" onClick={() => setMenu(true)}><CirclePlus size={17}/><span>Add model</span></button><span className="toolDivider"/><span className="selectedModels">{models.filter(configured).length} selected</span></div><div className="sendTools"><button className="toolBtn voiceBtn" title="Voice (coming soon)"><AudioLines size={17}/></button><button className="sendBtn" onClick={send} disabled={!prompt.trim() || busy} aria-label="Send"><ArrowUp size={18}/></button></div></div>
        </div>
        {error && <div className="errorText">{error}</div>}
        <div className="disclaimer">Connect OpenRouter to access 40 models. Model usage may incur charges.</div>
      </div>
    </section>
    {settings && <div className="settingsBackdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSettings(false); }}><section className="settingsPanel"><div className="settingsHeader"><div><h2>Models & API keys</h2><p>Connect providers using your own API keys.</p></div><button className="iconBtn" onClick={() => setSettings(false)}><X size={19}/></button></div><div className="defaultModel"><strong>Model access</strong><span>40 live models · OpenRouter</span><small>One OpenRouter API key connects the model catalog. Provider availability and prices depend on your account.</small></div>
<label className="keyField"><span><strong>OpenRouter</strong><small>{keys.OpenRouter.trim() ? "Key saved on this device" : "Required for the 40-model catalog"}</small></span><input type="password" autoComplete="off" placeholder="Paste OpenRouter API key" value={keys.OpenRouter} onChange={e => setKeys(old => ({...old,OpenRouter:e.target.value}))}/></label>{(["OpenAI","Gemini","Claude"] as Model[]).map(m => <label className="keyField" key={m}><span><strong>{m}</strong><small>{configured(m) ? "Key saved on this device" : "API key not added"}</small></span><input type="password" autoComplete="off" placeholder="Paste API key" value={keys[m]} onChange={e => setKeys(old => ({...old,[m]:e.target.value}))}/></label>)}<p className="keyNotice"><KeyRound size={14}/> Keys are stored in this browser on this device and sent with chat requests. Avoid shared devices.</p><button className="saveSettings" onClick={() => setSettings(false)}>Done</button></section></div>}
  </main>;
}