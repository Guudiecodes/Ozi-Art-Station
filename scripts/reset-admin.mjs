// Clears the admin password so the admin can create it again from the Create account tab.
// Works on a local data/db.json and on Neon. Run:  node scripts/reset-admin.mjs
import fs from "fs";
import path from "path";
const env = {}; for (const f of [".env.local", ".env"]) { try { for (const l of fs.readFileSync(f, "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in env)) env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch {} }
const get = (k) => process.env[k] || env[k] || "";
const admin = (get("ADMIN_EMAIL") || get("OWNER_EMAIL") || "edehzioma@gmail.com").trim().toLowerCase();
const url = get("DATABASE_URL") || get("POSTGRES_URL") || get("NEON_DATABASE_URL");
const wipe = (db) => { const keep = []; let n = 0; for (const u of db.users || []) { if ((u.email || "").toLowerCase() === admin) { n++; continue; } keep.push(u); } db.users = keep; db.sessions = (db.sessions || []).filter((s) => keep.some((u) => u.id === s.userId)); return n; };
if (url) {
  const { neon } = await import("@neondatabase/serverless"); const q = neon(url);
  const rows = await q`select doc from arzzet_kv where id = 'state'`;
  if (!rows.length) { console.log("No data in the database yet. Nothing to reset."); process.exit(0); }
  const doc = rows[0].doc, n = wipe(doc);
  await q`update arzzet_kv set doc = ${JSON.stringify(doc)}::jsonb, updated_at = now() where id = 'state'`;
  console.log(n ? `Done. Open /login, choose Create account, and use ${admin} with a new password.` : "No admin account existed. Create it from /login.");
} else {
  const f = path.join(process.cwd(), "data", "db.json");
  if (!fs.existsSync(f)) { console.log("No data/db.json found. Nothing to reset."); process.exit(0); }
  const doc = JSON.parse(fs.readFileSync(f, "utf8")), n = wipe(doc); fs.writeFileSync(f, JSON.stringify(doc, null, 2));
  console.log(n ? `Done. Open /login, choose Create account, and use ${admin} with a new password.` : "No admin account existed. Create it from /login.");
}
