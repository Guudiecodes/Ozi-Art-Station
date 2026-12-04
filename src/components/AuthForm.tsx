"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

// One form for signing in and creating an account.
export default function AuthForm({ initial, next }: { initial: "login" | "signup"; next: string }) {
  const r = useRouter(), [mode, setMode] = useState(initial), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  const signup = mode === "signup";
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setErr("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { r.push(j.admin && next === "/account" ? "/admin" : next); r.refresh(); return; }
      setErr(j.error || "Something went wrong. Try again.");
    } catch { setErr("Could not reach the server. Check your connection and try again."); }
    setBusy(false);
  };
  return (
    <>
      <div className="seg authtabs" role="tablist" aria-label="Sign in or create an account">
        <button type="button" role="tab" aria-selected={!signup} className={!signup ? "cur" : ""} onClick={() => { setMode("login"); setErr(""); }}>Sign in</button>
        <button type="button" role="tab" aria-selected={signup} className={signup ? "cur" : ""} onClick={() => { setMode("signup"); setErr(""); }}>Create account</button>
      </div>
      <form onSubmit={submit} className="form" key={mode}>
        {signup && <input name="name" placeholder="Your name (optional)" autoComplete="name" maxLength={30} />}
        <input name="email" type="email" placeholder="Email" autoComplete="email" required />
        <div className="pwrow">
          <input name="password" type={show ? "text" : "password"} placeholder={signup ? "Choose a password (10+ characters)" : "Password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 10 : undefined} required />
          <button type="button" className="linkbtn" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait..." : signup ? "Create account" : "Sign in"}</button>
      </form>
    </>
  );
}
