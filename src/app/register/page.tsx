import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { currentUser } from "@/lib/auth";
import { currentMember, membersEnabled } from "@/lib/members";
import { ready } from "@/lib/db";
export const dynamic = "force-dynamic";
export const metadata = { title: "Create an account", robots: { index: false } };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) { await ready();
  const sp = await searchParams, next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "";
  if (await currentUser()) redirect("/admin");
  if (await currentMember()) redirect(next && !next.startsWith("/admin") ? next : "/");
  return (
    <main className="wrap narrow authbox">
      <h1 className="title">Create an account</h1>
      <p className="lead">Keep your purchases in one place and check out faster.</p>
      {membersEnabled() ? <AuthForm mode="register" next={next} needsKey={false} /> : <p className="err" role="alert">Sign-ups are not available yet. Please check back soon.</p>}
    </main>
  );
}
