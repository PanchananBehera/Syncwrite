# SyncWrite

**Write together, in sync.**  
SyncWrite is a real-time collaborative document editor powered by TipTap, Yjs, Hocuspocus, Express, Prisma, PostgreSQL, and Gemini AI.

---

## Features

- **Real-time Collaboration** — Multiple users can edit the same document simultaneously with live cursors and active user count.
- **Offline Sync (IndexedDB)** — Edits are saved locally in the browser and automatically sync back when you reconnect, with an offline status banner.
- **Authentication & Sharing** — Register/login with JWT authentication and share documents with `VIEW` or `EDIT` permissions.
- **Comments** — Highlight text to add inline comments and reply in the sidebar.
- **Version History** — Save snapshots of a document and restore any previous version.
- **SyncWrite AI** — Summarize, rewrite, or fix grammar using Gemini AI, with built-in text-to-speech and one-click insert.
- **PDF Export** — Export the current document directly to a dark-themed PDF.
- **Dashboard & Search** — View and search your documents with a personalized greeting.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS v4, Framer Motion |
| Editor & Sync | TipTap, Yjs, `y-indexeddb`, Hocuspocus |
| Backend API | Node.js, Express 5, TypeScript, JWT, bcryptjs |
| Database | PostgreSQL, Prisma ORM |
| Cache / Infra | Docker Compose (PostgreSQL + Redis) |
| AI | Google Gemini (`@google/generative-ai`) |

---

## Project Structure

```text
syncwrite/
├── client/                  # React + Vite frontend
│   ├── public/favicon.svg
│   └── src/
│       ├── components/      # Modals, sidebars, and SyncWriteLogo
│       ├── lib/             # API client and custom TipTap CommentMark
│       └── pages/           # Login, Register, Dashboard, Editor
├── server/                  # Express API + Hocuspocus collab server
│   ├── prisma/              # Schema and migrations
│   └── src/
│       ├── lib/             # Prisma singleton and audit logging
│       ├── middleware/      # JWT auth middleware
│       ├── routes/          # Auth, documents, and AI endpoints
│       ├── collab.ts        # Hocuspocus WebSocket server (port 1234)
│       └── index.ts         # REST API server (port 4000)
└── docker-compose.yml       # PostgreSQL & Redis services
```

---

## Getting Started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- [Docker Desktop](https://www.docker.com/) (for PostgreSQL & Redis)
- A [Google Gemini API key](https://aistudio.google.com/) (for SyncWrite AI)

### 2. Clone the Repository

```bash
git clone https://github.com/PanchananBehera/Syncwrite.git
cd Syncwrite
```

### 3. Start Database Services

```bash
docker compose up -d
```

This starts:
- **PostgreSQL** on `localhost:5433`
- **Redis** on `localhost:6379`

### 4. Configure Environment Variables

Create a file named `server/.env`:

```env
DATABASE_URL="postgresql://syncwrite_user:syncwrite_password@localhost:5433/syncwrite_db"
JWT_SECRET="replace-with-a-strong-secret"
GEMINI_API_KEY="your-gemini-api-key"
PORT=4000
```

### 5. Install Dependencies & Run Migrations

```bash
cd server
npm install
npx prisma migrate dev
```

In a new terminal:

```bash
cd client
npm install
```

### 6. Run the App (3 Terminals)

1. **API Server** (`http://localhost:4000`)
   ```bash
   cd server
   npm run dev
   ```

2. **Collaboration Server** (`ws://localhost:1234`)
   ```bash
   cd server
   npm run dev:collab
   ```

3. **Frontend Client** (`http://localhost:5173`)
   ```bash
   cd client
   npm run dev
   ```

Open `http://localhost:5173` in your browser, create an account, and start collaborating!

---

## Main API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create a new user account |
| `POST` | `/api/auth/login` | Login and receive a JWT |
| `GET` | `/api/auth/me` | Get the current logged-in user |
| `POST` | `/api/auth/logout` | Log out the current user |
| `GET` | `/api/documents` | List owned and shared documents |
| `POST` | `/api/documents` | Create a new document |
| `PATCH` | `/api/documents/:id` | Rename a document (owner only) |
| `DELETE` | `/api/documents/:id` | Delete a document (owner only) |
| `POST` | `/api/documents/:id/share` | Share a document (`VIEW` / `EDIT`) |
| `GET` | `/api/documents/:id/permissions` | List document permissions |
| `POST` | `/api/documents/:id/versions` | Save a version snapshot |
| `GET` | `/api/documents/:id/versions` | List saved versions |
| `POST` | `/api/documents/:id/versions/:vid/restore` | Restore a version snapshot |
| `POST` | `/api/ai/generate` | Run AI (`SUMMARIZE`, `REWRITE`, `GRAMMAR`) |

---

## Build for Production

```bash
npm run build --prefix server
npm run build --prefix client
```

---

## Author

Built by **Panchanan Behera**
