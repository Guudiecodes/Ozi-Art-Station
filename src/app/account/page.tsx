import Link from "next/link";
import { redirect } from "next/navigation";
import AccountActions from "@/components/AccountActions";
import { currentUser } from "@/lib/auth";
import { currentMember } from "@/lib/members";
import { listOrders, ready } from "@/lib/db";
import { money } from "@/lib/lists";
export const dynamic = "force-dynamic";
export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() { await ready();
  const m = await currentMember();
  if (!m) redirect((await currentUser()) ? "/admin" : "/login?next=/account");
  const orders = listOrders().filter((o) => o.memberId === m.id).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <main className="wrap narrow pagetop">
      <h1 className="title">My account</h1>
      <dl className="facts order"><dt>Name</dt><dd>{m.name}</dd><dt>Email</dt><dd>{m.email}</dd><dt>Joined</dt><dd>{new Date(m.createdAt).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}</dd></dl>
      <h2 style={{ marginTop: 36 }}>Purchases</h2>
      {!orders.length ? <p className="mutedp">Nothing yet. Orders you place while signed in show up here with their download links.</p> : (
        <div className="tablewrap"><table className="tbl"><tbody>{orders.map((o) => (
          <tr key={o.id}>
            <td><strong>{o.assetTitle}</strong><br /><span className="mutedp small">{new Date(o.createdAt).toLocaleDateString("en", { dateStyle: "medium" })}</span></td>
            <td>{money(o.amount, o.currency)}<br /><small className={`st ${o.status}`}>{o.status}</small></td>
            <td><Link className="btnline" href={`/order/${o.token}`}>{o.status === "paid" ? "Download" : "View"}</Link></td>
          </tr>))}</tbody></table></div>
      )}
      <h2 style={{ marginTop: 36 }}>Account</h2>
      <AccountActions />
    </main>
  );
}
