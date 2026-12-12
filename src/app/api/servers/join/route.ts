import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Nicht eingeloggt." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const inviteCode = typeof body?.inviteCode === "string" ? body.inviteCode.trim() : "";
  if (!inviteCode) {
    return NextResponse.json({ error: "Einladungscode erforderlich." }, { status: 400 });
  }

  const server = await db.server.findUnique({ where: { inviteCode } });
  if (!server) {
    return NextResponse.json({ error: "Kein Server mit diesem Code gefunden." }, { status: 404 });
  }

  await db.membership.upsert({
    where: { userId_serverId: { userId, serverId: server.id } },
    create: { userId, serverId: server.id },
    update: {},
  });

  return NextResponse.json({
    id: server.id,
    name: server.name,
    inviteCode: server.inviteCode,
  });
}
