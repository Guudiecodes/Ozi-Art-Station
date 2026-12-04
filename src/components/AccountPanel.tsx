"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AccountPanel() {
  const r = useRouter(), [msg, setMsg] = useState(""), [bad, setBad] = useState(false), [busy, setBusy] = useState(false);
  const change = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; setBusy(true); setMsg("");
    const f = Object.fromEntries(new FormData(form));
    const res = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }), j = await res.json().catch(() => ({}));
    setBusy(false); setBad(!res.ok); setMsg(res.ok ? "Password changed." : j.error || "Could not change the password.");
    if (res.ok) form.reset();
  };
  const out = async () => { await fetch("/api/auth/logout", { method: "POST" }); r.push("/"); r.refresh(); };
  return (
    <section className="card2">
      <h3>Change password</h3>
      <form onSubmit={change} className="form">
        <input name="current" type="password" placeholder="Current password" autoComplete="current-password" required />
        <input name="next" type="password" placeholder="New password (10+ characters)" autoComplete="new-password" minLength={10} required />
        {msg && <p className={bad ? "err" : "flash"} role="status">{msg}</p>}
        <div className="row"><button className="btn sm" disabled={busy}>{busy ? "Saving..." : "Change password"}</button><button type="button" className="btnline" onClick={out}>Sign out</button></div>
      </form>
    </section>
  );
}
