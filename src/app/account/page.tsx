import Link from "next/link";
import { redirect } from "next/navigation";
import AccountPanel from "@/components/AccountPanel";
import { currentMember } from "@/lib/auth";
import { ordersForEmail, ready } from "@/lib/db";
import { money } from "@/lib/lists";
export const dynamic = "force-dynamic";
export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() { await ready();
  const u = await currentMember(); if (!u) redirect("/login?next=/account");
  const orders = ordersForEmail(u.email);
  return (
    <main className="wrap narrow pagetop">
      <h1 className="title">My account</h1>
      <p className="lead">{u.email}</p>
      {u.role === "admin" && <p><Link className="btn" href="/admin">Open the admin panel</Link></p>}
      <section className="card2">
        <h3>My purchases</h3>
        {!orders.length ? <p className="mutedp">You have not bought anything yet. <Link href="/explore"><u>Browse the library</u></Link></p> : orders.map((o) => (
          <p key={o.id} className="line"><span>{o.assetTitle}<br /><small className="mutedp">{new Date(o.createdAt).toLocaleDateString("en")} · {money(o.amount, o.currency)} · {o.status}</small></span>
            {o.status === "paid" ? <Link className="btnline" href={`/order/${o.token}`}>Download</Link> : o.status === "pending" ? <Link className="btnline" href={`/order/${o.token}`}>Check payment</Link> : <span />}</p>
        ))}
      </section>
      <AccountPanel />
    </main>
  );
}
