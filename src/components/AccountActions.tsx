"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AccountActions() {
  const r = useRouter(), [open, setOpen] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); r.push("/"); r.refresh(); };
  const del = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch("/api/auth/delete-account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { r.push("/"); r.refresh(); } else { setErr(j.error || "Could not delete the account."); setBusy(false); }
  };
  return (
    <div className="form">
      <div className="row"><button className="btn" onClick={logout}>Log out</button>{!open && <button className="btnline" onClick={() => setOpen(true)}>Delete my account</button>}</div>
      {open && (
        <form onSubmit={del} className="form">
          <p className="mutedp small">This removes your account. Your past order links keep working. Enter your password to confirm.</p>
          <input name="password" type="password" placeholder="Password" autoComplete="current-password" required />
          {err && <p className="err" role="alert">{err}</p>}
          <div className="row"><button className="btn" disabled={busy}>{busy ? "Deleting..." : "Delete account"}</button><button type="button" className="btnline" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}
    </div>
  );
}
