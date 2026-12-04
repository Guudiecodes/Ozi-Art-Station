import { MembersTable } from "@/components/AdminMembers";
import { listMembers, ready } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Members() { await ready();
  return (<><h1 className="ah">Members</h1><p className="mutedp">People who created an account on the site. They can see their own purchases and nothing else.</p><MembersTable rows={listMembers()} /></>);
}
