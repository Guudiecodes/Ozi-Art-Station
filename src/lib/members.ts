// Member accounts for visitors. They live in their own storage (two Neon tables, or data/members.json on a PC),
// completely apart from the owner account and the shop data, so a sign-up can never touch orders or settings
// and a member can never hold an owner session.
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { DATA_DIR, DB_URL, ON_VERCEL } from "./env";

export const MEMBER_COOKIE = "mh_member";
export type Member = { id: string; name: string; email: string; hash: string; salt: string; createdAt: number };
// On Vercel without a database the disk is wiped between requests, so sign-ups would vanish. Refuse them instead.
export const membersEnabled = () => !!DB_URL || !ON_VERCEL;

type Q = (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]>;
let qP: Promise<Q> | null = null, ensured = false;
const q = () => (qP ??= import("@neondatabase/serverless").then((m) => { if (process.env.NEON_FETCH_ENDPOINT) m.neonConfig.fetchEndpoint = process.env.NEON_FETCH_ENDPOINT; return m.neon(DB_URL) as unknown as Q; }));
async function db() {
  const s = await q();
  if (!ensured) {
    await s`create table if not exists arzzet_members (id text primary key, email text not null unique, name text not null, hash text not null, salt text not null, created_at bigint not null)`;
    await s`create table if not exists arzzet_member_sessions (token text primary key, member_id text not null, expires bigint not null)`;
    ensured = true;
  }
  return s;
}
const row = (r: Record<string, unknown>): Member => ({ id: String(r.id), name: String(r.name), email: String(r.email), hash: String(r.hash ?? ""), salt: String(r.salt ?? ""), createdAt: Number(r.created_at) });

// Disk mode, for running on your own PC.
type Store = { members: Member[]; sessions: { token: string; memberId: string; expires: number }[] };
const FILE = path.join(DATA_DIR, "members.json");
const readStore = (): Store => { try { const j = JSON.parse(fs.readFileSync(FILE, "utf8")); return { members: j.members || [], sessions: j.sessions || [] }; } catch { return { members: [], sessions: [] }; } };
const writeStore = (s: Store) => { fs.mkdirSync(DATA_DIR, { recursive: true }); const tmp = FILE + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(s)); fs.renameSync(tmp, FILE); };
const id = () => crypto.randomBytes(8).toString("hex");

/** Returns null when the email is already registered. */
export async function createMember(name: string, email: string, hash: string, salt: string): Promise<Member | null> {
  const m: Member = { id: id(), name, email, hash, salt, createdAt: Date.now() };
  if (DB_URL) {
    const s = await db();
    const r = await s`insert into arzzet_members (id, email, name, hash, salt, created_at) values (${m.id}, ${m.email}, ${m.name}, ${m.hash}, ${m.salt}, ${m.createdAt}) on conflict (email) do nothing returning id`;
    return r.length ? m : null;
  }
  const st = readStore(); if (st.members.some((x) => x.email === email)) return null;
  st.members.push(m); writeStore(st); return m;
}
export async function memberByEmail(email: string): Promise<Member | undefined> {
  if (DB_URL) { const s = await db(), r = await s`select * from arzzet_members where email = ${email}`; return r[0] ? row(r[0]) : undefined; }
  return readStore().members.find((x) => x.email === email);
}
export async function listMembers(limit = 500): Promise<Member[]> {
  if (DB_URL) { const s = await db(), r = await s`select * from arzzet_members order by created_at desc limit ${limit}`; return r.map(row); }
  return readStore().members.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
}
export async function newMemberSession(memberId: string): Promise<string> {
  const token = crypto.randomBytes(24).toString("hex"), expires = Date.now() + 30 * 864e5;
  if (DB_URL) { const s = await db(); await s`delete from arzzet_member_sessions where expires < ${Date.now()}`; await s`insert into arzzet_member_sessions (token, member_id, expires) values (${token}, ${memberId}, ${expires})`; return token; }
  const st = readStore(); st.sessions = st.sessions.filter((x) => x.expires > Date.now()); st.sessions.push({ token, memberId, expires }); writeStore(st); return token;
}
export async function sessionMember(token?: string): Promise<Member | undefined> {
  if (!token) return undefined;
  if (DB_URL) { const s = await db(), r = await s`select m.* from arzzet_member_sessions s join arzzet_members m on m.id = s.member_id where s.token = ${token} and s.expires > ${Date.now()}`; return r[0] ? row(r[0]) : undefined; }
  const st = readStore(), se = st.sessions.find((x) => x.token === token && x.expires > Date.now());
  return se ? st.members.find((x) => x.id === se.memberId) : undefined;
}
export async function endMemberSession(token: string) {
  if (DB_URL) { const s = await db(); await s`delete from arzzet_member_sessions where token = ${token}`; return; }
  const st = readStore(); st.sessions = st.sessions.filter((x) => x.token !== token); writeStore(st);
}
export async function removeMember(memberId: string) {
  if (DB_URL) { const s = await db(); await s`delete from arzzet_member_sessions where member_id = ${memberId}`; await s`delete from arzzet_members where id = ${memberId}`; return; }
  const st = readStore(); st.sessions = st.sessions.filter((x) => x.memberId !== memberId); st.members = st.members.filter((x) => x.id !== memberId); writeStore(st);
}
/** The signed-in member for this request, if any. Never an owner. */
export async function currentMember(): Promise<Member | undefined> {
  const t = (await cookies()).get(MEMBER_COOKIE)?.value;
  if (!t) return undefined;
  try { return await sessionMember(t); } catch (e) { console.error("Arzzet: could not check the member session", e); return undefined; }
}
