"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, AudioLines, Check, ChevronDown, CirclePlus, Copy, Ellipsis, Menu, MessageSquare, Paperclip, Plus, Search, Settings2, Sparkles, SquarePen, Users, X } from "lucide-react";

type Mode = "compare" | "team";
type Model = "OpenAI" | "Gemini" | "Claude";
type Message = { role: "user" | "assistant"; text: string; answers?: { model: string; text: string }[] };

const modelMeta: Record<Model, { sub: string; color: string }> = {
  OpenAI: { sub: "GPT-4.1", color: "#10a37f" },
  Gemini: { sub: "Gemini 2.5 Flash", color: "#4285f4" },
  Claude: { sub: "Claude Sonnet", color: "#d97757" }
};

export default function Home() {
  const [mode, setMode] = useState<Mode>("compare");
  const [models, setModels] = useState<Model[]>(["OpenAI", "Gemini", "Claude"]);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [error, setError] = useState("");
  const [chatTitle, setChatTitle] = useState("New chat");

  const toggleModel = (m: Model) => setModels(old => old.includes(m) ? old.filter(x => x !== m) : [...old, m]);
  const send = async () => {
    const text = prompt.trim();
    if (!text || busy || models.length === 0) return;
    setPrompt("");
    setError("");
    setChatTitle(text.length > 32 ? text.slice(0, 32) + "…" : text);
    setMessages(old => [...old, { role: "user", text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: text, mode, models }) });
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
      <div className="sideTop"><div className="brand"><div className="brandMark"><Sparkles size={17}/></div><span>multi<span className="brandAccent">ai</span></span></div><button className="iconBtn" onClick={() => setSidebar(false)} aria-label="Close sidebar"><Menu size={19}/></button></div>
      <button className="sideAction active" onClick={() => { setMessages([]); setChatTitle("New chat"); setError(""); }}><SquarePen size={17}/> New chat <span className="shortcut">⌘ K</span></button>
      <button className="sideAction"><Search size={17}/> Search chats</button>
      <div className="sideLabel">WORKSPACE</div>
      <button className="sideAction"><Users size={17}/> AI team</button>
      <button className="sideAction"><Settings2 size={17}/> Models & settings</button>
      <div className="sideLabel recentLabel">RECENTS</div>
      {messages.length > 0 && <button className="historyItem"><MessageSquare size={15}/><span>{chatTitle}</span></button>}
      <div className="sideBottom"><div className="profile"><div className="avatar">H</div><div><strong>My workspace</strong><small>Personal plan</small></div><Ellipsis size={18}/></div></div>
    </aside>}
    <section className="main">
      <header className="topbar">
        <div className="topLeft">{!sidebar && <button className="iconBtn" onClick={() => setSidebar(true)}><Menu size={19}/></button>}<button className="modelTrigger" onClick={() => setMenu(!menu)}>MultiAI <ChevronDown size={15}/></button>{menu && <div className="dropdown"><div className="dropTitle">Choose AI models</div>{(["OpenAI","Gemini","Claude"] as Model[]).map(m => <button key={m} className="modelOption" onClick={() => toggleModel(m)}><span className="modelDot" style={{background:modelMeta[m].color}}/>{m}<small>{modelMeta[m].sub}</small>{models.includes(m) && <Check size={16}/>}</button>)}<div className="dropHint">Select one or more models</div></div>}</div>
        <div className="topRight"><span className="statusDot"/> <span>Multi-model workspace</span></div>
      </header>

      <div className="conversation">
        {messages.length === 0 ? <div className="welcome">
          <div className="welcomeIcon"><Sparkles size={23}/></div>
          <h1>One chat. <span>Every mind.</span></h1>
          <p>Bring your favourite AI models together.<br/>Compare their thinking or let them collaborate.</p>
          <div className="modeSwitch"><button className={mode === "compare" ? "selected" : ""} onClick={() => setMode("compare")}><MessageSquare size={16}/> Compare</button><button className={mode === "team" ? "selected" : ""} onClick={() => setMode("team")}><Users size={16}/> AI team</button></div>
          <div className="suggestions">{suggestions.map(([icon,title,body]) => <button className="suggestion" key={title} onClick={() => setPrompt(body)}><span>{icon}</span><strong>{title}</strong><ArrowDown size={15}/></button>)}</div>
        </div> : <div className="thread">{messages.map((m,i) => <div className={m.role === "user" ? "userMessage" : "assistantMessage"} key={i}>{m.role === "user" ? <><div className="userBubble">{m.text}</div></> : <><div className="assistantHead"><div className="brandMini"><Sparkles size={13}/></div><strong>{mode === "team" ? "AI team synthesis" : "Model responses"}</strong></div>{m.answers?.length ? <div className={mode === "team" ? "teamAnswer" : "answerGrid"}>{m.answers.map(a => <article className="answerCard" key={a.model}><div className="answerHead"><span className="modelDot" style={{background:modelMeta[a.model as Model]?.color || "#888"}}/><strong>{a.model}</strong><button className="iconBtn tiny" onClick={() => navigator.clipboard?.writeText(a.text)}><Copy size={14}/></button></div><p>{a.text}</p></article>)}</div> : <p className="plainAnswer">{m.text}</p>}</>}</div>)}{busy && <div className="loading"><span/><span/><span/> Asking your models…</div>}</div>}
      </div>
      <div className="composerWrap">
        <div className="composer">
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Message MultiAI…" rows={1}/>
          <div className="composerBottom"><div className="composerTools"><button className="toolBtn" title="Attach file (coming soon)"><Paperclip size={17}/></button><button className="toolBtn" title="Add model" onClick={() => setMenu(true)}><CirclePlus size={17}/><span>Add model</span></button><span className="toolDivider"/><span className="selectedModels">{models.length} models selected</span></div><div className="sendTools"><button className="toolBtn voiceBtn" title="Voice (coming soon)"><AudioLines size={17}/></button><button className="sendBtn" onClick={send} disabled={!prompt.trim() || busy || models.length === 0} aria-label="Send"><ArrowUp size={18}/></button></div></div>
        </div>
        {error && <div className="errorText">{error}</div>}
        <div className="disclaimer">MultiAI can make mistakes. Check important information. API usage may incur provider charges.</div>
      </div>
    </section>
  </main>;
}