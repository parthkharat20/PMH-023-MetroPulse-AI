from pydantic import BaseModel, Field


class GeminiPlanExtract(BaseModel):
    workplace_name: str | None = None
    origin_station_id: str = Field(description="Official Pink Line station_id slug")
    dest_station_id: str = Field(description="Official Pink Line station_id slug")
    journey_date: str = Field(description="YYYY-MM-DD")
    arrival_deadline: str = Field(description="HH:MM 24h")
    flexibility_mins: int = Field(default=15, ge=0, le=60)
    working_days: list[str] = Field(default_factory=lambda: ["Mon", "Tue", "Wed", "Thu", "Fri"])
    wfh_days: list[str] = Field(default_factory=list)
    prefer_less_crowded: bool = True
    pending_station_note: str = ""


class GeminiGrievanceExtract(BaseModel):
    category: str = Field(
        description="Overcrowding | Service Delays | Feeder Connectivity | Excessive Waiting | Ticketing/Payments | Cleanliness | Equipment Outages | Accessibility | Safety Concerns | Suggestions"
    )
    priority: str = Field(description="P0 | P1 | P2 | P3 | P4")
    summary: str = Field(description="Concise 1-line operational summary")
    cluster_key: str = Field(description="Lowercase slug e.g. hinjawadi_feeder_delay")
    department: str = Field(description="Station Operations | Feeder Transport | AFC Ticketing | RPF Safety | Maintenance")


class JourneyPlanRequest(BaseModel):
    user_id: str
    prompt_text: str = ""
    journey_date: str | None = None


class JourneyCreateRequest(BaseModel):
    user_id: str
    origin_station_id: str
    dest_station_id: str
    journey_date: str
    arrival_deadline: str
    recommended_departure: str
    slot_bucket: str
    flexibility_mins: int = 15
    recurrence_days: list[str] = Field(default_factory=list)
    wfh_days: list[str] = Field(default_factory=list)
    passenger_hours_saved: float = 0.0
    optimizer_note: str = ""


class JourneyPatchRequest(BaseModel):
    action: str  # RESCHEDULE | CANCEL
    new_slot_bucket: str | None = None
    new_departure: str | None = None


class DigiLockerKycRequest(BaseModel):
    user_id: str
    consent_accepted: bool
    aadhaar_last4_demo: str = "4829"


class FaceEnrollRequest(BaseModel):
    user_id: str
    consent_accepted: bool
    image_base64: str


class VerificationCheckRequest(BaseModel):
    idempotency_key: str
    user_id: str
    journey_id: str | None = None
    station_id: str
    verification_method: str  # FACE | QR | ASSISTED
    image_base64: str | None = None
    qr_token: str | None = None


class OptimizeRequest(BaseModel):
    origin_station_id: str
    dest_station_id: str
    journey_date: str
    arrival_deadline: str
    flexibility_mins: int = 15
    step_free_required: bool = False


class RosterImportRequest(BaseModel):
    org_id: str
    station_id: str
    shift_date: str
    slot_bucket: str
    direction: str = "WESTBOUND_HINJAWADI"
    headcount: int
    flexible_pct: float = 0.35


class GrievanceCreateRequest(BaseModel):
    user_id: str
    station_id: str
    description: str
    is_women_sos: bool = False


class GrievanceStatusPatch(BaseModel):
    to_status: str
    note: str = ""
    actor_role: str = "GRIEVANCE_ADMIN"


class ScenarioRequest(BaseModel):
    additional_employees: int = 0
    metro_adoption_pct: float = 60.0
    shift_off_peak_pct: float = 20.0
    monsoon_surge_pct: float = 0.0
    activate_pending_4_stations: bool = False
    feeder_reschedule_demo: bool = False


class FeederApproveRequest(BaseModel):
    feeder_id: str
    approve: bool = True
