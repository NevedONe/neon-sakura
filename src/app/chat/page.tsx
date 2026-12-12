import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import ChatShell from "@/components/ChatShell";

export default async function ChatPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true },
  });
  if (!user) redirect("/login");

  return <ChatShell userId={user.id} username={user.username} />;
}
