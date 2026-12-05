# MahaCommute — Pune Metro Pink Line Intelligence

**Predict. Plan. Move.**  
*Build with Gemini: Pune Metro Edition · Track: Urban Mobility*

> **"Google Maps tells you where the train is right now. MahaCommute tells Pune Metro who is getting on tomorrow—and smooths out the rush before anyone gets stuck on the platform."**

---

## 1. What Is MahaCommute? (In Plain English)

Every weekday morning, thousands of commuters along **Pune Metro’s Pink Line (Maan / Hinjawadi ↔ District Court)** try to squeeze onto **3-coach trains that hold ~1,000 passengers max**.

Right now, two everyday problems happen simultaneously:
1. **Commuters fly blind:** Nobody knows if the 8:50 AM train at **Wakad Chowk** will already be packed full before it even arrives—leaving people standing on the platform or stuck in **District Court dual-QR ticket lines**.
2. **Metro & Feeder Buses react too late:** Pune Metro and **PMPML / MetroZip** shuttle buses only find out a station is jammed *after* crowds pile up outside the gate—and waiting 12 months for IT companies to share employee HR schedules isn't realistic.

### Our Approach: **User-by-User (Zero Corporate Dependency)**
Instead of waiting for big IT firms to sign partnerships, **MahaCommute goes directly commuter by commuter**:
* **For Everyday Commuters:** You tell Gemini your travel plan in plain English (or upload a screenshot of your weekly work roster) in 10 seconds. In return, you get exact **door-to-desk timing**, **step-by-step first-timer help**, **1-tap Women SOS safety**, optional **hands-free Face Entry check-in**, and **Green Window points** when you shift 20–30 minutes out of crowded trains.
* **For Pune Metro & Feeder Operators:** All those individual commuter plans combine anonymously with historical ridership into a **live crystal ball**—showing **station-by-station heatmaps**, **stepwise train fullness**, **where riders risk being left behind**, and **how many PMPML/MetroZip shuttles to stage at each Hinjawadi stop**.

---

## 2. Why Pune Metro Pink Line Needs This Right Now (Verified Dec 2026 Facts)

Based on operational data verified as of **December 5, 2026** (see full field dossier in [RESEARCH_PINK_LINE.md](./docs/RESEARCH_PINK_LINE.md)):

* **19 of 23 Stations Are Open Today:** Commercial service launched **Nov 4, 2026** (17 stations) and added **Balewadi High Street** & **Balewadi Phata** on **Nov 25, 2026**. Four stations (**Baner Gaon**, **Baner Pashan Link Road**, **Bhosale Nagar**, **Shivaji Nagar Line 3**) are still pending until **Jan 2027**—meaning trains pass through them non-stop, confusing first-time riders.
* **Hard 3-Coach Ceiling:** Pink Line runs **3-coach Alstom Metropolis trains (~1,000 pax max)**. At **5-minute peak headways**, maximum directional capacity is **12,000 passengers/hour/direction** against Hinjawadi IT Park's **450,000–500,000 daily workforce**.
* **Early Ridership Surge:** Line 3 crossed **~50,000 daily riders** (1.1M+ journeys in 27 days) and pushed **+15,000–20,000 interchange riders/day** onto Maha Metro Lines 1 & 2 at **District Court**.
* **District Court Dual-System Bottleneck:** Lines 1 & 2 (**Maha Metro**) and Line 3 (**PITCMRL / Keolis**) currently run separate QR clearing systems—causing ticket-gate slowdowns unless commuters use the **One Pune NCMC card**.
* **Last-Mile & Parking Reality:** **PMPML** runs 11–12 feeder bus routes and **HIA** relaunched **MetroZip** shuttles, yet commuters face irregular bus timing and **severe parking shortages** at **Wakad Chowk** and **Balewadi**.

---

## 3. End-to-End Workflow (For Everyday People)

How a normal commuter, a first-time rider, a workplace team, and a Pune Metro controller interact inside **MahaCommute**:

```mermaid
flowchart TD
    START(["Commuter Opens MahaCommute"]) --> TRUST["Optional Fast Trust Setup: DigiLocker KYC Token + Opt-In Face Entry or QR"]
    TRUST --> INPUT["Type Plan in Plain English OR Upload Roster Screenshot"]
    INPUT --> GEMINI["Gemini AI Maps Workplace to Exact Pink Line Stop + Skips WFH Days"]
    GEMINI --> CHECK{"Is Train > 80% Full on Your Route?"}

    CHECK -->|"Yes & User Is Flexible"| GREEN["Anti-Herd Green Window Offer: Shift 20-30m for Seat + Green Credits"]
    CHECK -->|"No OR Fixed Time"| CONFIRM["Door-to-Desk Timeline + One Pune NCMC & Safe-Coach Tip"]
    GREEN --> CONFIRM

    CONFIRM --> SAVE["User Confirms Task -> Live Database Updates Instantly"]
    SAVE --> GUIDE["1st-Timer Guided Navigation: 4 Skipped Stops + District Court Walk + Feeder Bus"]
    SAVE --> GATE["At Station: Hands-Free Face Entry Check-In OR QR Scan"]

    GATE -->|"Updates Reliability Score P_u"| ENGINE["Deterministic Python Engine + Stepwise Link-Load Physics"]
    SAVE --> ENGINE

    START --> SAFETY["1-Tap Women SOS Button OR Submit Complaint (Auto-Triaged by Gemini)"]
    SAFETY --> CMD["Metro Authority Command Centre"]
    ENGINE --> CMD

    CMD --> VIEWS["Live 23-Station Heatmap + Stepwise Corridor Bar + PMPML Feeder Alerts + What-If Sim"]
    ENGINE --> CORP["Company View (Bottom-Up Anonymous Rollup: Shift Waves + CO2 Saved)"]
```

---

## 4. End-to-End System Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite + Tailwind v4 (Commuter | 1st-Timer | Company | Metro Ops)"] -->|"JSON & Image Upload"| API["FastAPI Backend (Python 3.13 + Pydantic v2)"]
    API -->|"NL Parse, Roster Vision, Complaint Triage, Ops Brief"| GEM["Google Gemini API (google-genai: Flash & Pro)"]
    API -->|"Deterministic Forecast, Stepwise Load, Anti-Herd Math"| PY["NumPy / Pandas Capacity Engine"]
    API -->|"SQLAlchemy 2.0"| DB["SQLite (Local) / PostgreSQL (Cloud SQL)"]
    API -->|"Tokenized KYC & Audit"| SEC["HMAC-SHA256 Privacy Boundary"]
```

### Live Feedback Sequence: One Tap on Commuter's Phone Updates Metro Ops

```mermaid
sequenceDiagram
    actor Priya as "Commuter (Priya - Infosys Ph2)"
    participant App as "React Frontend"
    participant API as "FastAPI + Python Engine"
    participant Gemini as "Gemini 2.5 Flash"
    participant Ops as "Metro Authority Command"

    Priya->>App: "Infosys Phase 2 by 10 AM from District Court, Wed WFH"
    App->>API: POST /api/ai/parse-schedule
    API->>Gemini: Extract structured JSON + map Infosys Ph2 -> Hinjawadi Ph-II Circle-II
    Gemini-->>API: Validated ParsedSchedule JSON
    API->>API: Check 08:50 AM Link Load -> 94% Full at Wakad (Left-Behind Risk!)
    API-->>App: Offer 08:25 AM Anti-Herd Green Window (61% load, +25 credits)
    Priya->>App: Taps "Accept 08:25 AM Green Window"
    App->>API: POST /api/tasks
    API->>API: Recompute Stepwise Load & Feeder Bus Needs
    Ops-->>Ops: Live Heatmap Cools 08:50 Peak & Updates Infosys Ph2 Shuttle Count
```

---

## 5. What the Commuter Actually Sees (Seamless UX Design)

A normal person shouldn't have to learn transit jargon or fill out 10-field forms. **MahaCommute** is designed to feel effortless:

1. **One-Box Home Screen (Zero Forms):** Open the app and see one friendly box: *"Where & when do you need to reach?"* — type in plain English, snap a roster screenshot, or tap a quick starter chip (*"Infosys Ph-2 by 10 AM"*, *"First time on Pink Line"*).
2. **Live "My Next Ride" Card:** One calm strip at the top showing your entire trip at a glance:
   `Leave Home 08:35 AM` $\rightarrow$ `Board 08:52 AM (District Court)` $\rightarrow$ `Coach 1` $\rightarrow$ `Use One Pune NCMC` $\rightarrow$ `PMPML Feeder outside Exit B`, plus a **1-Tap Gate Check-In (Face or QR)** button.
3. **1-Tap Green Window Swap:** If your train looks packed, you get a clean side-by-side comparison (`08:50 AM: 94% Full` vs. `08:25 AM: 61% Full • Seat Likely +25 Credits`) — tap **Switch** once and you're done.
4. **No Forced Sign-Up Walls:** You can plan your ride and view first-timer directions immediately. **DigiLocker KYC** and **Face Entry** are offered optionally *after* your first trip as a 1-tap *"Skip Gate Queues"* upgrade.
5. **1-Tap Safety & 10-Second Civic Feedback:**
   * A **Red `SOS` button** stays pinned at the top of every screen — 1 tap opens 4 quick emergency tiles (no typing needed in a panic).
   * Trips after **8:30 PM** automatically show a **Safe-Coach (Front Car) & Well-Lit Exit** badge.
   * Reporting a delayed feeder bus or crowded coach takes **2 taps** using visual icon tiles.

---

## 6. Every Feature Explained Simply

### A. For Individual Commuters (`User-by-User`)
1. **Gemini Intelligent Task Scheduling:** Type naturally (*"Reach Wipro Phase 2 by 9:30 AM from Aundh, Mon–Thu"*) or snap a photo of your weekly office roster. Gemini resolves the **exact active station** (out of 8 Hinjawadi/Maan stops), skips WFH/holidays, and asks you to confirm before saving.
2. **Anti-Herd "Green Window" Nudges:** Instead of telling *everyone* to take the 8:30 AM train (which just creates a jam at 8:30 AM!), MahaCommute staggers flexible commuters individually (`8:15 AM`, `8:30 AM`, `9:15 AM`) so seats stay open and peaks stay flat.
3. **1st-Time Commuter Guided Navigation:** Built specifically for first-time Pink Line riders—alerts you about the **4 non-stop pending stations**, guides your **150m District Court interchange walk**, warns when to use the **One Pune NCMC card** instead of Dual-QR tickets, and shows the exact **PMPML / MetroZip feeder bus** outside your exit gate.
4. **DigiLocker-Based Aadhaar Verification (Zero Raw Data Saved):** Optional 1-tap DigiLocker consent flow creates an encrypted **HMAC-SHA256 KYC badge** without ever storing Aadhaar numbers.
5. **Opt-In Face Entry Check-In + QR Fallback:** Consenting commuters can breeze through station entry via webcam/photo **Face Entry Check-In** (like *DigiYatra*)—or always use the standard **QR Check-In**. One tap deletes your face profile anytime.
6. **1-Tap Women SOS + Safe-Coach Mode:** Always visible in the top bar. Sends an instant verified alert (with station, direction, and KYC trust badge) straight to **Metro Authority Ops** to dispatch RPF/station security. Late-evening commuters (`> 8:30 PM`) automatically get **Front-Coach (near operator) & well-lit exit** tips.
7. **Gemini-Triaged Complaint Register:** Report crowded coaches, missing feeder buses, dual-QR delays, or lack of parking in 10 seconds. Gemini automatically classifies severity and groups duplicate reports for station managers.

### B. For Workplaces (`Company Interface` — Zero HR Uploads Needed)
* **Bottom-Up Collective Insights:** Individual riders optionally tag their workplace (`Infosys`, `Wipro`, `TCS`, etc.). Once a threshold of commuters join, MahaCommute automatically generates an **anonymized shift-wave dashboard**—showing peak arrival pressure, **Scope-3 CO₂ avoided**, and how staggering shifts by 30 minutes cuts crowding—without exposing any employee's personal schedule.

### C. For Pune Metro & Feeder Operators (`Metro Authority Command Centre`)
* **23-Station × Hour `Heatmap`:** Clearly separates **Scheduled ($S$)**, **Expected Show-ups ($S_{\text{eff}}$)**, **Unscheduled Riders ($U_{\text{adj}}$)**, and **Total Forecast ($D$)** with `[p10–p90]` confidence intervals across all 19 active + 4 upcoming stations.
* **`Stepwise Heatmap` (Corridor Physics + Time Scrubber):** Drag the `06:00 → 22:00` slider to watch morning/evening rush waves move station-by-station against the **1,000-pax 3-coach limit**, pinpointing exact **Platform Left-Behind Risk** (e.g., Wakad Chowk).
* **PMPML & MetroZip Feeder Dispatch Alerts:** Tells shuttle operators *how many* buses to stage at `Hinjawadi Phase II - Circle II` or `Maan` 15 minutes before the metro wave arrives.
* **AI What-If Simulator:** Test *"What if 500 extra IT staff commute tomorrow?"*, *"Monsoon road flooding spike"*, or **"Jan 2027: Activate the 4 Pending Stations (`Baner Gaon`, `Shivaji Nagar`, etc.)"**—with deterministic Python math and a plain-English Gemini operational action brief.

---

## 7. Tech Stack

* **Frontend:** React 19 · Vite · TypeScript · Tailwind CSS v4 · Lucide React · Recharts · `qrcode.react`
* **Backend:** Python 3.13 (`uv`) · FastAPI · Pydantic v2 · SQLAlchemy 2.0 · NumPy · Pandas
* **AI:** Google `google-genai` SDK (`gemini-2.5-flash` & `gemini-2.5-pro`) with strict Pydantic JSON Schemas + offline tunnel fallback
* **Database:** SQLite (local/hackathon) $\leftrightarrow$ PostgreSQL / Cloud SQL (`DATABASE_URL`)
* **Hosting:** Multi-stage `Dockerfile` $\rightarrow$ Google Cloud Run (`asia-south1`)

---

## 8. Repository Structure

```text
Maha-Metro/
├── README.md                         # Layman guide, UX design, workflows & architecture
├── .gitignore                        # Secret, venv, DB & build exclusions
├── .env.example                      # Environment variable template
└── docs/
    ├── SPEC_AND_ARCHITECTURE.md      # Full ER diagram, state flows, math, UX & API contracts
    └── RESEARCH_PINK_LINE.md         # Verified Dec 2026 Pink Line & global TDM research
```

---

## 9. Documentation Index

* **[SPEC_AND_ARCHITECTURE.md](./docs/SPEC_AND_ARCHITECTURE.md):** Complete ER database diagram, task/SOS state machines, deterministic `D = Σ P_u + U_adj` & Stepwise Link-Load equations, Pydantic Gemini schemas, DPDP security boundaries, REST endpoints, seamless UX architecture, and Cloud Run deployment spec.
* **[RESEARCH_PINK_LINE.md](./docs/RESEARCH_PINK_LINE.md):** Verified 23-station Pink Line table (19 active vs. 4 Jan-2027 stations), rolling stock limits, District Court interchange data, Hinjawadi feeder routes, and global demand-shaping case studies (Singapore, Hong Kong, Tokyo, BART).

---

## 10. Production Deployment (Docker & Google Cloud Run)

### Deployment Architecture

```text
Internet / Browser
       │
       ▼
urban-mobility-frontend (Cloud Run · asia-south1 · nginx-unprivileged · 512 MiB · 0–2 instances)
   ├── Serves React 19 + Vite static bundle (/)
   ├── Healthcheck (/healthz)
   └── Proxies /api/* (incl. SSE /api/events) ──► urban-mobility-backend
                                                          │
                                                          ▼
                                     urban-mobility-backend (Cloud Run · asia-south1 · FastAPI · 1 GiB · 0–2 instances)
                                        ├── Python 3.13 + NumPy/Pandas + SQLAlchemy 2.0 (SQLite / Cloud SQL)
                                        ├── In-process Gemini AI Service (google-genai)
                                        ├── Healthcheck (/api/health, /healthz) & Swagger (/docs)
                                        └── Secrets injected via Google Secret Manager
```

### Environment Variables Reference

| Variable | Service | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Backend | `""` | Google Gemini API key (stored in Secret Manager `gemini-api-key` in prod). Falls back deterministically if unset. |
| `GEMINI_MODEL_FAST` | Backend | `gemini-2.5-flash` | Gemini model for NL commute parsing, vision & grievance triage. |
| `GEMINI_MODEL_REASONING` | Backend | `gemini-2.5-pro` | Gemini model for complex reasoning tasks. |
| `DATABASE_URL` | Backend | `sqlite:////app/data/mahacommute.db` | SQLAlchemy DB URL (SQLite inside container or PostgreSQL). |
| `KYC_HMAC_SECRET` | Backend | dev fallback | 32-byte secret for salted HMAC-SHA256 DigiLocker tokens (`kyc-hmac-secret` in Secret Manager). |
| `CORS_ORIGINS` | Backend | `http://localhost:5173,...` | Comma-separated allowed CORS origins (automatically locked to the Frontend Cloud Run URL by `deploy.sh`). |
| `APP_ENV` | Backend | `development` | `development` or `production`. |
| `PORT` | Both | `8080` | Injected automatically by Google Cloud Run. |
| `BACKEND_URL` | Frontend | `http://backend:8080` | Target URL used by Nginx `/api/` reverse proxy. |
| `VITE_API_BASE_URL` | Frontend (Build) | `""` | Optional direct API origin; leave empty to use same-origin `/api` proxy. |

### Local Docker Compose

```bash
cp .env.example .env
# Optionally set GEMINI_API_KEY in .env
docker compose up --build
```
* Frontend: `http://localhost:3000`
* Backend API & Swagger Docs: `http://localhost:8000/docs`
* Health checks: `http://localhost:8000/api/health` and `http://localhost:3000/healthz`

### One-Command Google Cloud Run Deployment (Cloud Shell)

Target project: `gdp-event-dwwiy5` · Region: `asia-south1`

```bash
chmod +x deploy.sh
./deploy.sh
```

### Post-Hackathon Resource Cleanup (Cost Protection)

```bash
gcloud run services delete urban-mobility-frontend --region=asia-south1 --project=gdp-event-dwwiy5 --quiet
gcloud run services delete urban-mobility-backend --region=asia-south1 --project=gdp-event-dwwiy5 --quiet
gcloud artifacts repositories delete urban-mobility-repo --location=asia-south1 --project=gdp-event-dwwiy5 --quiet
gcloud secrets delete gemini-api-key --project=gdp-event-dwwiy5 --quiet
gcloud secrets delete kyc-hmac-secret --project=gdp-event-dwwiy5 --quiet
```

---

*Built with Gemini for Pune Metro Pink Line commuters and operators — **MahaCommute**.*
