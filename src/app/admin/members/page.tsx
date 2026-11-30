import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { listMembers } from "@/lib/members";
import { ready } from "@/lib/db";
export const dynamic = "force-dynamic";

export default async function Members() { await ready();
  if (!(await currentUser())) redirect("/login?next=/admin/members");
  const list = await listMembers();
  return (<>
    <h1 className="ah">Members</h1>
    <p className="mutedp">{list.length} {list.length === 1 ? "person has" : "people have"} created an account. Members can buy, keep their order links in one place, and delete their own account.</p>
    {!list.length ? <p className="empty">No sign-ups yet.</p> : (
      <div className="tablewrap"><table className="tbl"><thead><tr><th>Name</th><th>Email</th><th>Joined</th></tr></thead><tbody>
        {list.map((m) => <tr key={m.id}><td>{m.name}</td><td>{m.email}</td><td>{new Date(m.createdAt).toLocaleDateString("en", { dateStyle: "medium" })}</td></tr>)}
      </tbody></table></div>
    )}
  </>);
}
