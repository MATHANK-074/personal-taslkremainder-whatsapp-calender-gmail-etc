# aevora. — Your day, intelligently organised.

An AI-powered personal productivity workspace that unifies **Gmail**, **Google Calendar**, **WhatsApp (Baileys)**, and **Aevora Intelligence (Gemini)** into a clean, Linear/Apple-inspired white-themed workspace.

## Architecture & Workflow

```mermaid
flowchart LR
    G[Gmail] --> AI[Aevora Intelligence]
    C[Google Calendar] --> AI
    W[WhatsApp / Baileys] --> AI
    AI --> DB[(MongoDB Atlas)]
    DB --> UI[Aevora Workspace]
    DB --> Push[Web Push / Aevora Pulse]
```

## Key Features

- **Cinematic Authentication**: Full-screen Google OAuth 2.0 login with animated AI workflow sequence.
- **Aevora Workspace**: White-themed productivity workspace with **Today** (default), **Overview**, **Smart Inbox**, **Upcoming**, **All Tasks**, **Completed**, **Calendar**, **Integrations**, and **Settings**.
- **Task Lifecycle**: Optimistic task completion with animated checkmarks, strikethrough, **Undo** toast, side-drawer details, and **View Original Email** deep links.
- **Integrations**:
  - **Gmail**: Rule-based + AI email intelligence & deadline extraction.
  - **Google Calendar**: Event categorization & priority intelligence.
  - **WhatsApp**: WebSocket-based Baileys integration with persistent auth and phone-number pairing.
- **Aevora Intelligence**: Collapsible AI assistant powered by Google Gemini (`gemini-3.8-flash`) with English & Tanglish support.
- **Aevora Pulse**: Native Web Push notifications (VAPID) for upcoming deadlines.

## Local Setup

1. **Configure `.env` in the project root**:
   ```env
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   MONGO_URI=...
   JWT_SECRET=...
   CLIENT_URL=http://localhost:5173
   GEMINI_API_KEY=...
   VAPID_PUBLIC_KEY=...
   VAPID_PRIVATE_KEY=...
   VAPID_EMAIL=mailto:you@example.com
   ```
2. **Start Backend** (`server/`):
   ```powershell
   npm install
   npm run dev
   ```
3. **Start Frontend** (`client/`):
   ```powershell
   npm install
   npm run dev
   ```
