"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, LoaderCircle, Mail, LockKeyhole, Sparkles } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type View = "login" | "signup" | "forgot" | "reset";

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [view, setView] = useState<View>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (params.get("mode") === "reset") setView("reset");
    if (params.get("error") === "auth_callback") setError("Inloggningen kunde inte slutföras. Försök igen.");
  }, [params]);

  const configured = isSupabaseConfigured();

  async function signInWithGoogle() {
    setError(""); setNotice("");
    if (!configured) { setError("Google-inloggning är inte ansluten ännu. Supabase måste konfigureras först."); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` }
      });
      if (error) throw error;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google-inloggningen misslyckades.");
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice("");
    if (!configured) { setError("Inloggningen är inte aktiverad ännu. Supabase-inställningar saknas."); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      if (view === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/");
        router.refresh();
      } else if (view === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
        });
        if (error) throw error;
        if (data.session) { router.replace("/"); router.refresh(); }
        else setNotice("Kontot är skapat! Kontrollera din e-post och bekräfta adressen innan du loggar in.");
      } else if (view === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/login?mode=reset`
        });
        if (error) throw error;
        setNotice("Vi har skickat en länk för att återställa lösenordet till din e-post.");
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setNotice("Lösenordet är uppdaterat. Du är inloggad.");
        router.replace("/");
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Något gick fel. Försök igen.");
    } finally { setBusy(false); }
  }

  const title = view === "login" ? "Välkommen tillbaka" : view === "signup" ? "Skapa ditt konto" : view === "forgot" ? "Återställ lösenord" : "Välj nytt lösenord";

  return <main className="authPage">
    <div className="authTop"><Link href="/" className="authBack"><ArrowLeft size={17}/> Tillbaka till MultiAI</Link><span className="authSecure"><LockKeyhole size={13}/> Säker inloggning</span></div>
    <section className="authCard">
      <div className="authBrand"><div className="authLogo"><Sparkles size={19}/></div><span>MultiAI</span></div>
      <h1>{title}</h1>
      <p className="authSubtitle">{view === "login" ? "Logga in för att fortsätta till din arbetsyta." : view === "signup" ? "Skapa ett konto och samla dina AI-konversationer." : view === "forgot" ? "Vi skickar en återställningslänk till din e-post." : "Ange ett nytt lösenord för ditt konto."}</p>

      {(view === "login" || view === "signup") && <button className="googleAuthButton" onClick={signInWithGoogle} disabled={busy}>
        <span className="googleG">G</span> Fortsätt med Google
      </button>}
      {(view === "login" || view === "signup") && <div className="authDivider"><span/>eller fortsätt med e-post<span/></div>}

      <form className="authForm" onSubmit={submit}>
        {view !== "reset" && <label>E-postadress<div className="authInputWrap"><Mail size={17}/><input type="email" autoComplete="email" placeholder="du@exempel.se" value={email} onChange={e => setEmail(e.target.value)} required/></div></label>}
        {view !== "forgot" && <label>Lösenord<div className="authInputWrap"><LockKeyhole size={17}/><input type={showPassword ? "text" : "password"} autoComplete={view === "signup" ? "new-password" : "current-password"} placeholder="Minst 8 tecken" value={password} onChange={e => setPassword(e.target.value)} minLength={8} required/><button type="button" className="passwordToggle" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Dölj lösenord" : "Visa lösenord"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>}
        {error && <div className="authError" role="alert">{error}</div>}
        {notice && <div className="authNotice" role="status">{notice}</div>}
        <button className="authSubmit" type="submit" disabled={busy || !configured}>{busy ? <><LoaderCircle className="spin" size={17}/> Vänta...</> : view === "login" ? "Logga in" : view === "signup" ? "Skapa konto" : view === "forgot" ? "Skicka återställningslänk" : "Spara nytt lösenord"}</button>
      </form>

      {view === "login" && <div className="authLinks"><button onClick={() => {setView("forgot");setError("");setNotice("");}}>Glömt lösenord?</button><span>Inget konto? <button onClick={() => {setView("signup");setError("");setNotice("");}}>Skapa konto</button></span></div>}
      {view === "signup" && <p className="authSwitch">Har du redan ett konto? <button onClick={() => {setView("login");setError("");setNotice("");}}>Logga in</button></p>}
      {(view === "forgot" || view === "reset") && <p className="authSwitch"><button onClick={() => {setView("login");setError("");setNotice("");}}>Tillbaka till inloggning</button></p>}
      {!configured && <div className="authSetupNotice"><strong>Inloggningen väntar på anslutning</strong><span>Supabase URL och publishable key måste läggas till i miljövariablerna. Google måste även aktiveras som OAuth-leverantör i Supabase.</span></div>}
    </section>
    <p className="authFoot">Genom att fortsätta godkänner du MultiAI:s användarvillkor och integritetspolicy.</p>
  </main>;
}

export default function LoginPage() {
  return <Suspense fallback={<main className="authPage"><div className="authCard">Laddar inloggning...</div></main>}><LoginContent/></Suspense>;
}
