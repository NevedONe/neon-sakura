import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Nicht eingeloggt." }, { status: 401 });

  const { id } = await params;
  const membership = await db.membership.findUnique({
    where: { userId_serverId: { userId, serverId: id } },
  });
  if (!membership) return NextResponse.json({ error: "Kein Zugriff." }, { status: 403 });

  const channels = await db.channel.findMany({
    where: { serverId: id },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  return NextResponse.json({ channels });
}

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Nicht eingeloggt." }, { status: 401 });

  const { id } = await params;
  const membership = await db.membership.findUnique({
    where: { userId_serverId: { userId, serverId: id } },
  });
  if (!membership) return NextResponse.json({ error: "Kein Zugriff." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string"
    ? body.name.trim().toLowerCase().replace(/\s+/g, "-")
    : "";
  if (name.length < 1 || name.length > 32) {
    return NextResponse.json({ error: "Channelname: 1–32 Zeichen." }, { status: 400 });
  }

  const channel = await db.channel.create({ data: { name, serverId: id } });
  return NextResponse.json({ id: channel.id, name: channel.name });
}
