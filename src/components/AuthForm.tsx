"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Mode = "login" | "register" | "setup";
const q = (next: string) => (next ? `?next=${encodeURIComponent(next)}` : "");

export default function AuthForm({ mode, next, needsKey }: { mode: Mode; next: string; needsKey: boolean }) {
  const r = useRouter(), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      const safe = next.startsWith("/") && !next.startsWith("//") ? next : "";
      r.push(j.owner ? safe || "/admin" : safe && !safe.startsWith("/admin") ? safe : "/"); r.refresh();
    } else { setErr(j.error || "Something went wrong. Try again."); setBusy(false); }
  };
  return (
    <>
      <form onSubmit={submit} className="form">
        {mode === "register" && <input name="name" type="text" placeholder="Your name" autoComplete="name" minLength={2} maxLength={40} required />}
        <input name="email" type="email" placeholder={mode === "setup" ? "Owner email" : "Email"} autoComplete={mode === "register" ? "email" : "username"} required />
        <input name="password" type="password" placeholder={mode === "setup" ? "Choose a password (10+ characters)" : mode === "register" ? "Choose a password (8+ characters)" : "Password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "setup" ? 10 : mode === "register" ? 8 : undefined} required />
        {mode === "setup" && needsKey && <input name="key" type="password" placeholder="Setup key from the server settings" required />}
        {mode === "register" && <input name="website" tabIndex={-1} autoComplete="off" aria-hidden style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />}
        {mode === "register" && <p className="mutedp small">By creating an account you accept the <Link href="/legal/terms" target="_blank">terms</Link> and <Link href="/legal/privacy" target="_blank">privacy policy</Link>.</p>}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Please wait..." : mode === "setup" ? "Create owner account" : mode === "register" ? "Create account" : "Log in"}</button>
      </form>
      {mode === "login" && <p className="mutedp">New here? <Link href={`/register${q(next)}`}><strong>Create an account</strong></Link></p>}
      {mode === "register" && <p className="mutedp">Already have an account? <Link href={`/login${q(next)}`}><strong>Log in</strong></Link></p>}
    </>
  );
}
