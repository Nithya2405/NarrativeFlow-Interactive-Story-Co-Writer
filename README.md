# NarrativeFlow v2.0 — AI Storytelling SaaS Platform

A production-ready, full-stack AI storytelling studio. Writers collaborate with a locally-running LLM to create immersive fiction — fully private, fully owned by the user.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     NarrativeFlow Stack                      │
├──────────────┬──────────────────────┬───────────────────────┤
│   Frontend   │      Backend         │     AI / Data          │
│  Next.js 15  │   FastAPI (Python)   │   Ollama (local LLM)  │
│  TypeScript  │   SQLAlchemy ORM     │   PostgreSQL 16        │
│  Tailwind    │   JWT Auth + bcrypt  │                        │
│  Zustand     │   SSE Streaming      │                        │
└──────────────┴──────────────────────┴───────────────────────┘
```

---

## Project Structure

```
narrativeflow-saas/
├── backend/
│   ├── app/
│   │   ├── main.py              ← FastAPI app entry point
│   │   ├── api/
│   │   │   ├── auth.py          ← Register / Login / JWT refresh
│   │   │   ├── projects.py      ← Story project CRUD
│   │   │   ├── characters.py    ← Character CRUD
│   │   │   ├── generate.py      ← SSE streaming generation
│   │   │   ├── export.py        ← TXT + PDF export
│   │   │   └── memory.py        ← Memory compression
│   │   ├── core/
│   │   │   ├── config.py        ← Environment settings
│   │   │   └── security.py      ← JWT + bcrypt
│   │   ├── db/
│   │   │   └── session.py       ← Async SQLAlchemy engine
│   │   ├── models/
│   │   │   └── __init__.py      ← User, Project, Character, Message
│   │   ├── schemas/
│   │   │   └── __init__.py      ← Pydantic v2 schemas
│   │   └── services/
│   │       ├── ollama.py        ← LLM client + prompt assembly
│   │       ├── memory.py        ← Hot/warm/cold memory system
│   │       └── validation.py    ← 3-layer scope guard
│   ├── alembic/                 ← Database migrations
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx       ← Root layout + fonts
│   │   │   ├── globals.css      ← Design tokens + animations
│   │   │   ├── page.tsx         ← Redirect root
│   │   │   ├── auth/page.tsx    ← Login / Register
│   │   │   ├── dashboard/page.tsx ← Story grid dashboard
│   │   │   └── story/[id]/page.tsx ← Main writing workspace
│   │   ├── components/
│   │   │   ├── story/
│   │   │   │   ├── StorySidebar.tsx   ← Settings, model, memory
│   │   │   │   ├── MessageList.tsx    ← Glassmorphism chat bubbles
│   │   │   │   ├── InputBar.tsx       ← Prompt + action buttons
│   │   │   │   ├── StoryStats.tsx     ← Right-panel statistics
│   │   │   │   └── PitchPanel.tsx     ← AI story pitch generator
│   │   │   ├── character/
│   │   │   │   └── CharacterPanel.tsx ← Character CRUD
│   │   │   └── layout/
│   │   │       └── Providers.tsx      ← Auth guard + context
│   │   ├── store/
│   │   │   └── auth.ts          ← Zustand auth store (persisted)
│   │   └── lib/
│   │       └── api.ts           ← Typed API client
│   ├── package.json
│   ├── tailwind.config.js
│   ├── next.config.js
│   └── Dockerfile
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Database Schema

```sql
users
  id, email (unique), password_hash, full_name,
  is_active, is_verified, created_at, updated_at

projects
  id, user_id (FK), title, genre, tone, synopsis,
  directives, warm_memory, word_count, model,
  is_archived, created_at, updated_at

characters
  id, project_id (FK), name, role, age, appearance,
  personality (JSON array), motivation, fear,
  voice_sample, relationships (JSON), created_at

messages
  id, project_id (FK), role (user|assistant|system),
  content, word_count, created_at
```

---

## Quick Start — Local Development

### Prerequisites
- Docker Desktop (or Docker + Docker Compose)
- OR: Node.js 20+, Python 3.12+, PostgreSQL 16, Ollama

### Option A: Docker (recommended)

```bash
# 1. Clone and configure
git clone https://github.com/yourname/narrativeflow-saas
cd narrativeflow-saas
cp .env.example .env
# Edit .env — set strong POSTGRES_PASSWORD and JWT_SECRET_KEY

# 2. Start all services
docker compose up -d

# 3. Pull an LLM model
docker exec -it narrativeflow-ollama ollama pull llama3.2

# 4. Open the app
open http://localhost:3000
```

### Option B: Local dev (no Docker)

```bash
# Terminal 1: Start Ollama
ollama serve
ollama pull llama3.2

# Terminal 2: Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env  # edit DATABASE_URL to point to local Postgres
uvicorn app.main:app --reload --port 8000

# Terminal 3: Frontend
cd frontend
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api" > .env.local
npm run dev

# App runs at http://localhost:3000
```

---

## API Reference

### Auth
| Method | Path                | Description            |
|--------|---------------------|------------------------|
| POST   | /api/auth/register  | Create account         |
| POST   | /api/auth/login     | Login, get JWT tokens  |
| POST   | /api/auth/refresh   | Refresh access token   |
| GET    | /api/auth/me        | Get current user       |
| POST   | /api/auth/logout    | Invalidate session     |

### Projects
| Method | Path                            | Description              |
|--------|---------------------------------|--------------------------|
| GET    | /api/projects/                  | List all user projects   |
| POST   | /api/projects/                  | Create project           |
| GET    | /api/projects/{id}              | Get project              |
| PATCH  | /api/projects/{id}              | Update project settings  |
| DELETE | /api/projects/{id}              | Delete project           |
| GET    | /api/projects/{id}/messages     | Get message history      |
| DELETE | /api/projects/{id}/messages     | Clear conversation       |

### Generation
| Method | Path                   | Description                    |
|--------|------------------------|--------------------------------|
| POST   | /api/generate/stream   | SSE: stream story tokens       |
| POST   | /api/generate/pitch    | Generate structured story idea |
| POST   | /api/generate/regenerate | Delete + regenerate last turn |
| GET    | /api/generate/health   | Ollama connection check        |
| GET    | /api/generate/models   | List available models          |

---

## Key Design Decisions

### Memory System (Hot / Warm / Cold)
- **Hot** (last 8 turns verbatim) — always in the prompt
- **Warm** (Ollama-compressed summary) — triggers at 20+ messages, stored in `projects.warm_memory`
- **Cold** (all messages in DB) — never deleted unless user requests; available for re-summarisation

### 3-Layer Scope Validation
1. **Regex guard** — instant reject for code, URLs, math expressions
2. **Heuristic score** — STORY vs OFF_TOPIC keyword ratio
3. **LLM classifier** — only fires for ambiguous prompts (0.20–0.65 score band)

### SSE Streaming
- Frontend uses `fetch()` + `ReadableStream` (not `EventSource`) for POST support with Bearer auth
- Backend: FastAPI `StreamingResponse` with `text/event-stream`
- Each token: `data: {"token": "..."}\n\n`
- Completion signal: `data: [DONE]\n\n`

### Security
- bcrypt (12 rounds) for passwords
- RS256-signed JWTs (access: 24h, refresh: 30d)
- Row-level user isolation — every query filters by `user_id`
- slowapi rate limiting on all endpoints
- CORS restricted to configured origins

---

## Deployment (Production)

### Recommended: Railway / Render / Fly.io

```bash
# 1. Generate strong secrets
openssl rand -hex 64  # → JWT_SECRET_KEY
openssl rand -hex 64  # → SECRET_KEY
openssl rand -base64 32  # → POSTGRES_PASSWORD

# 2. Set all env vars in your cloud dashboard

# 3. Deploy backend (Dockerfile in /backend)
# 4. Deploy frontend (Dockerfile in /frontend)
# 5. Provision managed PostgreSQL
# 6. Point OLLAMA_BASE_URL to your Ollama instance
```

### Environment Variables (Production)
```
DATABASE_URL=postgresql+asyncpg://...
JWT_SECRET_KEY=<64 hex chars>
SECRET_KEY=<64 hex chars>
OLLAMA_BASE_URL=http://your-ollama-host:11434
CORS_ORIGINS=["https://yourdomain.com"]
DEBUG=false
```

---

## Roadmap

### Phase 2 — Enhanced Writing Tools
- [ ] Inline story editing (not just chat)
- [ ] Chapter / scene structure
- [ ] Story outline generator
- [ ] Scene-level memory (not just project-level)
- [ ] Writing streak / analytics

### Phase 3 — Multi-User SaaS
- [ ] Stripe subscription billing
- [ ] Team / collaboration features
- [ ] Cloud LLM option (Anthropic / OpenAI)
- [ ] Public story gallery
- [ ] Real-time co-writing (WebSockets)

---

## Tech Stack Summary

| Layer        | Technology                   |
|--------------|------------------------------|
| Frontend     | Next.js 15, React 18, TS     |
| Styling      | Tailwind CSS, CSS Variables  |
| State        | Zustand (persisted JWT)      |
| Backend      | FastAPI, Python 3.12         |
| ORM          | SQLAlchemy 2 (async)         |
| Database     | PostgreSQL 16                |
| Auth         | JWT (PyJWT), bcrypt          |
| LLM          | Ollama (local inference)     |
| Streaming    | SSE (ReadableStream)         |
| Migrations   | Alembic                      |
| Export       | FPDF2 (PDF), plain TXT       |
| Docker       | Docker Compose (4 services)  |
