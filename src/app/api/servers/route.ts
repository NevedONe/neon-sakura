import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Nicht eingeloggt." }, { status: 401 });

  const memberships = await db.membership.findMany({
    where: { userId },
    include: { server: true },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    servers: memberships.map((m) => ({
      id: m.server.id,
      name: m.server.name,
      inviteCode: m.server.inviteCode,
    })),
  });
}

export async function POST(req: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Nicht eingeloggt." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 32) {
    return NextResponse.json(
      { error: "Servername muss 2–32 Zeichen lang sein." },
      { status: 400 }
    );
  }

  const server = await db.server.create({
    data: {
      name,
      inviteCode: randomBytes(4).toString("hex"),
      ownerId: userId,
      channels: { create: { name: "general" } },
      members: { create: { userId } },
    },
  });

  return NextResponse.json({
    id: server.id,
    name: server.name,
    inviteCode: server.inviteCode,
  });
}
