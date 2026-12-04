import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE, checkPw, currentMember, hashPw, ipOf, limited } from "@/lib/auth";
import { createSession, createUser, endSession, log, ready, setPassword, userByEmail, type User } from "@/lib/db";
import { baseUrl } from "@/lib/pay";

const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });
const MIN = 10;

// One set of actions for everyone: login, signup, password, logout. Nothing here says which email is the admin.
export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) { await ready();
  const { action } = await params, jar = await cookies();
  if (action === "logout") { const t = jar.get(COOKIE)?.value; if (t) endSession(t); jar.delete(COOKIE); return NextResponse.json({ ok: true }); }
  const b = await req.json().catch(() => ({}));
  const start = (u: User) => {
    jar.set(COOKIE, createSession(u.id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 86400, secure: baseUrl(req).startsWith("https") });
    if (u.role === "admin") log("login", "Admin signed in");
  };
  const email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");

  if (action === "login") {
    if (limited(`login:${ipOf(req)}`, 10, 10 * 60e3)) return err("Too many attempts. Wait ten minutes and try again.", 429);
    const u = userByEmail(email);
    if (!u || !checkPw(pw, u)) return err("Wrong email or password.", 401);
    start(u); return NextResponse.json({ ok: true, admin: u.role === "admin" });
  }
  if (action === "signup") {
    if (limited(`signup:${ipOf(req)}`, 8, 60 * 60e3)) return err("Too many attempts. Try again later.", 429);
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) return err("Enter a valid email address.");
    if (pw.length < MIN) return err(`Password must be at least ${MIN} characters.`);
    if (pw.length > 200) return err("That password is too long.");
    if (userByEmail(email)) return err("This email already has an account. Sign in instead.", 409);
    const { hash, salt } = hashPw(pw), u = createUser(email, String(b.name || ""), hash, salt);
    start(u); return NextResponse.json({ ok: true, admin: u.role === "admin" }, { status: 201 });
  }
  if (action === "password") {
    const u = await currentMember(); if (!u) return err("Sign in first.", 401);
    if (limited(`pw:${u.id}`, 8, 10 * 60e3)) return err("Too many attempts. Wait ten minutes and try again.", 429);
    if (!checkPw(String(b.current || ""), u)) return err("Current password is wrong.", 403);
    const next = String(b.next || ""); if (next.length < MIN) return err(`New password must be at least ${MIN} characters.`);
    const { hash, salt } = hashPw(next); const nu = setPassword(u.id, hash, salt)!; start(nu);
    if (u.role === "admin") log("settings", "Admin password changed");
    return NextResponse.json({ ok: true });
  }
  return err("Unknown action", 404);
}
