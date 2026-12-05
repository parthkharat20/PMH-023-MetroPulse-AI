# MahaCommute — Technical Specification & System Architecture

> **Target Network:** Pune Metro Pink Line (Line 3: Maan/Hinjawadi ↔ District Court)  
> **Core Strategy:** User-by-User Bottom-Up Scheduling + Deterministic Capacity Physics + Gemini AI  
> **Companion Docs:** [Main README (Layman Guide)](../README.md) · [Pune Pink Line Research Dossier](./RESEARCH_PINK_LINE.md)

---

## 1. End-to-End System Architecture Diagram

```mermaid
flowchart LR
    subgraph CLIENT["Client Layer (React 19 + Vite + Tailwind v4)"]
        direction TB
        C1["Commuter App (User-by-User NL + Roster Upload)"]
        C2["1st-Timer Pink Line Guided Navigation"]
        C3["Trust & Entry (DigiLocker KYC + Face Entry / QR)"]
        C4["Safety & Civic (1-Tap Women SOS + Complaints)"]
        C5["Company Interface (Bottom-Up K-Anonymous)"]
        C6["Metro Authority Command (Heatmap + Stepwise + What-If)"]
    end

    subgraph API["FastAPI Backend (Python 3.13 + Pydantic v2)"]
        direction TB
        R1["Router: Commuter & Identity"]
        R2["Router: Safety & Complaints"]
        R3["Router: Company & Authority"]
        ENG1["Deterministic Forecast Engine (NumPy / Pandas)"]
        ENG2["Stepwise Link-Load & Left-Behind Physics"]
        ENG3["Anti-Herd Green Window Optimizer"]
        ENG4["What-If Simulator Engine"]
    end

    subgraph AI["Google Gemini Layer (google-genai SDK)"]
        direction TB
        G1["gemini-2.5-flash: NL & Roster Image Parser (JSON Schema)"]
        G2["gemini-2.5-flash: Complaint Auto-Triage & Clustering"]
        G3["gemini-2.5-pro: What-If Operational Advisor Brief"]
        FB["Offline Rule-Based Fallback (Tunnel Resilience)"]
    end

    subgraph DATA["Persistence & Security"]
        direction TB
        DB["SQLAlchemy 2.0 (SQLite Local / Cloud SQL PostgreSQL)"]
        SEC["HMAC-SHA256 Tokenized KYC + Audit Logs"]
    end

    CLIENT -->|"REST JSON / Multipart Image"| API
    R1 --> ENG1
    R1 --> ENG3
    R3 --> ENG1
    R3 --> ENG2
    R3 --> ENG4
    R1 -->|"Structured Schema"| AI
    R2 -->|"Auto-Triage"| AI
    R3 -->|"Scenario Summary"| AI
    AI -.->|"Network Loss"| FB
    API --> DATA
```

---

## 2. Relational Database Schema (ER Diagram)

```mermaid
erDiagram
    STATIONS {
        int station_id PK
        int order_idx
        string station_name
        string landmark
        bool is_operational
        int cumulative_mins_from_maan
        bool has_adequate_parking
        bool is_interchange
        json feeder_routes_json
    }

    USERS {
        string user_id PK
        string display_name
        string workplace_tag
        int preferred_origin_id FK
        int preferred_dest_id FK
        int flexibility_mins
        float reliability_score
        int green_credits
        bool digilocker_verified
        string kyc_token_hash
        bool face_opted_in
        json face_descriptor_json
    }

    JOURNEY_TASKS {
        string task_id PK
        string user_id FK
        int origin_station_id FK
        int dest_station_id FK
        date journey_date
        string direction
        string office_arrival_time
        string recommended_boarding_time
        string slot_bucket
        json recurrence_days_json
        bool green_window_accepted
        string status
        string checkin_method
    }

    CHECK_INS {
        string checkin_id PK
        string task_id FK
        string user_id FK
        int station_id FK
        string method
        float match_confidence
        datetime checked_in_at
    }

    BASELINE_DEMAND {
        int id PK
        int station_id FK
        int hour
        string direction
        int historical_daily_avg
        int unscheduled_baseline
        int interchange_wave_est
    }

    SOS_ALERTS {
        string alert_id PK
        string user_id FK
        int station_id FK
        string category
        string note
        bool is_kyc_verified
        string status
        datetime created_at
    }

    COMPLAINTS {
        string complaint_id PK
        string user_id FK
        int station_id FK
        string raw_text
        string gemini_category
        string gemini_severity
        string gemini_summary
        string cluster_key
        string status
        datetime created_at
    }

    AUDIT_LOGS {
        string log_id PK
        string actor_role
        string action
        string resource
        datetime created_at
    }

    USERS ||--o{ JOURNEY_TASKS : "schedules"
    STATIONS ||--o{ JOURNEY_TASKS : "origin / dest"
    JOURNEY_TASKS ||--o{ CHECK_INS : "validates"
    USERS ||--o{ CHECK_INS : "performs"
    STATIONS ||--o{ BASELINE_DEMAND : "historical baseline"
    USERS ||--o{ SOS_ALERTS : "triggers"
    STATIONS ||--o{ SOS_ALERTS : "located at"
    USERS ||--o{ COMPLAINTS : "submits"
    STATIONS ||--o{ COMPLAINTS : "tags"
```

---

## 3. Core Lifecycle State Machines

### A. Commute Task & Green-Window State Flow

```mermaid
stateDiagram-v2
    [*] --> DraftParsed : "Gemini NL / Roster Image Parsed"
    DraftParsed --> PeakWarning : "Slot Corridor Load > 80%"
    DraftParsed --> Scheduled : "User Confirms Quiet Slot"
    PeakWarning --> GreenShifted : "User Accepts Anti-Herd Green Window (+25 Credits)"
    PeakWarning --> Scheduled : "Fixed Time User Keeps Slot (NCMC + Coach Tip)"
    GreenShifted --> CheckedInFace : "Opt-In Face Entry Gate Scan"
    GreenShifted --> CheckedInQR : "QR Gate Scan Fallback"
    Scheduled --> CheckedInFace : "Opt-In Face Entry Gate Scan"
    Scheduled --> CheckedInQR : "QR Gate Scan Fallback"
    Scheduled --> Cancelled : "User WFH / Cancellation (Updates P_u)"
    CheckedInFace --> [*] : "Reliability P_u Boosted + Live Demand Updated"
    CheckedInQR --> [*] : "Reliability P_u Boosted + Live Demand Updated"
```

### B. Women SOS Emergency Dispatch Flow

```mermaid
stateDiagram-v2
    [*] --> Open : "1-Tap SOS Triggered (Station + KYC Badge Attached)"
    Open --> Acknowledged : "Metro Authority Ops Views Alert"
    Acknowledged --> RPFDispatched : "Station Security / RPF Dispatched"
    RPFDispatched --> Resolved : "Commuter Confirmed Safe"
    Resolved --> [*]
```

---

## 4. Deterministic Forecasting, Stepwise Load & Anti-Herd Math

All quantitative figures are calculated strictly in Python (`forecast_engine.py`), never generated by an LLM.

### 4.1 User-by-User Demand Estimation ($S$, $S_{\text{eff}}$, $U_{\text{adj}}$, $D$)

For station $s$, direction $d \in \{\text{WESTBOUND\_HINJAWADI}, \text{EASTBOUND\_CITY}\}$, and 15-minute slot $t$:

1. **Scheduled Count ($S$) and Effective Expected Show-Ups ($S_{\text{eff}}$):**
   $$S(s,d,t) = |\mathcal{T}_{s,d,t}|$$
   $$S_{\text{eff}}(s,d,t) = \sum_{u \in \mathcal{T}_{s,d,t}} \operatorname{clip}\!\left(P_u \cdot m_{\text{dow}} \cdot m_{\text{weather}},\; 0.50,\; 0.98\right)$$
   where each individual commuter carries their own dynamic reliability probability $P_u$ (default `0.88`, incremented `+0.02` on check-in and decremented `-0.05` on late no-show/cancellation).

2. **De-Duplicated Unscheduled Residual ($U_{\text{adj}}$):**
   $$U_{\text{adj}}(s,d,t) = \max\!\left(0,\; B_{\text{hist}}(s,d,t) \cdot m_{\text{event}} - \alpha \cdot S_{\text{eff}}(s,d,t)\right)$$
   where $\alpha = 0.65$ ensures riders who adopt MahaCommute are subtracted from the unscheduled pool rather than counted twice.

3. **Predicted Total Demand & Confidence Interval (`[p10, p50, p90]`):**
   $$D_{p50}(s,d,t) = S_{\text{eff}}(s,d,t) + U_{\text{adj}}(s,d,t)$$
   $$\sigma(s,d,t) = \sqrt{\sum_{u \in \mathcal{T}_{s,d,t}} P_u(1 - P_u) + (0.12 \cdot U_{\text{adj}}(s,d,t))^2}$$
   $$p10 = \max(0,\; D_{p50} - 1.28\sigma), \qquad p90 = D_{p50} + 1.28\sigma$$

### 4.2 Stepwise Corridor Link-Load & "Left-Behind" Calculation

Walking sequentially along the 23 stations $s_1 \rightarrow s_{23}$ in direction $d$ for time step $t$:

$$L_{\text{onboard}}(s_i, d, t) = L_{\text{onboard}}(s_{i-1}, d, t) + \text{Board}(s_i, d, t) - \text{Alight}(s_i, d, t)$$

Compare onboard load against verified **3-coach Alstom Metropolis** 15-minute capacity $C_{15}(t) = 1{,}000 \times f_{15}(t)$ (`3,000 pax / 15-min` at 5-min peak headway = `12,000 PPHPD` hourly ceiling):

$$\text{Load Factor}(s_i, d, t) = \frac{L_{\text{onboard}}(s_i, d, t)}{C_{15}(t)}$$
$$\text{Left-Behind Risk}(s_i, d, t) = \max\!\left(0,\; L_{\text{onboard}}(s_i, d, t) - C_{15}(t)\right)$$

| Load Factor | Category Badge | Operational Interpretation |
| :--- | :--- | :--- |
| `< 45%` | **Low** | Abundant seating across all 3 coaches |
| `45% – 70%` | **Moderate** | Comfortable standing/seating mix |
| `70% – 85%` | **Busy** | Seats full; Green Window nudges recommended |
| `85% – 100%` | **High** | Dense crowding; anti-herd shifting active |
| `> 100%` | **Critical** | **Platform Left-Behind Cascade** — riders wait for next train |

### 4.3 Anti-Herd Green Window Allocator

1. Check max segment load factor $\text{LF}_{\max}$ across the commuter's exact origin $\rightarrow$ destination legs on target slot $t_0$.
2. If $\text{LF}_{\max} > 0.80$ and `user.flexibility_mins > 0`, scan candidate 15-min slots $t_k \in [t_0 - \text{flex}, t_0 + \text{flex}]$ bounded within `06:00–22:30`.
3. **Anti-Herd Guard:** Discard any candidate slot $t_k$ whose current committed load factor is already `> 0.78`. Rank remaining valid slots by lowest load factor + smallest time offset. Thus flexible riders stagger automatically across `08:15`, `08:30`, `09:15`, `09:30` without creating a secondary rush.

---

## 5. Gemini API Contracts (`google-genai`)

```python
from pydantic import BaseModel, Field

class ParsedScheduleSchema(BaseModel):
    workplace_name: str | None = None
    origin_station_exact: str = Field(description="Exact official station name from 23 Pink Line stations")
    dest_station_exact: str = Field(description="Exact official station name from 23 Pink Line stations")
    office_arrival_time: str = Field(description="HH:MM 24-hour time")
    working_days: list[str]
    wfh_days: list[str]
    pending_station_warning: bool
    disambiguation_reason: str

class ComplaintTriageSchema(BaseModel):
    category: str = Field(description="DUAL_QR_QUEUE | FEEDER_DELAY | PARKING_DEFICIT | OVERCROWDING | SAFETY | INFRA")
    severity: str = Field(description="LOW | MEDIUM | HIGH | CRITICAL")
    ops_summary: str = Field(description="Single concise actionable sentence for Metro Authority")
    cluster_key: str = Field(description="Normalized issue slug for grouping duplicates")
```

* **Model Routing:** `gemini-2.5-flash` handles NL scheduling, multimodal roster image extraction, and complaint auto-triage (`temperature=0.1`). `gemini-2.5-pro` synthesizes operational What-If briefings strictly from deterministic JSON diffs.
* **Tunnel Resilience:** If cellular connectivity drops underground (e.g., Civil Court concourse), `gemini_service.py` catches transport errors and invokes a deterministic regex/keyword resolver + rule-based complaint tagger so the user flow never crashes.

---

## 6. Privacy, Security & DPDP Compliance Design

| Feature | Privacy / Security Mechanism |
| :--- | :--- |
| **DigiLocker-Based Aadhaar KYC** | Never stores raw Aadhaar numbers. Generates salted `HMAC-SHA256` token (`kyc_token_hash`), flips `digilocker_verified = True`, discards sensitive input immediately, and writes an entry to `audit_logs`. |
| **Face Entry Check-In** | Strictly **opt-in** alongside mandatory **QR Check-In** fallback. Stores only an anonymized feature signature with 1-click **"Revoke & Delete Face Profile"** that immediately clears data and logs revocation. |
| **Women SOS Isolation** | SOS alerts route **exclusively** to Metro Authority Ops for security/RPF dispatch. Corporate interfaces never receive individual SOS records or personal trip histories. |
| **Bottom-Up Company View** | Aggregates self-tagged individual users **only** when cohort size satisfies k-anonymity threshold (`k >= 5` demo / `k >= 20` production). Zero HR file uploads required. |

---

## 7. Complete REST API Specification

| Domain | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Network** | `GET` | `/api/stations` | Returns 23 verified stations, active/pending status, parking flags, feeders |
| **Commuter** | `GET` | `/api/users/{user_id}` | Returns user profile, reliability $P_u$, green credits, KYC & face status |
| **Identity** | `POST` | `/api/users/{user_id}/kyc/digilocker` | Executes tokenized DigiLocker consent verification |
| **Identity** | `POST` / `DELETE` | `/api/users/{user_id}/face/enroll` | Enrolls or immediately purges opt-in Face Entry descriptor |
| **AI Planner** | `POST` | `/api/ai/parse-schedule` | Parses NL text or roster screenshot $\rightarrow$ station resolution + Green Window offer |
| **Tasks** | `GET` / `POST` / `PATCH` | `/api/tasks` | Lists, saves, modifies, or cancels commute tasks; recalculates demand live |
| **Gate** | `POST` | `/api/checkin` | Validates `FACE_ENTRY` or `QR` check-in; boosts $P_u$ & updates $S_{\text{eff}}$ |
| **Guidance** | `GET` | `/api/navigation/first-timer` | Compiles step-by-step Pink Line navigation, NCMC tips & skipped-station alerts |
| **Safety** | `GET` / `POST` / `PATCH` | `/api/sos` | Triggers 1-tap Women SOS or updates Authority RPF dispatch status |
| **Civic** | `GET` / `POST` | `/api/complaints` | Submits commuter complaint $\rightarrow$ Gemini auto-triages & clusters |
| **Company** | `GET` | `/api/company/{name}/analytics` | Bottom-up k-anonymous shift waves, Scope-3 CO₂ saved, stagger simulator |
| **Authority** | `GET` | `/api/authority/heatmap` | 23$\times$17 Station-Hour demand matrix with $S, S_{\text{eff}}, U_{\text{adj}}, D$ |
| **Authority** | `GET` | `/api/authority/stepwise` | Time-step (`06:00–22:00`) link loads, Left-Behind risk & PMPML feeder alerts |
| **Authority** | `POST` | `/api/authority/what-if` | Runs scenario deltas (`staff_delta`, `stagger_pct`, `monsoon`, `open_pending_4`) + Gemini brief |

---

## 8. Google Cloud Run Single-Container Deployment

1. **Multi-Stage `Dockerfile`:** Node 22 Alpine builds the React + Tailwind v4 SPA (`frontend/dist`) $\rightarrow$ Python 3.13 Slim + `uv` installs backend dependencies and copies `dist/` into `/app/static`. FastAPI serves `/api/*` and falls back to `index.html` for SPA routes on port `8080`.
2. **Production Services:**
   * **Cloud Run:** Hosts unified FastAPI + React container (`asia-south1`).
   * **Cloud SQL (PostgreSQL):** Activated automatically via `DATABASE_URL` env var.
   * **Secret Manager:** Injects `GEMINI_API_KEY` and `KYC_HMAC_SECRET` safely at runtime.

---

## 9. Seamless User Interface & UX Architecture

To ensure everyday commuters actually adopt **MahaCommute** on Day 1, the interface follows a **Progressive Disclosure & Zero-Form** model:

1. **One-Box Home Screen:** Instead of multi-step dropdowns, the primary entry point is a single natural-language input (*"Where & when do you need to reach?"*) paired with **Roster Screenshot Upload** and **3 One-Tap Quick Chips** (*"Infosys Ph-2 by 10 AM"*, *"1st Time on Pink Line"*, *"Report Issue"*).
2. **Live "My Next Ride" Strip:** Displays one calm summary card at the top of the Commuter Portal: `Leave Home 08:35 AM -> Board 08:52 AM (District Court) -> Coach 1 -> NCMC Fast-Lane -> Feeder M-14`, with a 1-tap **"Gate Check-In (Face / QR)"** button.
3. **Progressive Trust (Never Gatekeeping):** Users can plan commutes immediately without mandatory sign-up walls. **DigiLocker KYC** and **Opt-In Face Entry** appear as an optional *"Skip Gate Queues"* upgrade after their first schedule.
4. **Side-by-Side 1-Tap Green Window Swap:** Crowding alerts present a simple 2-card comparison (`08:50 AM • 94% Full` vs. `08:25 AM • 61% Full • Seat Likely +25 Credits`) with a single **Switch** button.
5. **Contextual Safety & 10-Second Civic Action:** A persistent Crimson **`Women SOS`** pill opens 4 zero-typing emergency tiles; late-evening journeys (`> 20:30`) automatically surface a **Safe-Coach & Lit-Exit** badge; complaints use 5 visual icon tiles auto-triaged by Gemini.
