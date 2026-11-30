import { SETUP_KEY } from "@/lib/env";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE, checkPw, currentUser, hashPw, ipOf, limited } from "@/lib/auth";
import { OWNER_EMAIL, createSession, endSession, findUser, log, ownerHasPassword, setOwnerPassword, ready, type User } from "@/lib/db";
import { MEMBER_COOKIE, createMember, currentMember, endMemberSession, memberByEmail, membersEnabled, newMemberSession, removeMember, type Member } from "@/lib/members";
import { baseUrl } from "@/lib/pay";

const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });
// checkPw only reads hash and salt, so a member row can use the same check as the owner.
const asUser = (m: Member) => ({ id: m.id, username: m.name, email: m.email, hash: m.hash, salt: m.salt, role: "user", bio: "", createdAt: m.createdAt }) as User;

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) { await ready();
  const { action } = await params, jar = await cookies();
  const secure = baseUrl(req).startsWith("https"), opts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 30 * 86400, secure };

  if (action === "logout") {
    const t = jar.get(COOKIE)?.value; if (t) endSession(t); jar.delete(COOKIE);
    const m = jar.get(MEMBER_COOKIE)?.value; if (m) await endMemberSession(m).catch(() => {}); jar.delete(MEMBER_COOKIE);
    return NextResponse.json({ ok: true });
  }
  const b = await req.json().catch(() => ({}));
  const startOwner = (u: User) => { jar.set(COOKIE, createSession(u.id), opts); log("login", "Owner signed in"); };
  const startMember = async (m: Member) => { jar.set(MEMBER_COOKIE, await newMemberSession(m.id), opts); };

  if (action === "login") {
    if (limited(`login:${ipOf(req)}`, 8, 10 * 60e3)) return err("Too many attempts. Wait ten minutes and try again.", 429);
    const email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
    if (email === OWNER_EMAIL()) { // the owner signs in with the same form, then lands in the admin panel
      const u = findUser(email);
      if (!u || !checkPw(pw, u)) return err("Wrong email or password.", 401);
      startOwner(u); return NextResponse.json({ ok: true, owner: true });
    }
    const m = await memberByEmail(email);
    if (!m || !checkPw(pw, asUser(m))) { if (!m) hashPw(pw); return err("Wrong email or password.", 401); }
    await startMember(m); return NextResponse.json({ ok: true, owner: false });
  }
  if (action === "register") {
    if (!membersEnabled()) return err("Sign-ups are not available yet. The site owner still has to connect the database.", 503);
    if (limited(`register:${ipOf(req)}`, 6, 10 * 60e3)) return err("Too many attempts. Wait ten minutes and try again.", 429);
    if (String(b.website || "")) return NextResponse.json({ ok: true, owner: false }); // hidden field that only bots fill in
    const name = String(b.name || "").trim().replace(/\s+/g, " "), email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
    if (!/^[\p{L}\p{N} _.'-]{2,40}$/u.test(name)) return err("Enter your name, 2 to 40 characters.");
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 120) return err("Enter a valid email address.");
    if (pw.length < 8 || pw.length > 200) return err("Password must be at least 8 characters.");
    if (email === OWNER_EMAIL()) return err("That email belongs to the site owner. Use Log in instead.", 409);
    const { hash, salt } = hashPw(pw), m = await createMember(name, email, hash, salt);
    if (!m) return err("An account with this email already exists. Log in instead.", 409);
    await startMember(m); log("signup", `New member: ${name} (${email})`); return NextResponse.json({ ok: true, owner: false });
  }
  if (action === "delete-account") {
    const m = await currentMember(); if (!m) return err("Log in first.", 401);
    if (!checkPw(String(b.password || ""), asUser(m))) return err("Password is wrong.", 403);
    await removeMember(m.id); jar.delete(MEMBER_COOKIE); log("signup", `Member deleted their account: ${m.email}`); return NextResponse.json({ ok: true });
  }
  if (action === "setup") { // first run only: the owner email chooses a password
    if (ownerHasPassword()) return err("The owner account is already set up. Log in instead.", 409);
    if (limited(`setup:${ipOf(req)}`, 8, 10 * 60e3)) return err("Too many attempts. Wait ten minutes and try again.", 429);
    const key = SETUP_KEY;
    if (process.env.NODE_ENV === "production" && !key) return err("Set SETUP_KEY in the server environment before creating the owner account.", 403);
    if (key && String(b.key || "") !== key) return err("The setup key is wrong.", 403);
    if (String(b.email || "").trim().toLowerCase() !== OWNER_EMAIL()) return err("Use the owner email address.", 403);
    const pw = String(b.password || ""); if (pw.length < 10) return err("Password must be at least 10 characters.");
    const { hash, salt } = hashPw(pw), u = setOwnerPassword(hash, salt); startOwner(u); return NextResponse.json({ ok: true, owner: true });
  }
  if (action === "password") {
    const u = await currentUser(); if (!u) return err("Log in first.", 401);
    if (!checkPw(String(b.current || ""), u)) return err("Current password is wrong.", 403);
    const pw = String(b.next || ""); if (pw.length < 10) return err("New password must be at least 10 characters.");
    const { hash, salt } = hashPw(pw), o = setOwnerPassword(hash, salt); startOwner(o); log("settings", "Owner password changed");
    return NextResponse.json({ ok: true, owner: true });
  }
  return err("Unknown action", 404);
}
