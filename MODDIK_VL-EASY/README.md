# VL-EASY — Virtual FPGA Learning Platform

> **Team MODDIK** | AMD Slingshot: Human Imagination, Build with AI

VL-EASY is a virtual FPGA education platform that lets students write, simulate, and visualize Verilog/HDL designs entirely in the browser — no physical hardware required. It features a real-time 3D digital twin of the Basys3 FPGA board, an integrated FPGA toolchain, AI-powered tutoring, and a complete learning management system.

---

## The Problem

Millions of engineering students learn FPGA development every year, but most colleges can't afford enough boards for every student. Lab hours are limited to 2-3 hours per week, and students can't practice at home. The result: graduates with theoretical knowledge but zero hands-on FPGA skills — at a time when the semiconductor industry desperately needs them.

## The Solution

**VL-EASY brings the entire FPGA lab into the browser.** Students write Verilog, simulate it with real toolchains, and see their designs come alive on a 3D interactive FPGA board — anytime, anywhere, at zero hardware cost.

*VL-EASY is to FPGA education what flight simulators are to pilot training.*

---

## Key Features

- **Browser-Based HDL Workspace** — Monaco editor with Verilog syntax highlighting, file management, and project scaffolding
- **Real-Time FPGA Simulation** — Icarus Verilog compilation + VVP simulation with live WebSocket streaming
- **3D Interactive Digital Twin** — Three.js-powered Basys3 board with clickable switches, buttons, LEDs, and 7-segment displays
- **Custom VPI Bridge** — C-based plugin enabling real-time bidirectional communication between simulation and 3D board
- **FPGA Toolchain Pipeline** — Verilator (linting) → Icarus Verilog (simulation) → Yosys (synthesis) → nextpnr (place & route) → prjtrellis (bitstream)
- **AI Tutor** — GPT-4o-mini powered chatbot with FPGA/digital logic domain expertise
- **Learning Management** — Courses, modules, quizzes, XP/streak tracking, skill trees, leaderboards
- **Role-Based Access** — Admin, Staff, and Student dashboards with Firebase Authentication
- **Group Chat** — Real-time collaborative messaging per college

---

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Turbopack |
| **3D Visualization** | Three.js, React Three Fiber, React Three Drei |
| **Code Editor** | Monaco Editor (Verilog syntax support) |
| **Charts & Flow** | Recharts, XYFlow (React Flow) |
| **Animation** | Framer Motion |
| **Backend** | Node.js 22, Express 4, TypeScript |
| **Real-Time** | WebSocket (ws) for live simulation streaming |
| **Auth & Database** | Firebase Auth + Firestore |
| **AI** | OpenAI GPT-4o-mini |
| **FPGA Toolchain** | Icarus Verilog, Verilator, Yosys, nextpnr-ecp5, prjtrellis |
| **VPI Bridge** | Custom C plugin (vpi_bridge.c) for Icarus Verilog |
| **Containerization** | Docker, Docker Compose |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Frontend (Next.js 16)           │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ Monaco   │ │ 3D Board │ │ Dashboard/LMS    │ │
│  │ Editor   │ │ (Three)  │ │ (Admin/Staff/    │ │
│  │ (Verilog)│ │ Basys3   │ │  Student)        │ │
│  └────┬─────┘ └────┬─────┘ └────────┬─────────┘ │
│       │        WebSocket             │ REST API  │
└───────┼────────────┼─────────────────┼───────────┘
        │            │                 │
┌───────┼────────────┼─────────────────┼───────────┐
│       ▼            ▼                 ▼           │
│              Backend (Express + TypeScript)       │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ Job      │ │ Session  │ │ Auth / CRUD      │ │
│  │ Manager  │ │ Manager  │ │ Routes (12)      │ │
│  └────┬─────┘ └────┬─────┘ └────────┬─────────┘ │
│       │        VPI Bridge            │           │
│       ▼            ▼                 ▼           │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ Icarus   │ │ Verilator│ │ Firebase         │ │
│  │ Yosys    │ │ (Lint)   │ │ Auth + Firestore │ │
│  │ nextpnr  │ │          │ │ + OpenAI         │ │
│  └──────────┘ └──────────┘ └──────────────────┘ │
│           Docker Container (Ubuntu 24.04)        │
└──────────────────────────────────────────────────┘
```

---

## Project Structure

```
VL-EASY/
├── frontend/                  # Next.js 16 App
│   ├── src/
│   │   ├── app/               # App Router pages (31 routes)
│   │   ├── components/        # 32 React components
│   │   ├── hooks/             # Custom hooks (simulation, signals, toolchain)
│   │   ├── lib/               # Auth, API, VirtualFPGADriver, SimulationClock
│   │   ├── types/             # TypeScript definitions
│   │   └── utils/             # Geometry helpers
│   └── public/                # Static assets (Basys3.glb)
├── backend/                   # Express + TypeScript API
│   ├── src/
│   │   ├── routes/            # 12 REST endpoint modules
│   │   ├── lib/               # Firebase, auth middleware, OpenAI, progress
│   │   ├── services/          # Icarus, Verilator, VCD parser
│   │   ├── simulation/        # SessionManager, wrapperGen, VPI bridge (C)
│   │   ├── jobs/              # JobManager, JobRunner
│   │   └── utils/             # Temp directory helpers
│   ├── Dockerfile             # Production image (Ubuntu + FPGA tools)
│   └── docker/                # Dev toolchain container
├── docker-compose.yml         # Toolchain service config
└── .gitignore
```

---

## Getting Started

### Prerequisites

- Node.js 22+
- Docker (for FPGA toolchain)
- Firebase project with Auth + Firestore enabled

### 1. Clone

```bash
git clone https://github.com/Dinesh-9176/MODDIK_VL-EASY.git
cd MODDIK_VL-EASY
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Fill in your Firebase credentials and OpenAI API key in .env
npm run dev          # Starts on http://localhost:4000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev          # Starts on http://localhost:3000
```

### 4. FPGA Toolchain (Docker)

```bash
docker-compose up -d    # Starts containerized iverilog + verilator
```

### 5. First Admin Account

```bash
curl -X POST http://localhost:4000/api/auth/register-admin \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@vleasy.io","password":"yourpass","name":"Admin","secret":"moddik-setup-2026"}'
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | Service account email |
| `FIREBASE_PRIVATE_KEY` | Service account private key |
| `FIREBASE_API_KEY` | Firebase Web API key |
| `OPENAI_API_KEY` | OpenAI API key for AI tutor |
| `ADMIN_SECRET` | Secret for first admin registration |
| `PORT` | Backend port (default: 4000) |
| `TOOLCHAIN_MODE` | `local` or `docker` |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |

---

## Roles & Dashboards

| Role | Dashboard | Capabilities |
|------|-----------|-------------|
| **Admin** | `/dashboard/admin` | Manage colleges, staff, students, platform analytics |
| **Staff** | `/dashboard/staff` | Manage college students, courses, analytics, leaderboards |
| **Student** | `/dashboard/college` | Workspace, courses, quizzes, AI tutor, group chat, profile |

---

## FPGA Simulation Workflow

1. **Write** — Verilog source + testbench in Monaco editor
2. **Lint** — Verilator static analysis with structured error reporting
3. **Compile** — Icarus Verilog compiles to VVP
4. **Simulate** — VVP executes with VPI bridge for real-time I/O
5. **Visualize** — 3D Basys3 board reflects simulation state (LEDs, 7-seg, etc.)
6. **Interact** — Click switches/buttons on 3D board → signals sent back to simulation
7. **Synthesize** — Yosys → nextpnr → prjtrellis for full FPGA flow

---

## Future Roadmap

- AMD FPGA board integration (Vivado-compatible flow)
- Remote FPGA rack deployment for physical hardware access
- AMD ROCm-based AI acceleration
- Multi-board support (Nexys, Zybo, ULX3S)
- Collaborative real-time editing

---

## Team MODDIK

Built for **AMD Slingshot: Human Imagination, Build with AI**.

---

## License

All rights reserved. This project is proprietary and developed for the AMD Slingshot hackathon.
