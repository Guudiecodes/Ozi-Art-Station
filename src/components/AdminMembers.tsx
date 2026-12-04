"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Row = { id: string; username: string; email: string; createdAt: number; orders: number };
export function MembersTable({ rows }: { rows: Row[] }) {
  const r = useRouter(), [msg, setMsg] = useState("");
  const del = async (m: Row) => {
    if (!confirm(`Remove ${m.email}? Their orders and downloads stay in Orders.`)) return;
    const res = await fetch(`/api/admin/members?id=${encodeURIComponent(m.id)}`, { method: "DELETE" });
    if (res.ok) r.refresh(); else setMsg((await res.json().catch(() => ({}))).error || "Could not remove this member.");
  };
  if (!rows.length) return <p className="mutedp">No one has created an account yet.</p>;
  return (<>
    {msg && <p className="err" role="alert">{msg}</p>}
    <div className="tablewrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Paid orders</th><th /></tr></thead><tbody>
      {rows.map((m) => <tr key={m.id}><td>{m.username}</td><td>{m.email}</td><td>{new Date(m.createdAt).toLocaleDateString("en")}</td><td>{m.orders}</td><td><button className="linkbtn" onClick={() => del(m)}>Remove</button></td></tr>)}
    </tbody></table></div>
  </>);
}
