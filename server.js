const { createServer } = require("http");
const next = require("next");
const { Server } = require("socket.io");
const { PrismaClient } = require("@prisma/client");
const { jwtVerify } = require("jose");

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3000);

const db = new PrismaClient();

const app = next({ dev });
const handle = app.getRequestHandler();

async function verifySessionToken(token) {
  const secret = new TextEncoder().encode(
    process.env.AUTH_SECRET || "dev-secret-change-me"
  );
  const { payload } = await jwtVerify(token, secret);
  return payload;
}

app.prepare().then(() => {
  const httpServer = createServer((req, res) => handle(req, res));
  const io = new Server(httpServer, { path: "/api/socketio" });

  io.use(async (socket, nextFn) => {
    try {
      const cookies = socket.handshake.headers.cookie ?? "";
      const token = cookies
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith("session="))
        ?.slice("session=".length);
      if (!token) throw new Error("unauthorized");
      const payload = await verifySessionToken(token);
      socket.data.userId = payload.sub;
      nextFn();
    } catch {
      nextFn(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("channel:join", (channelId) => {
      if (typeof channelId === "string") socket.join(`channel:${channelId}`);
    });

    socket.on("channel:leave", (channelId) => {
      if (typeof channelId === "string") socket.leave(`channel:${channelId}`);
    });

    socket.on("chat:message", async (data) => {
      const userId = socket.data.userId;
      if (!userId || typeof data !== "object" || data === null) return;
      const { channelId, content } = data;
      if (typeof channelId !== "string" || typeof content !== "string") return;
      const trimmed = content.trim().slice(0, 2000);
      if (!trimmed) return;

      const channel = await db.channel.findUnique({
        where: { id: channelId },
        include: { server: { include: { members: true } } },
      });
      if (!channel) return;
      if (!channel.server.members.some((m) => m.userId === userId)) return;

      const message = await db.message.create({
        data: { content: trimmed, channelId, authorId: userId },
        include: { author: { select: { id: true, username: true } } },
      });

      io.to(`channel:${channelId}`).emit("chat:message", {
        ...message,
        channelId,
      });
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Neon Sakura läuft auf http://localhost:${port}`);
  });
});
