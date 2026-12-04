import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { deleteMember, listMembers, ready } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() { await ready(); if (!(await currentUser())) return NextResponse.json({ error: "Not found" }, { status: 404 }); return NextResponse.json(listMembers()); }
export async function DELETE(req: Request) { await ready();
  if (!(await currentUser())) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const id = new URL(req.url).searchParams.get("id") || "";
  return deleteMember(id) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Member not found." }, { status: 404 });
}
