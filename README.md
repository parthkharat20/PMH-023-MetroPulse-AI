<div align="center">

# MahaCommute · MetroPulse AI

**Predict. Plan. Move.**  
*Predictive Commuter Demand Shaping, Express Gate Pass & Feeder Sync for Pune Metro Line 3 (Pink Line)*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Cloud%20Run-ec4899?style=for-the-badge&logo=googlecloud&logoColor=white)](https://urban-mobility-frontend-32hqa4yrma-el.a.run.app/)
[![Backend API](https://img.shields.io/badge/API%20Docs-Swagger%20UI-1e40af?style=for-the-badge&logo=fastapi&logoColor=white)](https://urban-mobility-backend-32hqa4yrma-el.a.run.app/docs)
[![Frontend](https://img.shields.io/badge/React%2019-Vite%206%20·%20Tailwind%20v4-0f172a?style=for-the-badge&logo=react&logoColor=61dafb)](#tech-stack)
[![Backend](https://img.shields.io/badge/Python%203.13-FastAPI%20·%20Gemini%202.5-059669?style=for-the-badge&logo=python&logoColor=white)](#tech-stack)

> **"Google Maps tells you where the train is right now. MahaCommute tells Pune Metro who is getting on tomorrow—and smooths out the rush before anyone gets stuck on the platform."**

</div>

---

## Live Deployment

| Surface | URL |
| :--- | :--- |
| **Web Application (Frontend)** | https://urban-mobility-frontend-32hqa4yrma-el.a.run.app/ |
| **Backend API** | https://urban-mobility-backend-32hqa4yrma-el.a.run.app |
| **Interactive API Docs (OpenAPI / Swagger)** | https://urban-mobility-backend-32hqa4yrma-el.a.run.app/docs |

---

## 1. The Problem & Our Approach

Every weekday morning, thousands of commuters along **Pune Metro Line 3 (Pink Line: Maan / Hinjawadi ↔ District Court)** travel into Hinjawadi IT Park on **3-coach trains capped at ~1,000 passengers**. Two bottlenecks collide simultaneously:

1. **Commuters fly blind:** Riders at stations like **Wakad Chowk** don't know if an incoming train is already full—resulting in platform left-behinds and **District Court dual-QR ticket queues**.
2. **Transit & feeder buses react too late:** Pune Metro and **PMPML / HIA MetroZip** shuttle operators only discover congestion *after* crowds pile up at exit gates—and waiting months for IT companies to hand over HR employee rosters isn't realistic.

### Our Solution: **Commuter-by-Commuter (Zero HR Dependency)**

Instead of waiting for enterprise HR integrations, **MahaCommute** works directly with individual riders and rolls up anonymous demand signals in real time:

| Capability | Traditional Transit / Maps Apps | MahaCommute · MetroPulse AI |
| :--- | :--- | :--- |
| **Visibility** | Shows live location *after* crowds form | Predicts station & train fullness **before** tomorrow's rush |
| **Crowding Relief** | Everyone gets routed to the same peak train | **Green Window** nudges stagger flexible riders 20–30 min for seats + credits |
| **First-Timer Clarity** | Generic station list | Warns about the **4 skipped Jan-2027 stops**, District Court walk & NCMC card |
| **Station Entry** | Ticket queue bottlenecks | Optional **2-Sec Express Face Gate** + instant **QR Pass Fallback** |
| **Last-Mile Buses** | Fixed static bus timetables | Alerts **PMPML & MetroZip** 15 min ahead with projected arrival headcounts |
| **Corporate Insights** | Requires sensitive HR data exports | Bottom-up **anonymous** shift-wave & CO₂ savings rollups |

---

## 2. Verified Pune Metro Pink Line Context (Dec 2026)

Built on verified field research (see [RESEARCH_PINK_LINE.md](./docs/RESEARCH_PINK_LINE.md)):

* **19 of 23 Stations Active:** Commercial service runs across 19 active stations (including **Balewadi High Street** & **Balewadi Phata**, opened Nov 25, 2026). Four stations (**Baner Gaon**, **Baner Pashan Link Road**, **Bhosale Nagar**, **Shivaji Nagar Line 3**) remain pending until **Jan 2027**, meaning trains pass through them non-stop.
* **Hard 3-Coach Ceiling:** 3-coach Alstom Metropolis trainsets carry **~1,000 passengers max** (~12,000 pax/hr/direction at 5-minute peak headways) serving Hinjawadi IT Park's **450,000–500,000 daily workforce**.
* **District Court Interchange:** Line 3 (**PITCMRL / Keolis**) and Lines 1 & 2 (**Maha Metro**) operate separate QR clearing systems—making the **One Pune NCMC card** essential for fast transfers.
* **Last-Mile Reality:** Integrates **PMPML** feeder routes and **HIA MetroZip** shuttles while flagging parking constraints at **Wakad Chowk** and **Balewadi**.

---

## 3. Application Walkthrough (6 Integrated Surfaces)

Switch between commuter personas (**Priya Deshmukh** · Daily Infosys Flex, **Amit Kulkarni** · Daily Wipro Fixed, **Sneha Nair** · Occasional / 1st-Time Rider) in the header:

1. **`Plan Ride` — Gemini AI Natural-Language & Roster Planner**
   * Type a commute in plain English or upload a weekly roster image (`POST /api/ai/plan`).
   * Maps workplaces (*Infosys Ph-2*, *Wipro Ph-2*, *TCS Sahyadri Park*) to the exact active Pink Line stop, skips WFH days, and offers **Anti-Herd Green Windows** when peak trains exceed capacity.
2. **`Express Gate` — Privacy-First 1-to-1 Face Pass & QR Fallback**
   * **Zero HR Tracking · No CCTV Crowd Search · No Photos Retained:** Tokenized DigiLocker KYC (`HMAC-SHA256`), isolated template storage, and 1-tap revocation.
   * Includes **1-to-1 Face Check-In/Out**, an instant **QR Pass Fallback** generator displaying a scannable gate pass card below the panel, and **Staff-Assisted** check-in.
3. **`Live Map` — Interactive 23-Station Corridor & First-Timer Guide**
   * Visualizes all **19 operational** vs. **4 pending Jan-2027** stations with District Court transfer steps, safe-coach guidance, and feeder connections.
4. **`Bus & Work` — PMPML / MetroZip Dispatch & Anonymous Corporate Rollup**
   * **Feeders View:** 1-click schedule approval that synchronizes shuttle departures with incoming metro waves and cuts average wait times.
   * **Corporate View:** Aggregate shift waves and Scope-3 CO₂ savings with zero individual employee PII exposed.
5. **`Metro Ops` — Authority Command Centre & Digital Twin Simulator**
   * Live **North Star KPI (`Total Passenger-Hours Saved`)**, **23-station demand heatmap**, **06:00–22:00 stepwise corridor load scrubber**, real-time **SSE event stream**, and a **What-If Simulator** (e.g., activating the 4 pending stations, monsoon surges, or staggered shifts) with Gemini operational briefs.
6. **`Help & SOS` + Global `Women SOS` — Safety & AI Grievance Triage**
   * Always-accessible red **Women SOS** modal routes **P0 Emergency** alerts straight to **Metro Ops / RPF Safety Desk**.
   * Automated Gemini grievance classification, priority assignment (`P0–P4`), and duplicate clustering.

---

## 4. End-to-End Architecture & Data Flow

```mermaid
flowchart LR
    UI["React 19 + Vite 6 SPA (Nginx / Cloud Run)"] -->|"/api/* & SSE /api/events"| API["FastAPI Backend (Python 3.13 + Pydantic v2)"]
    API -->|"NL Parse, Roster Vision, Triage, Ops Brief"| GEM["Google Gemini API (google-genai: Flash & Pro)"]
    API -->|"Stepwise Link-Load & Anti-Herd Math"| PY["NumPy / Pandas Capacity Engine"]
    API -->|"SQLAlchemy 2.0"| DB["SQLite (Container) / PostgreSQL (Cloud SQL)"]
    API -->|"Tokenized KYC & Isolated Templates"| SEC["HMAC-SHA256 Privacy Boundary"]
```

### Live Feedback Loop: Commuter Tap → Control Room Update

```mermaid
sequenceDiagram
    actor Priya as "Commuter (Priya - Infosys Ph2)"
    participant App as "React Frontend"
    participant API as "FastAPI + Capacity Engine"
    participant Gemini as "Gemini 2.5 Flash"
    participant Ops as "Metro Ops Command"

    Priya->>App: "Infosys Phase 2 by 10 AM from District Court, Wed WFH"
    App->>API: POST /api/ai/plan
    API->>Gemini: Extract JSON + map Infosys Ph2 -> hinjawadi_ph2_c2
    Gemini-->>API: Validated GeminiPlanExtract
    API-->>App: Offer Green Window slot + Green Credits
    Priya->>App: Confirms Journey
    App->>API: POST /api/journeys
    API->>Ops: SSE event_bus pushes live forecast & feeder update
```

---

## 5. Tech Stack

* **Frontend:** React 19 · TypeScript · Vite 6 · Tailwind CSS v4 · Recharts · Lucide React · `qrcode.react`
* **Backend:** Python 3.13 (`uv`) · FastAPI · Pydantic v2 · SQLAlchemy 2.0 · NumPy · Pandas · Pillow
* **AI:** Google `google-genai` SDK (`gemini-2.5-flash` & `gemini-2.5-pro`) with structured JSON outputs and deterministic offline fallback
* **Containers & Cloud:** Multi-stage Dockerfiles · Nginx (`nginx-unprivileged`) · Docker Compose · Google Cloud Build · Google Cloud Run (`asia-south1`) · Google Artifact Registry · Google Secret Manager

---

## 6. Repository Structure

```text
PMH-023-MetroPulse-AI/
├── frontend/                       # React 19 + Vite 6 + Tailwind v4 SPA
│   ├── src/
│   │   ├── api/client.ts           # Typed API client (/api/*)
│   │   ├── components/             # Plan, Express Gate, Live Map, Bus & Work, Metro Ops, Help & SOS
│   │   └── types/metro.ts
│   ├── Dockerfile                  # Multi-stage Node 22 -> nginx-unprivileged
│   └── nginx.conf.template         # Reverse proxy for /api/* (SSE-safe) & SPA fallback
├── backend/                        # FastAPI + AI + Capacity Forecasting Engine
│   ├── app/
│   │   ├── routers/                # commuter.py & portals.py REST + SSE endpoints
│   │   ├── services/               # gemini_service, optimizer_service, forecast_engine, digital_twin, verification_service, event_bus
│   │   ├── config.py               # Pydantic Settings + CORS parsing
│   │   ├── database.py             # SQLAlchemy engine & session setup
│   │   ├── models.py               # ORM tables (incl. isolated BiometricTemplate)
│   │   ├── schemas.py              # Pydantic v2 & Gemini schemas
│   │   ├── seed_data.py            # Verified 23 Pink Line stations & demo cohorts
│   │   └── main.py                 # FastAPI app, lifespan seeding, CORS & /api/health
│   ├── Dockerfile                  # Multi-stage Python 3.13 + uv non-root container
│   ├── pyproject.toml & uv.lock
│   └── requirements.txt
├── docs/
│   ├── SPEC_AND_ARCHITECTURE.md    # ER diagrams, equations, contracts & security boundaries
│   └── RESEARCH_PINK_LINE.md       # Verified Dec 2026 Pink Line & global TDM dossier
├── Dockerfile                      # Optional unified single-container build
├── docker-compose.yml              # Local multi-container stack (frontend + backend)
├── cloudbuild.yaml                 # CI/CD build, push & Cloud Run wiring pipeline
├── deploy.sh                       # One-command Cloud Shell deployment script
└── .env.example                    # Environment variable template
```

---

## 7. Quick Start

### Option A: Local Development (Bare Metal)

**Backend:**
```bash
cd backend
cp ../.env.example .env   # Optional: add GEMINI_API_KEY (works without it via deterministic fallback)
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (API docs at `http://127.0.0.1:8000/docs`).

### Option B: Local Docker Compose

```bash
cp .env.example .env
docker compose up --build
```
* **Frontend:** `http://localhost:3000`
* **Backend API & Swagger Docs:** `http://localhost:8000/docs`
* **Backend Health Check:** `http://localhost:8000/api/health`

### Option C: Deploy to Google Cloud Run (Cloud Shell)

```bash
chmod +x deploy.sh
./deploy.sh
```
`deploy.sh` automatically detects your active `gcloud` project, verifies billing, enables required APIs, sets up Artifact Registry & Secret Manager (`gemini-api-key`, `kyc-hmac-secret`), builds both containers via `cloudbuild.yaml`, deploys `urban-mobility-backend` and `urban-mobility-frontend` to `asia-south1` (scale-to-zero, `0–2` instances), and wires CORS + `BACKEND_URL` automatically.

---

## 8. Environment Variables

| Variable | Service | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Backend | `""` | Google Gemini API key (stored in Secret Manager in production). Falls back deterministically if unset. |
| `GEMINI_MODEL_FAST` | Backend | `gemini-2.5-flash` | Model for NL commute extraction, roster vision & grievance triage. |
| `GEMINI_MODEL_REASONING` | Backend | `gemini-2.5-pro` | Model for deeper operational reasoning. |
| `DATABASE_URL` | Backend | `sqlite:///./mahacommute.db` | SQLAlchemy DB connection string (`/app/data/mahacommute.db` in Docker). |
| `KYC_HMAC_SECRET` | Backend | Dev default | 32-byte secret for salted `HMAC-SHA256` DigiLocker KYC tokens. |
| `CORS_ORIGINS` | Backend | `http://localhost:5173,...` | Comma-separated allowed origins (auto-locked to Frontend Cloud Run URL in prod). |
| `APP_ENV` | Backend | `development` | `development` or `production`. |
| `PORT` | Both | `8080` | Listening port (automatically injected by Cloud Run). |
| `BACKEND_URL` | Frontend | `http://backend:8080` | Upstream backend URL used by Nginx `/api/` proxy. |
| `VITE_API_BASE_URL` | Frontend (Build) | `""` | Optional direct API origin; leave blank to use same-origin `/api` proxy. |

---

## 9. Post-Hackathon Cloud Resource Cleanup

To avoid ongoing charges after your demo/event:

```bash
gcloud run services delete urban-mobility-frontend --region=asia-south1 --quiet
gcloud run services delete urban-mobility-backend --region=asia-south1 --quiet
gcloud artifacts repositories delete urban-mobility-repo --location=asia-south1 --quiet
gcloud secrets delete gemini-api-key --quiet
gcloud secrets delete kyc-hmac-secret --quiet
```

---

## 10. Deep-Dive Documentation

* **[SPEC_AND_ARCHITECTURE.md](./docs/SPEC_AND_ARCHITECTURE.md):** Complete ER diagram, state machines, mathematical demand & link-load formulas, Pydantic Gemini schemas, and DPDP privacy boundaries.
* **[RESEARCH_PINK_LINE.md](./docs/RESEARCH_PINK_LINE.md):** Verified 23-station Pink Line dataset, rolling stock limits, District Court interchange data, Hinjawadi feeders, and global TDM benchmarks.

---

<div align="center">
Built with Google Gemini & Cloud Run for Pune Metro Line 3 commuters and operators — <strong>MahaCommute · MetroPulse AI</strong>.
</div>
