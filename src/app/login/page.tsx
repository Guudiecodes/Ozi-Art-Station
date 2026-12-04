import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { currentMember } from "@/lib/auth";
import { ready } from "@/lib/db";
export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) { await ready();
  const sp = await searchParams, next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/account";
  const u = await currentMember(); if (u) redirect(u.role === "admin" && next === "/account" ? "/admin" : next);
  return (
    <main className="wrap narrow authbox">
      <h1 className="title">Welcome</h1>
      <p className="lead">Sign in, or create an account to keep track of your purchases.</p>
      <AuthForm initial={sp.mode === "signup" ? "signup" : "login"} next={next} />
    </main>
  );
}
