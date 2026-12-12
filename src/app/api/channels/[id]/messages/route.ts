import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Nicht eingeloggt." }, { status: 401 });

  const { id } = await params;
  const channel = await db.channel.findUnique({
    where: { id },
    include: { server: { include: { members: true } } },
  });
  if (!channel) return NextResponse.json({ error: "Channel nicht gefunden." }, { status: 404 });
  if (!channel.server.members.some((m) => m.userId === userId)) {
    return NextResponse.json({ error: "Kein Zugriff." }, { status: 403 });
  }

  const messages = await db.message.findMany({
    where: { channelId: id },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: { author: { select: { id: true, username: true } } },
  });
  return NextResponse.json({ messages });
}
