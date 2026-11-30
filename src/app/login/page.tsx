import Link from "next/link";
import { redirect } from "next/navigation";
import { SETUP_KEY } from "@/lib/env";
import AuthForm from "@/components/AuthForm";
import { currentUser } from "@/lib/auth";
import { currentMember } from "@/lib/members";
import { ownerHasPassword, ready } from "@/lib/db";
export const dynamic = "force-dynamic";
export const metadata = { title: "Log in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; setup?: string }> }) { await ready();
  const sp = await searchParams, next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "";
  if (await currentUser()) redirect(next || "/admin");
  if (await currentMember()) redirect(next && !next.startsWith("/admin") ? next : "/");
  const needSetup = !ownerHasPassword(), setup = needSetup && sp.setup === "1";
  return (
    <main className="wrap narrow authbox">
      <h1 className="title">{setup ? "Set up the owner account" : "Log in"}</h1>
      <p className="lead">{setup ? "First run. Enter the owner email and choose a password. Only this email can ever become the owner." : "Welcome back. The site owner logs in here too."}</p>
      <AuthForm mode={setup ? "setup" : "login"} next={next} needsKey={!!SETUP_KEY || process.env.NODE_ENV === "production"} />
      {needSetup && !setup && <p className="mutedp small">Site owner? <Link href={`/login?setup=1${next ? `&next=${encodeURIComponent(next)}` : ""}`}>Set up the owner account</Link>.</p>}
    </main>
  );
}
