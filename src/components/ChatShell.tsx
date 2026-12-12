"use client";

import {
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";

type Server = { id: string; name: string; inviteCode: string };
type Channel = { id: string; name: string };
type Message = {
  id: string;
  content: string;
  createdAt: string;
  channelId?: string;
  author: { id: string; username: string };
};

export default function ChatShell({
  userId,
  username,
}: {
  userId: string;
  username: string;
}) {
  const router = useRouter();
  const [servers, setServers] = useState<Server[]>([]);
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [showServerForm, setShowServerForm] = useState(false);
  const [serverName, setServerName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [showChannelForm, setShowChannelForm] = useState(false);
  const [channelName, setChannelName] = useState("");
  const [copied, setCopied] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const activeChannelRef = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeServer = servers.find((s) => s.id === activeServerId) ?? null;
  const activeChannel = channels.find((c) => c.id === activeChannelId) ?? null;

  useEffect(() => {
    let disposed = false;

    const socket = io({ path: "/api/socketio" });
    socketRef.current = socket;
    socket.on("chat:message", (msg: Message) => {
      if (activeChannelRef.current && msg.channelId === activeChannelRef.current) {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      }
    });

    fetch("/api/servers")
      .then((r) => (r.ok ? r.json() : { servers: [] }))
      .then((data) => {
        if (disposed) return;
        setServers(data.servers ?? []);
        setActiveServerId(data.servers?.[0]?.id ?? null);
      });

    return () => {
      disposed = true;
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!activeServerId) {
      setChannels([]);
      setActiveChannelId(null);
      return;
    }
    fetch(`/api/servers/${activeServerId}/channels`)
      .then((r) => (r.ok ? r.json() : { channels: [] }))
      .then((data) => {
        setChannels(data.channels ?? []);
        setActiveChannelId(data.channels?.[0]?.id ?? null);
      });
  }, [activeServerId]);

  useEffect(() => {
    const socket = socketRef.current;
    const previous = activeChannelRef.current;
    activeChannelRef.current = activeChannelId;

    if (socket) {
      if (previous && previous !== activeChannelId) socket.emit("channel:leave", previous);
      if (activeChannelId) socket.emit("channel:join", activeChannelId);
    }

    if (!activeChannelId) {
      setMessages([]);
      return;
    }
    setMessages([]);
    fetch(`/api/channels/${activeChannelId}/messages`)
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((data) => setMessages(data.messages ?? []));
  }, [activeChannelId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function createServer(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/servers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: serverName }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Server konnte nicht erstellt werden.");
      return;
    }
    setServers((prev) => [...prev, data]);
    setActiveServerId(data.id);
    setServerName("");
    setShowServerForm(false);
  }

  async function joinServer(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/servers/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode: joinCode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Beitreten fehlgeschlagen.");
      return;
    }
    setServers((prev) => (prev.some((s) => s.id === data.id) ? prev : [...prev, data]));
    setActiveServerId(data.id);
    setJoinCode("");
  }

  async function createChannel(e: FormEvent) {
    e.preventDefault();
    if (!activeServerId) return;
    setError(null);
    const res = await fetch(`/api/servers/${activeServerId}/channels`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: channelName }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Channel konnte nicht erstellt werden.");
      return;
    }
    setChannels((prev) => [...prev, data]);
    setActiveChannelId(data.id);
    setChannelName("");
    setShowChannelForm(false);
  }

  function sendMessage(e: FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !activeChannelId || !socketRef.current) return;
    socketRef.current.emit("chat:message", { channelId: activeChannelId, content });
    setDraft("");
  }

  function copyInvite() {
    if (!activeServer) return;
    navigator.clipboard?.writeText(activeServer.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Server-Rail */}
      <nav className="flex w-16 shrink-0 flex-col items-center gap-2 bg-black/50 py-3">
        {servers.map((server) => (
          <button
            key={server.id}
            onClick={() => setActiveServerId(server.id)}
            title={server.name}
            className={`flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-bold transition ${
              server.id === activeServerId
                ? "bg-pink-500 text-white"
                : "bg-white/10 text-zinc-300 hover:bg-pink-500/40 hover:text-white"
            }`}
          >
            {server.name.slice(0, 2).toUpperCase()}
          </button>
        ))}
        <button
          onClick={() => setShowServerForm((v) => !v)}
          title="Server erstellen oder beitreten"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-xl text-pink-400 transition hover:bg-pink-500 hover:text-white"
        >
          +
        </button>
      </nav>

      {/* Channel-Seitenleiste */}
      <aside className="flex w-60 shrink-0 flex-col bg-black/30">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 className="truncate font-semibold">
            {activeServer ? activeServer.name : "Kein Server"}
          </h2>
          {activeServer && (
            <button
              onClick={copyInvite}
              className="mt-1 text-xs text-pink-400 hover:underline"
            >
              {copied ? "Code kopiert! ✓" : `Einladungscode: ${activeServer.inviteCode}`}
            </button>
          )}
        </div>

        <div className="chat-scroll flex-1 overflow-y-auto p-2">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Text-Channels
            </span>
            {activeServer && (
              <button
                onClick={() => setShowChannelForm((v) => !v)}
                className="text-zinc-400 hover:text-white"
                title="Channel erstellen"
              >
                +
              </button>
            )}
          </div>
          {showChannelForm && (
            <form onSubmit={createChannel} className="mb-2 px-2">
              <input
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="neuer-channel"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-sm outline-none focus:border-pink-400"
                autoFocus
              />
            </form>
          )}
          {channels.map((channel) => (
            <button
              key={channel.id}
              onClick={() => setActiveChannelId(channel.id)}
              className={`block w-full rounded-lg px-2 py-1.5 text-left text-sm transition ${
                channel.id === activeChannelId
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
              }`}
            >
              <span className="mr-2 text-zinc-500">#</span>
              {channel.name}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-500 text-sm font-bold">
              {username.slice(0, 1).toUpperCase()}
            </span>
            <span className="truncate text-sm font-medium">{username}</span>
          </div>
          <button
            onClick={logout}
            className="text-xs text-zinc-400 hover:text-pink-400"
            title="Ausloggen"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Chat-Bereich */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <span className="font-semibold">
            {activeChannel ? `# ${activeChannel.name}` : "Willkommen"}
          </span>
        </header>

        {error && (
          <p className="mx-4 mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="chat-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {!activeChannel && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-zinc-500">
              <p className="text-4xl">🌸</p>
              <p>Erstelle einen Server (+) oder tritt einem per Einladungscode bei.</p>
              <form onSubmit={joinServer} className="flex gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Einladungscode"
                  className="w-40 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-pink-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-400"
                >
                  Beitreten
                </button>
              </form>
            </div>
          )}
          {activeChannel && messages.length === 0 && (
            <p className="pt-8 text-center text-sm text-zinc-500">
              Noch keine Nachrichten. Schreib den ersten! 🎉
            </p>
          )}
          {messages.map((message) => {
            const mine = message.author.id === userId;
            return (
              <div key={message.id} className="flex gap-3">
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    mine ? "bg-pink-500" : "bg-indigo-500"
                  }`}
                >
                  {message.author.username.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className={`font-semibold ${mine ? "text-pink-400" : "text-indigo-300"}`}>
                      {message.author.username}
                    </span>{" "}
                    <span className="text-xs text-zinc-500">
                      {new Date(message.createdAt).toLocaleTimeString("de-DE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </p>
                  <p className="break-words text-sm text-zinc-200">{message.content}</p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {activeChannel && (
          <form onSubmit={sendMessage} className="px-4 pb-4">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Nachricht an # ${activeChannel.name}`}
              maxLength={2000}
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm outline-none focus:border-pink-400"
            />
          </form>
        )}
      </main>

      {/* Server-Erstellen-Formular */}
      {showServerForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={() => setShowServerForm(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#15151d] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-4 text-lg font-bold">Server erstellen oder beitreten</h3>
            <form onSubmit={createServer} className="mb-3">
              <input
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="Neuer Servername"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-pink-400"
                autoFocus
              />
              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-pink-500 py-2 text-sm font-semibold text-white hover:bg-pink-400"
              >
                Server erstellen
              </button>
            </form>
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-zinc-500">oder</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <form onSubmit={joinServer} className="mt-3">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Einladungscode eingeben"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm outline-none focus:border-pink-400"
              />
              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-white/10 py-2 text-sm font-semibold text-white hover:bg-white/20"
              >
                Server beitreten
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
