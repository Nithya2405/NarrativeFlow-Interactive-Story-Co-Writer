# NarrativeFlow v2.0 ΓÇö AI Storytelling SaaS Platform

A production-ready, full-stack AI storytelling studio. Writers collaborate with a locally-running LLM to create immersive fiction ΓÇö fully private, fully owned by the user.

---

## Architecture

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé                     NarrativeFlow Stack                      Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé   Frontend   Γöé      Backend         Γöé     AI / Data          Γöé
Γöé  Next.js 15  Γöé   FastAPI (Python)   Γöé   Ollama (local LLM)  Γöé
Γöé  TypeScript  Γöé   SQLAlchemy ORM     Γöé   PostgreSQL 16        Γöé
Γöé  Tailwind    Γöé   JWT Auth + bcrypt  Γöé                        Γöé
Γöé  Zustand     Γöé   SSE Streaming      Γöé                        Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

---

## Project Structure

```
narrativeflow-saas/
Γö£ΓöÇΓöÇ backend/
Γöé   Γö£ΓöÇΓöÇ app/
Γöé   Γöé   Γö£ΓöÇΓöÇ main.py              ΓåÉ FastAPI app entry point
Γöé   Γöé   Γö£ΓöÇΓöÇ api/
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ auth.py          ΓåÉ Register / Login / JWT refresh
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ projects.py      ΓåÉ Story project CRUD
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ characters.py    ΓåÉ Character CRUD
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ generate.py      ΓåÉ SSE streaming generation
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ export.py        ΓåÉ TXT + PDF export
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ memory.py        ΓåÉ Memory compression
Γöé   Γöé   Γö£ΓöÇΓöÇ core/
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ config.py        ΓåÉ Environment settings
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ security.py      ΓåÉ JWT + bcrypt
Γöé   Γöé   Γö£ΓöÇΓöÇ db/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ session.py       ΓåÉ Async SQLAlchemy engine
Γöé   Γöé   Γö£ΓöÇΓöÇ models/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ __init__.py      ΓåÉ User, Project, Character, Message
Γöé   Γöé   Γö£ΓöÇΓöÇ schemas/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ __init__.py      ΓåÉ Pydantic v2 schemas
Γöé   Γöé   ΓööΓöÇΓöÇ services/
Γöé   Γöé       Γö£ΓöÇΓöÇ ollama.py        ΓåÉ LLM client + prompt assembly
Γöé   Γöé       Γö£ΓöÇΓöÇ memory.py        ΓåÉ Hot/warm/cold memory system
Γöé   Γöé       ΓööΓöÇΓöÇ validation.py    ΓåÉ 3-layer scope guard
Γöé   Γö£ΓöÇΓöÇ alembic/                 ΓåÉ Database migrations
Γöé   Γö£ΓöÇΓöÇ requirements.txt
Γöé   ΓööΓöÇΓöÇ Dockerfile
Γöé
Γö£ΓöÇΓöÇ frontend/
Γöé   Γö£ΓöÇΓöÇ src/
Γöé   Γöé   Γö£ΓöÇΓöÇ app/
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ layout.tsx       ΓåÉ Root layout + fonts
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ globals.css      ΓåÉ Design tokens + animations
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ page.tsx         ΓåÉ Redirect root
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ auth/page.tsx    ΓåÉ Login / Register
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ dashboard/page.tsx ΓåÉ Story grid dashboard
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ story/[id]/page.tsx ΓåÉ Main writing workspace
Γöé   Γöé   Γö£ΓöÇΓöÇ components/
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ story/
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ StorySidebar.tsx   ΓåÉ Settings, model, memory
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ MessageList.tsx    ΓåÉ Glassmorphism chat bubbles
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ InputBar.tsx       ΓåÉ Prompt + action buttons
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ StoryStats.tsx     ΓåÉ Right-panel statistics
Γöé   Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ PitchPanel.tsx     ΓåÉ AI story pitch generator
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ character/
Γöé   Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ CharacterPanel.tsx ΓåÉ Character CRUD
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ layout/
Γöé   Γöé   Γöé       ΓööΓöÇΓöÇ Providers.tsx      ΓåÉ Auth guard + context
Γöé   Γöé   Γö£ΓöÇΓöÇ store/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ auth.ts          ΓåÉ Zustand auth store (persisted)
Γöé   Γöé   ΓööΓöÇΓöÇ lib/
Γöé   Γöé       ΓööΓöÇΓöÇ api.ts           ΓåÉ Typed API client
Γöé   Γö£ΓöÇΓöÇ package.json
Γöé   Γö£ΓöÇΓöÇ tailwind.config.js
Γöé   Γö£ΓöÇΓöÇ next.config.js
Γöé   ΓööΓöÇΓöÇ Dockerfile
Γöé
Γö£ΓöÇΓöÇ docker-compose.yml
Γö£ΓöÇΓöÇ .env.example
ΓööΓöÇΓöÇ README.md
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

## Quick Start ΓÇö Local Development

### Prerequisites
- Docker Desktop (or Docker + Docker Compose)
- OR: Node.js 20+, Python 3.12+, PostgreSQL 16, Ollama

### Option A: Docker (recommended)

```bash
# 1. Clone and configure
git clone https://github.com/yourname/narrativeflow-saas
cd narrativeflow-saas
cp .env.example .env
# Edit .env ΓÇö set strong POSTGRES_PASSWORD and JWT_SECRET_KEY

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
- **Hot** (last 8 turns verbatim) ΓÇö always in the prompt
- **Warm** (Ollama-compressed summary) ΓÇö triggers at 20+ messages, stored in `projects.warm_memory`
- **Cold** (all messages in DB) ΓÇö never deleted unless user requests; available for re-summarisation

### 3-Layer Scope Validation
1. **Regex guard** ΓÇö instant reject for code, URLs, math expressions
2. **Heuristic score** ΓÇö STORY vs OFF_TOPIC keyword ratio
3. **LLM classifier** ΓÇö only fires for ambiguous prompts (0.20ΓÇô0.65 score band)

### SSE Streaming
- Frontend uses `fetch()` + `ReadableStream` (not `EventSource`) for POST support with Bearer auth
- Backend: FastAPI `StreamingResponse` with `text/event-stream`
- Each token: `data: {"token": "..."}\n\n`
- Completion signal: `data: [DONE]\n\n`

### Security
- bcrypt (12 rounds) for passwords
- RS256-signed JWTs (access: 24h, refresh: 30d)
- Row-level user isolation ΓÇö every query filters by `user_id`
- slowapi rate limiting on all endpoints
- CORS restricted to configured origins

---

## Deployment (Production)

### Recommended: Railway / Render / Fly.io

```bash
# 1. Generate strong secrets
openssl rand -hex 64  # ΓåÆ JWT_SECRET_KEY
openssl rand -hex 64  # ΓåÆ SECRET_KEY
openssl rand -base64 32  # ΓåÆ POSTGRES_PASSWORD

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

### Phase 2 ΓÇö Enhanced Writing Tools
- [ ] Inline story editing (not just chat)
- [ ] Chapter / scene structure
- [ ] Story outline generator
- [ ] Scene-level memory (not just project-level)
- [ ] Writing streak / analytics

### Phase 3 ΓÇö Multi-User SaaS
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
