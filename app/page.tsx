"use client";

import { useMemo, useState, useEffect, useRef, type ChangeEvent } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, AudioLines, Check, ChevronDown, CirclePlus, Copy, Ellipsis, Menu, MessageSquare, Paperclip, Plus, Search, Settings2, Sparkles, SquarePen, Users, X, PanelLeftClose, PanelLeftOpen, KeyRound, Code2, Blocks, Globe, Image as ImageIcon, Mic, Shield, Bell, Database, Palette, Wrench, FileText, Layers } from "lucide-react";

type Mode = "chat" | "compare" | "team";
type Model = string;
type Keys = { OpenRouter: string; OpenAI: string; Gemini: string; Claude: string };
const blankKeys: Keys = { OpenRouter: "", OpenAI: "", Gemini: "", Claude: "" };
type Message = { role: "user" | "assistant"; text: string; answers?: { model: string; text: string }[] };
type SavedChat = { id: string; title: string; messages: Message[]; mode: Mode; updatedAt: number };

const providerColor = (id: string) => {
  const provider = id.split("/")[0];
  return ({ openai:"#10a37f", anthropic:"#d97757", google:"#4285f4", "x-ai":"#8b8bff", deepseek:"#4c8cff", "meta-llama":"#7c9cff", mistralai:"#f59e0b", qwen:"#22a06b", moonshotai:"#a78bfa", minimax:"#e879a8", "z-ai":"#60a5fa", perplexity:"#20b8a5", cohere:"#d97757", microsoft:"#60a5fa", amazon:"#f59e0b", nvidia:"#76b900" } as Record<string,string>)[provider] || "#999";
};

export default function Home() {
  const [mode, setMode] = useState<Mode>("chat");
  const [models, setModels] = useState<Model[]>([]);
  const [activeModel, setActiveModel] = useState<Model>("");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [newModelId, setNewModelId] = useState("");
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem("multiai-selected-models") || "[]"); const list = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : []; if (!list.includes("openai/gpt-6.2-sol")) list.unshift("openai/gpt-6.2-sol"); setModels(list); const storedActive = localStorage.getItem("multiai-active-model"); setActiveModel(storedActive && list.includes(storedActive) ? storedActive : "openai/gpt-6.2-sol"); } catch { setModels(["openai/gpt-6.2-sol"]); setActiveModel("openai/gpt-6.2-sol"); } setModelsLoaded(true); }, []);
  useEffect(() => { if (modelsLoaded) localStorage.setItem("multiai-selected-models", JSON.stringify(models)); }, [models, modelsLoaded]);
  useEffect(() => { if (modelsLoaded) { if (activeModel) localStorage.setItem("multiai-active-model", activeModel); else localStorage.removeItem("multiai-active-model"); } }, [activeModel, modelsLoaded]);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [error, setError] = useState("");
  const [chatTitle, setChatTitle] = useState("New chat");
  const [settings, setSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState("general");
  const [appSearch, setAppSearch] = useState("");
  const [connectedApps, setConnectedApps] = useState<{provider:string;account_email:string|null;account_name:string|null}[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appsError, setAppsError] = useState("");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [history, setHistory] = useState<SavedChat[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [attachedText, setAttachedText] = useState("");
  const [attachedName, setAttachedName] = useState("");
  const [webSearch, setWebSearch] = useState(false);
  const [recording, setRecording] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const recognition = useRef<any>(null);
  const [customInstructions, setCustomInstructions] = useState("");
  const [keys, setKeys] = useState<Keys>(blankKeys);
  const [keysLoaded, setKeysLoaded] = useState(false);
  useEffect(() => { try { const saved = localStorage.getItem("multiai-provider-keys"); if (saved) setKeys({ ...blankKeys, ...JSON.parse(saved) }); } catch {} setKeysLoaded(true); }, []);
  useEffect(() => { if (keysLoaded) localStorage.setItem("multiai-provider-keys", JSON.stringify(keys)); }, [keys, keysLoaded]);
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem("multiai-chat-history") || "[]"); if (Array.isArray(saved)) { setHistory(saved); if (saved[0]) { setMessages(saved[0].messages || []); setChatTitle(saved[0].title || "New chat"); setMode(saved[0].mode || "compare"); setActiveChatId(saved[0].id); } } setCustomInstructions(localStorage.getItem("multiai-custom-instructions") || ""); } catch {} setHistoryLoaded(true); }, []);
  useEffect(() => { if (!historyLoaded || !messages.length) return; const id = activeChatId || crypto.randomUUID(); if (!activeChatId) setActiveChatId(id); const entry: SavedChat = { id, title: chatTitle, messages, mode, updatedAt: Date.now() }; setHistory(old => [entry, ...old.filter(chat => chat.id !== id)].slice(0, 40)); }, [messages, chatTitle, mode, activeChatId, historyLoaded]);
  useEffect(() => { if (historyLoaded) localStorage.setItem("multiai-chat-history", JSON.stringify(history)); }, [history, historyLoaded]);
  useEffect(() => { threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);
  useEffect(() => {
    if (!menu && !toolsOpen) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menu && !modelMenuRef.current?.contains(target)) setMenu(false);
      if (toolsOpen && !(target instanceof Element && (target.closest(".toolPicker") || target.closest("[data-tools-trigger=\"true\"]")))) setToolsOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenu(false); setToolsOpen(false); } };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [menu, toolsOpen]);
  useEffect(() => {
    if (!settings || settingsTab !== "plugins") return;
    let cancelled = false;
    setAppsLoading(true); setAppsError("");
    fetch("/api/integrations/status").then(async response => {
      const data = await response.json();
      if (!response.ok && response.status !== 401) throw new Error(data.error || "Could not load connected apps.");
      if (!cancelled) setConnectedApps(data.integrations || []);
    }).catch(error => { if (!cancelled) setAppsError(error instanceof Error ? error.message : "Could not load connected apps."); })
      .finally(() => { if (!cancelled) setAppsLoading(false); });
    return () => { cancelled = true; };
  }, [settings, settingsTab]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("integration");
    if (status) {
      setError(status === "connected" ? "Integration connected successfully. Open Settings → Apps to see it." : "Integration connection failed. Check OAuth settings and try again.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);
  const disconnectApp = async (provider: string) => {
    setAppsError("");
    try {
      const response = await fetch("/api/integrations/" + provider + "/disconnect", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Disconnect failed.");
      setConnectedApps(old => old.filter(app => app.provider !== provider));
    } catch (error) {
      setAppsError(error instanceof Error ? error.message : "Disconnect failed.");
    }
  };
  useEffect(() => { const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setMessages([]); setChatTitle("New chat"); setActiveChatId(null); setError(""); setPrompt(""); setAttachedText(""); setAttachedName(""); } }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, []);
  const configured = (m: Model) => m.startsWith("openai/") ? true : Boolean(keys.OpenRouter.trim());
  const openChat = (chat: SavedChat) => { setMessages(chat.messages); setChatTitle(chat.title); setMode(chat.mode); setActiveChatId(chat.id); setSearchOpen(false); setSearchQuery(""); setError(""); };
  const toggleVoice = () => { const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SpeechRecognition) { setError("Röstinmatning stöds inte i den här webbläsaren."); return; } if (recording) { recognition.current?.stop(); setRecording(false); return; } const instance = new SpeechRecognition(); instance.lang = "sv-SE"; instance.interimResults = true; instance.onresult = (event: any) => { let transcript = ""; for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript; setPrompt(transcript); }; instance.onerror = () => { setRecording(false); setError("Röstinmatningen avbröts. Försök igen."); }; instance.onend = () => setRecording(false); recognition.current = instance; setRecording(true); instance.start(); };
  const attachFile = async (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 1_000_000) { setError("Filen är större än 1 MB i den här versionen."); return; } try { const text = await file.text(); setAttachedText(text); setAttachedName(file.name); setError(""); } catch { setError("Kunde inte läsa filen."); } event.target.value = ""; };

  const removeModel = (id: Model) => { const next = models.filter(model => model !== id); setModels(next); if (activeModel === id) setActiveModel(next[0] || ""); };
  const addModel = () => { const id = newModelId.trim(); if (!id || models.includes(id)) return; setModels(old => [...old, id]); if (!activeModel) setActiveModel(id); setNewModelId(""); };
  const send = async () => {
    const userText = prompt.trim() || (attachedText ? "Analysera den bifogade filen." : "");
    if (!userText || busy) return;
    const text = attachedText ? userText + "\n\nAttached file (" + attachedName + "):\n" + attachedText : userText;
    const readyModels = (mode === "chat" ? (activeModel ? [activeModel] : []) : models).filter(configured);
    const chatMessages = [...messages, { role: "user" as const, text }].slice(-40).map((message, index) => ({ role: message.role, content: message.role === "assistant" ? (message.answers?.map(answer => answer.model + ": " + answer.text).join("\n\n") || message.text) : (index === messages.length && customInstructions ? "User preferences: " + customInstructions + "\n\n" + message.text : message.text) }));
    if (!readyModels.length) { setError("Add an API key in Models & API keys first."); setSettings(true); return; }
    if (mode === "team" && readyModels.length < 2) { setError("AI team requires at least two selected models."); setMenu(true); return; }
    setPrompt("");
    setError("");
    setAttachedText(""); setAttachedName("");
    if (messages.length === 0) setChatTitle(userText.length > 32 ? userText.slice(0, 32) + "…" : userText);
    setMessages(old => [...old, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: customInstructions ? "User preferences: " + customInstructions + "\n\n" + text : text, mode, models: readyModels, apiKeys: keys, webSearch, messages: chatMessages }) });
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
      <button className="sideAction active" onClick={() => { setMessages([]); setChatTitle("New chat"); setActiveChatId(null); setError(""); setPrompt(""); setAttachedText(""); setWebSearch(false); }}><SquarePen size={17}/> New chat <span className="shortcut">⌘ K</span></button>
      <button className="sideAction" onClick={() => setSearchOpen(true)}><Search size={17}/> Search chats</button>
      <div className="sideLabel">WORKSPACE</div>
      <button className="sideAction" onClick={() => setMode("team")}><Users size={17}/> AI team</button>
      <Link className="sideAction" href="/multicoding" style={{textDecoration:"none"}}><Code2 size={17}/> MultiCoding</Link>
      <button className="sideAction" onClick={() => { setSettingsTab("plugins"); setSettings(true); }}><Blocks size={17}/> Apps & tools</button>
      <div className="sideLabel recentLabel">RECENTS</div>
      {history.slice(0,8).map(chat => <button key={chat.id} className={activeChatId===chat.id?"historyItem active":"historyItem"} onClick={() => openChat(chat)}><MessageSquare size={15}/><span>{chat.title}</span></button>)}
      <div className="sideBottom"><button className="profile profileButton" onClick={() => { setSettingsTab("general"); setSettings(true); }}><div className="avatar">⚙</div><div><strong>Settings</strong><small>Preferences & account</small></div><Ellipsis size={18}/></button><Link className="profile signInProfile" href="/login"><div className="avatar signInAvatar"><Users size={16}/></div><div><strong>Log in / Sign up</strong><small>Google or email</small></div></Link></div>
    </aside>}
    {sidebar && <button className="mobileSidebarScrim" aria-label="Close navigation" onClick={() => setSidebar(false)} />}
    <section className="main">
      <header className="topbar">
        <div className="topLeft" ref={modelMenuRef}>{!sidebar && <button className="iconBtn" onClick={() => setSidebar(true)}><PanelLeftOpen size={19}/></button>}<button className="modelTrigger" onClick={() => { setMenu(v => !v); setToolsOpen(false); }}>{activeModel || "Välj AI-modell"} <ChevronDown size={15}/></button>{menu && <div className="dropdown"><div className="dropTitle">Byt AI-modell · chatten behålls</div>{models.length ? models.map(id => <button key={id} className="modelOption" onClick={() => { setActiveModel(id); setMenu(false); }}><span className="modelDot" style={{background:providerColor(id)}}/>{id}<small>{activeModel === id ? "Aktiv modell" : "Byt till denna modell"}</small>{activeModel === id && <Check size={16}/>}</button>) : <div className="dropHint">Inga modeller tillagda ännu.</div>}<button className="modelOption" onClick={() => { setSettingsTab("models"); setSettings(true); setMenu(false); }}><CirclePlus size={17}/> Lägg till API</button></div>}</div>
        <div className="topRight"><span className="statusDot"/> <span>Multi-model workspace</span></div>
      </header>

      <div className="conversation">
        {messages.length === 0 ? <div className="welcome">
          <h1>What can I help with?</h1>
          <div className="modeSwitch"><button className={mode === "chat" ? "selected" : ""} onClick={() => setMode("chat")}><MessageSquare size={16}/> Chat</button><button className={mode === "compare" ? "selected" : ""} onClick={() => setMode("compare")}><Layers size={16}/> Compare</button><button className={mode === "team" ? "selected" : ""} onClick={() => setMode("team")}><Users size={16}/> AI team</button></div>
          <div className="suggestions">{suggestions.map(([icon,title,body]) => <button className="suggestion" key={title} onClick={() => setPrompt(body)}><span>{icon}</span><strong>{title}</strong></button>)}</div>
        </div> : <div className="thread">{messages.map((m,i) => <div className={m.role === "user" ? "userMessage" : "assistantMessage"} key={i}>{m.role === "user" ? <><div className="userBubble">{m.text}</div></> : <><div className="assistantHead"><div className="brandMini"><Sparkles size={13}/></div><strong>{mode === "team" ? "AI team synthesis" : mode === "compare" ? "Model responses" : activeModel}</strong></div>{m.answers?.length ? <div className={mode === "team" ? "teamAnswer" : "answerGrid"}>{m.answers.map(a => <article className="answerCard" key={a.model}><div className="answerHead"><span className="modelDot" style={{background:providerColor(a.model)}}/><strong>{a.model}</strong><button className="iconBtn tiny" onClick={() => navigator.clipboard?.writeText(a.text)}><Copy size={14}/></button></div><p>{a.text}</p><button className="speakAnswer" onClick={() => { const utterance = new SpeechSynthesisUtterance(a.text); utterance.lang = "sv-SE"; window.speechSynthesis?.speak(utterance); }}>Read aloud</button></article>)}</div> : <p className="plainAnswer">{m.text}</p>}</>}</div>)}{busy && <div className="loading"><span/><span/><span/> Asking your models…</div>}<div ref={threadEndRef}/></div>}
      </div>
      <div className="composerWrap">
        <div className="composer">
          <input ref={fileInput} type="file" accept=".txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.html,.css,.py,.sql,.xml,.yaml,.yml" hidden onChange={attachFile}/><textarea value={prompt} onChange={e => { setPrompt(e.target.value); e.currentTarget.style.height = "auto"; e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 180) + "px"; }} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Message MultiAI…" rows={1}/>
          {toolsOpen && <div className="toolPicker"><button className={webSearch?"toolPickerItem active":"toolPickerItem"} onClick={() => setWebSearch(v => !v)}><Globe size={16}/><span><strong>Web search</strong><span>{webSearch?"Enabled · online search":"Search with online model"}</span></span></button><button className="toolPickerItem" onClick={() => fileInput.current?.click()}><FileText size={16}/><span><strong>Attach file</strong><span>Text, code, CSV or JSON</span></span></button><button className="toolPickerItem" onClick={toggleVoice}><Mic size={16}/><span><strong>Voice input</strong><span>{recording?"Stop recording":"Dictate a message"}</span></span></button></div>}<div className="composerBottom"><div className="composerTools"><button className="toolBtn" title="Attach file" onClick={() => fileInput.current?.click()}><Paperclip size={17}/></button><button className="toolBtn" title="Tools" data-tools-trigger="true" onClick={() => { setToolsOpen(v => !v); setMenu(false); }}><Wrench size={17}/><span>Tools</span></button><button className="toolBtn" title="Add API" onClick={() => { setSettingsTab("models"); setSettings(true); setToolsOpen(false); }}><CirclePlus size={17}/><span>Lägg till API</span></button><span className="toolDivider"/><span className="selectedModels">{mode === "team" ? `${models.length} modeller i teamet` : mode === "compare" ? `${models.length} modeller jämförs` : (activeModel || "Ingen modell vald")}</span>{webSearch && <span className="selectedModels">Web search on</span>}{attachedName && <button className="attachedFileChip" onClick={() => {setAttachedText("");setAttachedName("");}} title="Remove attachment">{attachedName} ×</button>}</div><div className="sendTools"><button className={recording?"toolBtn voiceBtn recording":"toolBtn voiceBtn"} title={recording?"Stop voice input":"Voice input"} onClick={toggleVoice}><AudioLines size={17}/></button><button className="sendBtn" onClick={send} disabled={(!prompt.trim() && !attachedText) || busy} aria-label="Send"><ArrowUp size={18}/></button></div></div>
        </div>
        {error && <div className="errorText">{error}</div>}
        <div className="disclaimer">Anslut din API-nyckel och lägg själv till de modeller du vill använda.</div>
      </div>
    </section>
    {searchOpen && <div className="settingsBackdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSearchOpen(false); }}><section className="settingsPanel searchPanel"><div className="settingsHeader"><div><h2>Search chats</h2><p>Find a saved conversation on this device.</p></div><button className="iconBtn" onClick={() => setSearchOpen(false)}><X size={19}/></button></div><input className="chatSearchInput" autoFocus value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search conversation titles…"/><div className="chatSearchResults">{history.filter(chat => chat.title.toLowerCase().includes(searchQuery.toLowerCase()) || chat.messages.some(message => message.text.toLowerCase().includes(searchQuery.toLowerCase()))).map(chat => <button key={chat.id} onClick={() => openChat(chat)}><MessageSquare size={15}/><span><strong>{chat.title}</strong><small>{new Date(chat.updatedAt).toLocaleString("sv-SE")}</small></span></button>)}{history.length===0 ? <p>No saved chats yet.</p> : history.filter(chat => chat.title.toLowerCase().includes(searchQuery.toLowerCase()) || chat.messages.some(message => message.text.toLowerCase().includes(searchQuery.toLowerCase()))).length===0 && <p>No matching conversations.</p>}</div></section></div>}
    {settings && <div className="settingsBackdrop" onMouseDown={e => { if (e.target === e.currentTarget) setSettings(false); }}><section className="settingsPanel settingsPanelWide"><div className="settingsHeader"><div><h2>Settings</h2><p>Manage your MultiAI workspace, tools and connected services.</p></div><button className="iconBtn" onClick={() => setSettings(false)}><X size={19}/></button></div><div className="settingsLayout"><nav className="settingsNav">{[{id:"general",label:"General",icon:Settings2},{id:"personal",label:"Personalization",icon:Palette},{id:"models",label:"Models & API keys",icon:KeyRound},{id:"tools",label:"Tools",icon:Wrench},{id:"plugins",label:"Plugins & apps",icon:Blocks},{id:"data",label:"Data controls",icon:Database},{id:"security",label:"Security",icon:Shield},{id:"notifications",label:"Notifications",icon:Bell}].map(item => <button key={item.id} className={settingsTab===item.id ? "settingsNavItem active" : "settingsNavItem"} onClick={() => setSettingsTab(item.id)}><item.icon size={16}/>{item.label}</button>)}</nav><div className="settingsContent">{settingsTab==="general" && <><h3>General</h3><p className="settingsIntro">Basic app preferences.</p><div className="settingRow"><span><strong>Language</strong><small>Interface language</small></span><span className="settingPill">Svenska · English later</span></div><div className="settingRow"><span><strong>Appearance</strong><small>Color theme</small></span><select value="dark" disabled><option value="dark">Dark</option></select></div><div className="settingRow"><span><strong>Current chat mode</strong><small>How models answer in this chat</small></span><select value={mode} onChange={e => setMode(e.target.value as Mode)}><option value="chat">Single AI chat</option><option value="compare">Compare models</option><option value="team">AI team</option></select></div></>}{settingsTab==="personal" && <><h3>Personalization</h3><p className="settingsIntro">Customize how MultiAI responds.</p><label className="settingText"><strong>Custom instructions</strong><textarea value={customInstructions} onChange={e => { setCustomInstructions(e.target.value); localStorage.setItem("multiai-custom-instructions", e.target.value); }} placeholder="Tell MultiAI what it should know and how it should respond." rows={5}/></label><div className="settingRow"><span><strong>Memory</strong><small>Persistent memory requires account storage</small></span><span className="settingPill">Coming soon</span></div></>}{settingsTab==="models" && <><h3>Lägg till API</h3><p className="settingsIntro">GPT-6.2 Sol är förvald automatiskt. Lägg till en OpenAI-nyckel för att använda den direkt, eller anslut andra leverantörer.</p><label className="keyField"><span><strong>OpenAI API-nyckel</strong><small>{keys.OpenAI.trim() ? "Nyckeln är sparad på den här enheten" : "Krävs för GPT-6.2 Sol och andra OpenAI-modeller"}</small></span><input type="password" autoComplete="off" placeholder="sk-…" value={keys.OpenAI} onChange={e => setKeys(old => ({...old,OpenAI:e.target.value}))}/></label><label className="keyField"><span><strong>OpenRouter API-nyckel</strong><small>{keys.OpenRouter.trim() ? "Nyckeln är sparad på den här enheten" : "Krävs för modeller via OpenRouter"}</small></span><input type="password" autoComplete="off" placeholder="Klistra in API-nyckel" value={keys.OpenRouter} onChange={e => setKeys(old => ({...old,OpenRouter:e.target.value}))}/></label><div className="defaultModel"><strong>Lägg till egen modell</strong><small>Ange modellens exakta ID från din API-leverantör, till exempel provider/model-id.</small><div className="addModelRow"><input value={newModelId} onChange={e => setNewModelId(e.target.value)} onKeyDown={e => { if(e.key==="Enter") addModel(); }} placeholder="provider/model-id"/><button className="saveSettings" onClick={addModel} disabled={!newModelId.trim()}>Lägg till</button></div></div><div className="defaultModel"><strong>Dina tillagda modeller ({models.length})</strong>{models.length ? models.map(id => <div className="settingRow" key={id}><span><strong>{id}</strong><small>{activeModel === id ? "Aktiv modell för den här chatten" : "Tillgänglig att välja"}</small></span><div className="modelSettingActions">{activeModel !== id && <button className="saveSettings" onClick={() => setActiveModel(id)}>Använd</button>}<button className="iconBtn" onClick={() => removeModel(id)} aria-label={"Ta bort "+id}><X size={16}/></button></div></div>) : <small>Du har inte lagt till någon modell ännu.</small>}</div><p className="keyNotice"><KeyRound size={14}/> API-nycklar sparas lokalt i webbläsaren på den här enheten. För delad eller publik drift bör nycklar hanteras server-side.</p></>}{settingsTab==="tools" && <><h3>Tools</h3><p className="settingsIntro">Tool options that can be added to the message composer.</p>{[{name:"Web search",desc:"OpenRouter online search mode"},{name:"File uploads and analysis",desc:"Read text, code, CSV and JSON files"},{name:"Data analysis",desc:"Analyze attached CSV and text data"},{name:"Voice input and read aloud",desc:"Uses browser speech features"}].map(t => <div className="settingRow"><span><strong>{t.name}</strong><small>{t.desc}</small></span><span className="settingPill">Available</span></div>)}</>}{settingsTab==="plugins" && <><h3>Apps & integrations</h3><p className="settingsIntro">Anslut appar med separata OAuth-behörigheter. Google ger åtkomst till Gmail, Drive, Kalender och Kontakter. GitHub börjar med läsbehörighet till publika repos.</p>
      {appsError && <p className="authError" role="alert">{appsError}</p>}
      {appsLoading && <p className="settingsIntro">Checking connected accounts…</p>}
      <div className="appDirectory">
        {[
          {provider:"google",name:"Google Workspace",icon:"🟢",desc:"Gmail, Drive, Calendar and Contacts · read-only"},
          {provider:"github",name:"GitHub",icon:"🐙",desc:"Public repositories and profile · read-only"}
        ].map(app => {
          const connected = connectedApps.find(item => item.provider === app.provider);
          return <div className="pluginRow" key={app.provider}><span><strong>{app.icon} {app.name}</strong><small>{connected ? "Connected as " + (connected.account_email || connected.account_name || "account") : app.desc}</small></span>{connected ? <button className="settingPill" onClick={() => disconnectApp(app.provider)}>Disconnect</button> : <button className="settingPill" onClick={() => { window.location.href = "/api/integrations/" + app.provider + "/connect"; }}>Connect</button>}</div>;
        })}
      </div>
      <p className="settingsIntro">Connected app data is automatically added to relevant chats when you ask about your Gmail, Drive files, calendar events or GitHub repositories.</p>
      <input className="chatSearchInput" value={appSearch} onChange={e=>setAppSearch(e.target.value)} placeholder="Search app directory…"/>
      <div className="appDirectory">{[
{name:"Microsoft Outlook",category:"Microsoft",desc:"Email, calendar and contacts",icon:"📨"},{name:"OneDrive",category:"Microsoft",desc:"Cloud files and documents",icon:"☁️"},{name:"SharePoint",category:"Microsoft",desc:"Team sites and shared files",icon:"🗂️"},{name:"Microsoft Teams",category:"Microsoft",desc:"Team messages and collaboration",icon:"💬"},{name:"Slack",category:"Communication",desc:"Search messages and team channels",icon:"#️⃣"},{name:"Notion",category:"Productivity",desc:"Pages, databases and workspace search",icon:"📓"},{name:"Figma",category:"Design",desc:"Design files, comments and collaboration",icon:"🎨"},{name:"Canva",category:"Design",desc:"Designs and visual content",icon:"🖌️"},{name:"Linear",category:"Project management",desc:"Issues, projects and roadmaps",icon:"📐"},{name:"Jira",category:"Project management",desc:"Issues, boards and sprint tracking",icon:"🔷"},{name:"Confluence",category:"Productivity",desc:"Team knowledge and documentation",icon:"📚"},{name:"Asana",category:"Project management",desc:"Tasks, projects and team workflows",icon:"🟠"},{name:"Trello",category:"Project management",desc:"Boards, lists and cards",icon:"🗃️"},{name:"Dropbox",category:"Storage",desc:"Search and access cloud files",icon:"📦"},{name:"Box",category:"Storage",desc:"Enterprise content and files",icon:"🗄️"},{name:"Airtable",category:"Data",desc:"Tables, records and workflows",icon:"🧮"},{name:"HubSpot",category:"CRM",desc:"Contacts, companies and deals",icon:"🟠"},{name:"Salesforce",category:"CRM",desc:"CRM records and sales workflows",icon:"☁️"},{name:"Zapier",category:"Automation",desc:"Trigger external workflows and automations",icon:"⚡"},{name:"Vercel",category:"Development",desc:"Deployments, projects and logs",icon:"▲"},{name:"Supabase",category:"Development",desc:"Database, authentication and storage",icon:"🟩"},{name:"Booking.com",category:"Travel",desc:"Stays and travel planning",icon:"🛏️"},{name:"Skyscanner",category:"Travel",desc:"Flight search and price comparison",icon:"✈️"},{name:"Custom MCP server",category:"Developer tools",desc:"Connect another compatible MCP service",icon:"🔌"}
      ].filter(app=>[app.name,app.category,app.desc].join(" ").toLowerCase().includes(appSearch.toLowerCase())).map(app=><div className="pluginRow" key={app.name}><span><strong>{app.icon} {app.name}</strong><small>{app.category} · {app.desc}</small></span><span className="settingPill">Coming soon</span></div>)}</div>
      <p className="keyNotice"><Shield size={14}/> Only Google and GitHub have active OAuth adapters in this build. Other entries are clearly marked as not yet connected; they do not pretend to work.</p></>}{settingsTab==="data" && <><h3>Data controls</h3><p className="settingsIntro">Manage local chat data and privacy.</p><div className="settingRow"><span><strong>API key storage</strong><small>Browser localStorage on this device</small></span><span className="settingPill">Enabled</span></div><div className="settingRow"><span><strong>Cloud chat sync</strong><small>Account and database are not configured</small></span><span className="settingPill">Unavailable</span></div></>}{settingsTab==="security" && <><h3>Security</h3><p className="settingsIntro">Workspace security controls.</p><div className="settingRow"><span><strong>Account sign-in</strong><small>User authentication</small></span><span className="settingPill">Coming soon</span></div><div className="settingRow"><span><strong>Session management</strong><small>Manage signed-in devices</small></span><span className="settingPill">Coming soon</span></div></>}{settingsTab==="notifications" && <><h3>Notifications</h3><p className="settingsIntro">Notification preferences.</p><div className="settingRow"><span><strong>Browser notifications</strong><small>Long-task completion alerts</small></span><span className="settingPill">Coming soon</span></div></>}</div></div><button className="saveSettings" onClick={() => setSettings(false)}>Done</button></section></div>}
  </main>;
}