"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, AudioLines, Check, ChevronDown, CirclePlus, Copy, Ellipsis, Menu, MessageSquare, Paperclip, Plus, Search, Settings2, Sparkles, SquarePen, Users, X, PanelLeftClose, PanelLeftOpen, KeyRound, Code2, Blocks, Globe, Image as ImageIcon, Mic, Shield, Bell, Database, Palette, Wrench, FileText } from "lucide-react";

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
  const [models, setModels] = useState<Model[]>([]);
  const [catalog, setCatalog] = useState<CatalogModel[]>([]);
  useEffect(() => { fetch("/api/chat").then(r => r.json()).then(d => { const list = Array.isArray(d.models) ? d.models.slice(0,40) : []; setCatalog(list); if (list.length) setModels(old => old.length ? old : [list[0].id]); }).catch(() => {}); }, []);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [error, setError] = useState("");
  const [chatTitle, setChatTitle] = useState("New chat");
  const [settings, setSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState("general");
  const [toolsOpen, setToolsOpen] = useState(false);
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
      <button className="sideAction" onClick={() => { setSettingsTab("plugins"); setSettings(true); }}><Blocks size={17}/> Apps & tools</button>
      <div className="sideLabel recentLabel">RECENTS</div>
      {messages.length > 0 && <button className="historyItem"><MessageSquare size={15}/><span>{chatTitle}</span></button>}
      <div className="sideBottom"><button className="profile profileButton" onClick={() => { setSettingsTab("general"); setSettings(true); }}><div className="avatar">⚙</div><div><strong>Settings</strong><small>Preferences & account</small></div><Ellipsis size={18}/></button><Link className="profile signInProfile" href="/login"><div className="avatar signInAvatar"><Users size={16}/></div><div><strong>Log in / Sign up</strong><small>Google or email</small></div></Link></div>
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
          {toolsOpen && <div className="toolPicker">{[{id:"web",name:"Web search",icon:Globe},{id:"image",name:"Image generation",icon:ImageIcon},{id:"files",name:"File analysis",icon:FileText},{id:"data",name:"Data analysis",icon:Database},{id:"voice",name:"Voice",icon:Mic}].map(t => <div key={t.id} className="toolPickerItem"><t.icon size={16}/><strong>{t.name}</strong><span>Integration required</span></div>)}</div>}<div className="composerBottom"><div className="composerTools"><button className="toolBtn" title="Attach file"><Paperclip size={17}/></button><button className="toolBtn" title="Tools" onClick={() => setToolsOpen(v => !v)}><Wrench size={17}/><span>Tools</span></button><button className="toolBtn" title="Add model" onClick={() => setMenu(true)}><CirclePlus size={17}/><span>Add model</span></button><span className="toolDivider"/><span className="selectedModels">{models.filter(configured).length} selected</span></div><div className="sendTools"><button className="toolBtn voiceBtn" title="Voice (coming soon)"><AudioLines size={17}/></button><button className="sendBtn" onClick={send} disabled={!prompt.trim() || busy} aria-label="Send"><ArrowUp size={18}/></button></div></div>
        </div>
        {error && <div className="errorText">{error}</div>}
        <div className="disclaimer">Connect OpenRouter to access 40 models. Model usage may incur charges.</div>
      </div>
    </section>
    {settings && <div className="settingsBackdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSettings(false); }}><section className="settingsPanel settingsPanelWide"><div className="settingsHeader"><div><h2>Settings</h2><p>Manage your MultiAI workspace, tools and connected services.</p></div><button className="iconBtn" onClick={() => setSettings(false)}><X size={19}/></button></div><div className="settingsLayout"><nav className="settingsNav">{[{id:"general",label:"General",icon:Settings2},{id:"personal",label:"Personalization",icon:Palette},{id:"models",label:"Models & API keys",icon:KeyRound},{id:"tools",label:"Tools",icon:Wrench},{id:"plugins",label:"Plugins & apps",icon:Blocks},{id:"data",label:"Data controls",icon:Database},{id:"security",label:"Security",icon:Shield},{id:"notifications",label:"Notifications",icon:Bell}].map(item => <button key={item.id} className={settingsTab===item.id ? "settingsNavItem active" : "settingsNavItem"} onClick={() => setSettingsTab(item.id)}><item.icon size={16}/>{item.label}</button>)}</nav><div className="settingsContent">{settingsTab==="general" && <><h3>General</h3><p className="settingsIntro">Basic app preferences.</p><div className="settingRow"><span><strong>Language</strong><small>Interface language</small></span><select defaultValue="sv"><option value="sv">Svenska</option><option value="en">English</option></select></div><div className="settingRow"><span><strong>Appearance</strong><small>Color theme</small></span><select defaultValue="dark"><option value="dark">Dark</option><option value="light">Light · coming soon</option><option value="system">System · coming soon</option></select></div><div className="settingRow"><span><strong>Default chat mode</strong><small>How models answer</small></span><select value={mode} onChange={e => setMode(e.target.value as Mode)}><option value="compare">Compare models</option><option value="team">AI team</option></select></div></>}{settingsTab==="personal" && <><h3>Personalization</h3><p className="settingsIntro">Customize how MultiAI responds.</p><label className="settingText"><strong>Custom instructions</strong><textarea placeholder="Tell MultiAI what it should know and how it should respond." rows={5}/></label><div className="settingRow"><span><strong>Memory</strong><small>Persistent memory requires account storage</small></span><span className="settingPill">Coming soon</span></div></>}{settingsTab==="models" && <><h3>Models & API keys</h3><p className="settingsIntro">Connect OpenRouter to use the 40-model catalog. API usage may incur charges.</p><div className="defaultModel"><strong>Model access</strong><span>40 live models · OpenRouter</span><small>Provider availability and prices depend on your OpenRouter account.</small></div><label className="keyField"><span><strong>OpenRouter API key</strong><small>{keys.OpenRouter.trim() ? "Key saved on this device" : "Required to send messages"}</small></span><input type="password" autoComplete="off" placeholder="Paste API key" value={keys.OpenRouter} onChange={e => setKeys(old => ({...old,OpenRouter:e.target.value}))}/></label><p className="keyNotice"><KeyRound size={14}/> Stored in this browser on this device. Avoid shared devices.</p></>}{settingsTab==="tools" && <><h3>Tools</h3><p className="settingsIntro">Tool options that can be added to the message composer.</p>{[{name:"Web search",desc:"Search current information"},{name:"Image generation",desc:"Create and edit images"},{name:"File uploads and analysis",desc:"Read and analyze documents"},{name:"Data analysis",desc:"Analyze tables and datasets"},{name:"Voice conversations",desc:"Speak with your AI"}].map(t => <div className="settingRow"><span><strong>{t.name}</strong><small>{t.desc}</small></span><span className="settingPill">Integration required</span></div>)}</>}{settingsTab==="plugins" && <><h3>Plugins & apps</h3><p className="settingsIntro">External services require connectors, permissions and authentication.</p>{[{name:"GitHub",desc:"Repositories, issues and pull requests"},{name:"Google Drive",desc:"Search and work with files"},{name:"Gmail",desc:"Find and draft email"},{name:"Google Calendar",desc:"Events and availability"},{name:"Figma",desc:"Design files and collaboration"},{name:"Custom MCP servers",desc:"Connect your own tools"}].map(plugin => <div className="pluginRow"><span><strong>{plugin.name}</strong><small>{plugin.desc}</small></span><span className="settingPill">Connector required</span></div>)}</>}{settingsTab==="data" && <><h3>Data controls</h3><p className="settingsIntro">Manage local chat data and privacy.</p><div className="settingRow"><span><strong>API key storage</strong><small>Browser localStorage on this device</small></span><span className="settingPill">Enabled</span></div><div className="settingRow"><span><strong>Cloud chat sync</strong><small>Account and database are not configured</small></span><span className="settingPill">Unavailable</span></div></>}{settingsTab==="security" && <><h3>Security</h3><p className="settingsIntro">Workspace security controls.</p><div className="settingRow"><span><strong>Account sign-in</strong><small>User authentication</small></span><span className="settingPill">Coming soon</span></div><div className="settingRow"><span><strong>Session management</strong><small>Manage signed-in devices</small></span><span className="settingPill">Coming soon</span></div></>}{settingsTab==="notifications" && <><h3>Notifications</h3><p className="settingsIntro">Notification preferences.</p><div className="settingRow"><span><strong>Browser notifications</strong><small>Long-task completion alerts</small></span><span className="settingPill">Coming soon</span></div></>}</div></div><button className="saveSettings" onClick={() => setSettings(false)}>Done</button></section></div>}
  </main>;
}