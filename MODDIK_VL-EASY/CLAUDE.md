# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

VL-EASY — a browser-based Virtual FPGA Learning Platform (Team MODDIK, AMD Slingshot). Full-stack app with LMS features, real-time FPGA simulation, 3D board visualization, and AI tutoring.

## Development Commands

### Frontend (`frontend/`)
```bash
npm run dev       # Dev server at http://localhost:3000 (Turbopack)
npm run build     # Production build
npm run lint      # ESLint
```

### Backend (`backend/`)
```bash
npm run dev       # Dev server at http://localhost:4000 (tsx watch)
npm run build     # Compile TypeScript to dist/
npm run test      # Vitest single run
npm run test:watch  # Vitest watch mode
npx vitest run src/__tests__/auth-security.test.ts  # Run a single test file
```

### Docker Services
```bash
docker compose up -d   # Redis (port 6379) + FPGA toolchain container (Icarus Verilog, Verilator, Yosys, nextpnr, prjtrellis)
```

## Architecture

```
Frontend (Next.js 16, React 19)  →  REST + WebSocket + SSE  →  Backend (Express 4)
                                                                   ├── Supabase (Auth + PostgreSQL + Storage)
                                                                   ├── Redis (session cache)
                                                                   └── Docker (FPGA toolchain)
```

### Frontend (`frontend/src/`)
- **App Router** at `app/` — routes: `/login`, `/dashboard/admin`, `/dashboard/staff`, `/dashboard/college`
- **`lib/api.ts`** — `apiFetch<T>()` wrapper that auto-injects Bearer token from localStorage, handles 401 → `clearSession()` → redirect to `/login`
- **`lib/auth.ts`** — `getToken()`, `getUser()`, `saveSession()`, `clearSession()` — token and user stored in `localStorage` (keys: `moddik_token`, `moddik_user`)
- **Path alias**: `@/*` → `./src/*`
- **3D board**: Three.js via React Three Fiber (`components/workspace/Basys3Board.tsx`)
- **Editor**: Monaco Editor for Verilog (`components/workspace/`)
- **Dashboard layouts** use `export const dynamic = "force-dynamic"` because they depend on `localStorage` (client-only)
- **Role-based routing**: Each dashboard layout (`admin/`, `staff/`, `college/`) validates user role and redirects on mismatch
- **Key hooks**: `useSimulationSession` (session lifecycle + WebSocket + board state), `useToolchainJob` (compile/synth jobs), `useSignalProvider` (signal-to-board-state mapping), `useProjectFiles` (file CRUD + versioning)

### Backend (`backend/src/`)
- **Entry**: `index.ts` — Express app + WebSocket server at `/ws/simulation?token=xxx&sessionId=xxx`
- **17 route modules** at `routes/`: auth, admin, catalog, workspace, simulation, jobs, user, profile, announcements, progress, notifications, chat, groupChat, feed, follow, leaderboard, quizzes
- **Middleware stack**: Helmet (security headers) → CORS → rate limiters → JSON parser → routes
- **Auth middleware** (`lib/authMiddleware.ts`):
  - `requireAuth`: check Redis blacklist → Redis cache → Supabase `auth.getUser(token)` → fetch profile from Supabase → cache result
  - `optionalAuth`: same flow but doesn't reject on missing token
  - `requireRole("admin"|"staff"|"student")`: role-based access control
  - Augments `Express.Request` with `user?: AuthUser` globally
- **Auth helpers** (`lib/clerk.ts`): **Note: misleadingly named file** — actually wraps Supabase Auth admin API (`createAuthUser()`, `deleteAuthUser()`, `verifyAuthToken()`, `listAuthUsersByEmail()`)
- **Database** (`lib/supabase.ts`): Supabase JS client (service role), exported as both `supabase` and `db`
- **Rate limiting** (`lib/rateLimiter.ts`): three tiers via `express-rate-limit`:
  - `apiLimiter`: 100 req/min per IP (all `/api` endpoints)
  - `authLimiter`: 10 req/15min (session, register-admin)
  - `heavyLimiter`: 10 req/min per user (simulation, jobs, chat)
- **SSE hub** (`lib/sseHub.ts`): Server-Sent Events for simulation streaming (`GET /api/simulation/:id/stream`)
- **Services** (`services/`): `icarus.ts` (Iverilog compile + simulate), `vcdParser.ts` (VCD waveform parsing), `verilator.ts` (linting)
- **Simulation engine** (`simulation/`):
  - `SessionManager.ts` — singleton managing VVP process lifecycles: write sources → compile with Iverilog → spawn VVP with VPI bridge → stream state via EventEmitter → watchdog timer
  - `wrapperGen.ts` — generates testbench wrappers for Basys3 I/O (16 LEDs, 16 switches, 5 buttons, reset, 7-segment display, 100MHz clock)
  - `vpi_bridge.c` — C-based VPI plugin for bidirectional signal I/O between simulation and WebSocket
- **Job system** (`jobs/`): `JobManager` queues compile/simulate/synthesize jobs, `JobRunner` executes them
- **Curriculum data** (`data/`): large TypeScript files with module definitions

### Database (Supabase PostgreSQL)
Schema in `backend/supabase/schema.sql`. Key tables:
- `profiles` (id TEXT = Supabase Auth user ID), `students`, `staff`, `colleges`
- `courses`, `course_modules`
- `quizzes`, `quiz_questions`, `quiz_attempts`
- `progress`, `projects`, `announcements`, `notifications`
- `conversations`, `conversation_messages`
- `activity_feed`, `activity_feed_comments`
- `follows`, `group_chats`
- RPC function `increment_student_field()` for atomic XP/counter updates

### Roles
- `admin` → `/dashboard/admin` — manages colleges, staff, students
- `staff` → `/dashboard/staff` — manages students, courses for their college
- `student` → `/dashboard/college` — learning, workspace, quizzes

Admin creates all accounts via Supabase Auth admin API (no self-signup).

## Auth Flow

1. **Login**: User enters email/password on `/login` → frontend POSTs to `POST /api/auth/login` → backend calls Supabase `signInWithPassword()` → returns `{ token, user, redirectTo }`
2. **Session storage**: Frontend saves token and user to `localStorage` via `saveSession(token, user)`
3. **Subsequent requests**: Token sent as `Authorization: Bearer` header → backend checks Redis blacklist → Redis cache → Supabase `auth.getUser(token)` → Supabase profile lookup
4. **Logout**: Frontend calls `POST /api/auth/logout` + `clearSession()` → Redis session invalidated
5. **Account creation**: Admin calls backend API → `createAuthUser()` (Supabase Auth admin) + Supabase profile/student/staff insert

## WebSocket Protocol

WebSocket at `/ws/simulation` authenticates via query params (`?token=xxx&sessionId=xxx`), using the same auth flow as REST (Redis cache → Supabase). Message types (JSON): `state`, `log`, `stopped`, `error`, `meta`, `warning`.

## Testing

- **Framework**: Vitest + `supertest` for HTTP endpoint testing
- **Config**: `backend/vitest.config.ts` — globals enabled, node environment, 30s timeout, 10s hook timeout
- **Test files**: `backend/src/__tests__/`

## API Patterns

- **Success responses** vary by endpoint; auth routes return `{ token, user, redirectTo }`
- **Error responses**: consistent `{ error: "message" }` format
- **Input validation**: strict filename/module name rules (`/^[a-zA-Z0-9_.\-]+$/`), signal whitelist regex for VVP stdin writes

## Docker & Toolchain

- **Production image** (`backend/Dockerfile`): FPGA tools + Node.js + VPI bridge compilation
- **Dev container** (`backend/docker/Dockerfile.toolchain`): Ubuntu 22.04 with iverilog + verilator
- **Shared volume**: `/work` mount point; Windows path mapping handled in SessionManager (`TOOLCHAIN_WORK_DIR`)
- `TOOLCHAIN_MODE` env var: `"local"` (tools installed on host) or `"docker"` (run inside container)

## Environment Variables

### Backend (`backend/.env`)
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE`, `SUPABASE_ANON_KEY` (falls back to service role), `OPENAI_API_KEY`, `ADMIN_SECRET`, `PORT` (default 4000), `TOOLCHAIN_MODE` ("local"|"docker"), `TOOLCHAIN_CONTAINER` (default "moddik-toolchain"), `TOOLCHAIN_WORK_DIR`, `REDIS_URL` (default `redis://127.0.0.1:6379`), `ALLOWED_ORIGINS`

### Frontend
`NEXT_PUBLIC_API_URL` (default `http://localhost:4000`)

## TypeScript Config
- Frontend: ES2017 target, ESNext modules, strict mode
- Backend: ES2022 target, Node16 modules, strict mode, outputs to `dist/`

## First Admin Setup
```bash
POST http://localhost:4000/api/auth/register-admin
Body: { "email": "...", "password": "...", "name": "Admin", "secret": "moddik-setup-2026" }
```
This creates the admin account in both Supabase Auth and the profiles table. Then use admin dashboard to create colleges and staff accounts.
