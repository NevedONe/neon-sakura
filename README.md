# 🌊 Wavo

Chat-App im Discord-Stil: Registrierung, Server, Channels, Echtzeit-Chat.

## Online hosten (empfohlen – kostenlos)

1. Repo auf GitHub (schon erledigt ✅)
2. Auf [render.com](https://render.com) anmelden (geht mit GitHub-Konto)
3. **New → Blueprint** → dieses Repo auswählen → **Apply**
4. Fertig! Du bekommst einen Link wie `https://wavo.onrender.com` – den schickst du deinen Freunden, die registrieren sich einfach selbst.

Hinweis: Der kostenlose Plan schläft nach 15 Minuten Ruhe – der erste Aufruf dauert dann ~1 Minute. Nachrichten werden bei einem Redeploy zurückgesetzt (SQLite auf dem Free-Plan).

## Lokal testen

```bash
npm install
cp .env.example .env
npm run db:push
npm run dev
```

→ http://localhost:3000

## Features

- Registrierung & Login (Passwörter gehasht, HttpOnly-Session-Cookie)
- Server erstellen, per **Einladungscode** beitreten
- Beliebig viele Text-Channels
- **Echtzeit-Chat** via WebSocket
- Nachrichtenverlauf (letzte 100 pro Channel)

## Tech

Next.js 15 · TypeScript · Tailwind 4 · Prisma + SQLite · Socket.IO (`server.js`) · Auth: jose + bcryptjs
