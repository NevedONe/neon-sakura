# 🌸 Neon Sakura

Chat-App im Discord-Stil – MVP mit Registrierung, Servern, Text-Channels und Echtzeit-Chat.

## Tech-Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS 4**
- **Prisma** mit **SQLite**
- **Socket.IO** für Echtzeit-Nachrichten (Custom Server via `server.ts`)
- Auth über JWT-Session-Cookies (`jose`) + `bcryptjs`

## Setup

```bash
npm install
cp .env.example .env   # AUTH_SECRET im .env einen eigenen Zufallswert geben!
npm run db:push        # legt die SQLite-Datenbank an
npm run dev            # http://localhost:3000
```

## Features (MVP)

- Registrierung & Login (Passwörter gehasht, HttpOnly-Session-Cookie)
- Server erstellen – jeder Server bekommt automatisch den Channel `general`
- Servern per **Einladungscode** beitreten (im Seitenkopf klickbar zum Kopieren)
- Beliebig viele Text-Channels
- Echtzeit-Chat via WebSocket – Nachrichten landen sofort bei allen Mitgliedern im Channel
- Nachrichtenverlauf (letzte 100 Nachrichten pro Channel) wird in SQLite gespeichert

## Projektstruktur

```
server.js                       Custom Server: Next.js + Socket.IO
prisma/schema.prisma           Datenmodell (User, Server, Membership, Channel, Message)
src/lib/                       Prisma-Client & Auth-Helfer
src/app/api/                   REST-Routen (Auth, Server, Channels, Messages)
src/app/chat/                  Chat-Seite
src/components/ChatShell.tsx   Chat-Oberfläche (Client-Komponente)
```

## Produktion

```bash
npm run build
npm start
```

Hinweis: Für echten Betrieb SQLite gegen PostgreSQL/MySQL tauschen (nur
`provider` in `prisma/schema.prisma` und `DATABASE_URL` ändern) und einen
starken `AUTH_SECRET` setzen.
