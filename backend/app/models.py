from datetime import datetime
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Station(Base):
    __tablename__ = "stations"

    station_id: Mapped[str] = mapped_column(String(48), primary_key=True)
    order_idx: Mapped[int] = mapped_column(Integer, unique=True, index=True)
    station_name: Mapped[str] = mapped_column(String(120), unique=True)
    landmark: Mapped[str] = mapped_column(String(160))
    is_operational: Mapped[bool] = mapped_column(Boolean, default=True)
    cumulative_mins_from_maan: Mapped[int] = mapped_column(Integer)
    has_adequate_parking: Mapped[bool] = mapped_column(Boolean, default=True)
    step_free_accessible: Mapped[bool] = mapped_column(Boolean, default=True)
    is_interchange: Mapped[bool] = mapped_column(Boolean, default=False)
    feeder_routes_json: Mapped[list] = mapped_column(JSON, default=list)
    campus_tags_json: Mapped[list] = mapped_column(JSON, default=list)


class Organization(Base):
    __tablename__ = "organizations"

    org_id: Mapped[str] = mapped_column(String(48), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    office_station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"))
    enrolled_employees: Mapped[int] = mapped_column(Integer, default=1000)
    metro_adoption_pct: Mapped[float] = mapped_column(Float, default=0.60)
    flexible_window_mins: Mapped[int] = mapped_column(Integer, default=30)
    hybrid_wfh_days_json: Mapped[list] = mapped_column(JSON, default=list)
    source_label: Mapped[str] = mapped_column(String(48), default="SYNTHETIC_DEMO")


class User(Base):
    __tablename__ = "users"

    user_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(160), unique=True)
    role: Mapped[str] = mapped_column(String(32), default="PASSENGER")
    organization_id: Mapped[str | None] = mapped_column(ForeignKey("organizations.org_id"), nullable=True)
    preferred_origin_id: Mapped[str | None] = mapped_column(ForeignKey("stations.station_id"), nullable=True)
    preferred_dest_id: Mapped[str | None] = mapped_column(ForeignKey("stations.station_id"), nullable=True)
    flexibility_mins: Mapped[int] = mapped_column(Integer, default=30)
    step_free_required: Mapped[bool] = mapped_column(Boolean, default=False)
    language: Mapped[str] = mapped_column(String(8), default="en")
    reliability_score: Mapped[float] = mapped_column(Float, default=0.90)
    green_credits: Mapped[int] = mapped_column(Integer, default=100)
    digilocker_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    kyc_token_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    consent_face_checkin: Mapped[bool] = mapped_column(Boolean, default=False)
    consent_telemetry: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class BiometricTemplate(Base):
    """Isolated biometric template store separated from general mobility tables."""
    __tablename__ = "biometric_templates"

    template_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.user_id"), unique=True, index=True)
    feature_vector_json: Mapped[list] = mapped_column(JSON)
    adapter_mode: Mapped[str] = mapped_column(String(48), default="SIMULATED_DEMO_ADAPTER")
    consent_text_version: Mapped[str] = mapped_column(String(32), default="v1.0-dpdp-opt-in")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    consented_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class Journey(Base):
    __tablename__ = "journeys"

    journey_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.user_id"), index=True)
    organization_id: Mapped[str | None] = mapped_column(ForeignKey("organizations.org_id"), nullable=True)
    origin_station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"))
    dest_station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"))
    journey_date: Mapped[str] = mapped_column(String(20), index=True)
    direction: Mapped[str] = mapped_column(String(32))
    arrival_deadline: Mapped[str] = mapped_column(String(10))
    recommended_departure: Mapped[str] = mapped_column(String(10))
    slot_bucket: Mapped[str] = mapped_column(String(10), index=True)
    recurrence_days_json: Mapped[list] = mapped_column(JSON, default=list)
    wfh_days_json: Mapped[list] = mapped_column(JSON, default=list)
    flexibility_mins: Mapped[int] = mapped_column(Integer, default=15)
    status: Mapped[str] = mapped_column(String(24), default="CONFIRMED", index=True)
    estimated_duration_mins: Mapped[int] = mapped_column(Integer, default=35)
    estimated_fare_inr: Mapped[int] = mapped_column(Integer, default=45)
    passenger_hours_saved: Mapped[float] = mapped_column(Float, default=0.0)
    optimizer_note: Mapped[str] = mapped_column(String(280), default="")
    qr_token: Mapped[str] = mapped_column(String(80))
    source: Mapped[str] = mapped_column(String(24), default="USER_CONFIRMED")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class CheckInEvent(Base):
    __tablename__ = "checkin_events"

    event_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    idempotency_key: Mapped[str] = mapped_column(String(96), unique=True, index=True)
    journey_id: Mapped[str | None] = mapped_column(ForeignKey("journeys.journey_id"), nullable=True, index=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.user_id"), index=True)
    station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"))
    event_type: Mapped[str] = mapped_column(String(24))  # CHECK_IN | CHECK_OUT
    verification_method: Mapped[str] = mapped_column(String(24))  # FACE | QR | ASSISTED
    verification_status: Mapped[str] = mapped_column(String(24))  # VERIFIED | FALLBACK_QR | FAILED
    match_confidence: Mapped[float] = mapped_column(Float, default=1.0)
    adapter_label: Mapped[str] = mapped_column(String(48), default="SIMULATED_DEMO_ADAPTER")
    scheduled_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    occurred_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    arrival_offset_minutes: Mapped[int] = mapped_column(Integer, default=0)
    elapsed_station_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source: Mapped[str] = mapped_column(String(24), default="DEMO")


class EmployeeRoster(Base):
    __tablename__ = "employee_rosters"

    roster_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    organization_id: Mapped[str] = mapped_column(ForeignKey("organizations.org_id"), index=True)
    station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"))
    shift_date: Mapped[str] = mapped_column(String(20), index=True)
    slot_bucket: Mapped[str] = mapped_column(String(10), index=True)
    direction: Mapped[str] = mapped_column(String(32))
    headcount: Mapped[int] = mapped_column(Integer)
    flexible_pct: Mapped[float] = mapped_column(Float, default=0.30)
    source: Mapped[str] = mapped_column(String(32), default="SYNTHETIC_DEMO")


class FeederSchedule(Base):
    __tablename__ = "feeder_schedules"

    feeder_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    provider: Mapped[str] = mapped_column(String(32))  # PMPML | HIA_METROZIP
    station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"), index=True)
    destination_zone: Mapped[str] = mapped_column(String(120))
    route_code: Mapped[str] = mapped_column(String(32))
    departure_time: Mapped[str] = mapped_column(String(10))
    proposed_departure_time: Mapped[str | None] = mapped_column(String(10), nullable=True)
    vehicle_capacity: Mapped[int] = mapped_column(Integer, default=40)
    projected_riders: Mapped[int] = mapped_column(Integer, default=28)
    avg_wait_mins: Mapped[int] = mapped_column(Integer, default=12)
    status: Mapped[str] = mapped_column(String(24), default="PUBLISHED")  # PUBLISHED | PROPOSED | APPROVED


class Grievance(Base):
    __tablename__ = "grievances"

    grievance_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.user_id"))
    station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"), index=True)
    category: Mapped[str] = mapped_column(String(48))
    priority: Mapped[str] = mapped_column(String(8), default="P3")  # P0..P4
    status: Mapped[str] = mapped_column(String(24), default="SUBMITTED", index=True)
    description: Mapped[str] = mapped_column(Text)
    gemini_summary: Mapped[str] = mapped_column(String(280))
    cluster_key: Mapped[str] = mapped_column(String(64), index=True)
    department: Mapped[str] = mapped_column(String(64), default="Station Operations")
    is_sensitive_safety: Mapped[bool] = mapped_column(Boolean, default=False)
    resolution_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class GrievanceHistory(Base):
    __tablename__ = "grievance_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    grievance_id: Mapped[str] = mapped_column(ForeignKey("grievances.grievance_id"), index=True)
    from_status: Mapped[str | None] = mapped_column(String(24), nullable=True)
    to_status: Mapped[str] = mapped_column(String(24))
    actor_role: Mapped[str] = mapped_column(String(32))
    note: Mapped[str] = mapped_column(String(240), default="")
    changed_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class BaselineDemand(Base):
    __tablename__ = "baseline_demand"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    station_id: Mapped[str] = mapped_column(ForeignKey("stations.station_id"), index=True)
    hour: Mapped[int] = mapped_column(Integer, index=True)
    direction: Mapped[str] = mapped_column(String(32))
    historical_avg: Mapped[int] = mapped_column(Integer)
    unscheduled_est: Mapped[int] = mapped_column(Integer)
    interchange_surge: Mapped[int] = mapped_column(Integer, default=0)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    actor_user_id: Mapped[str] = mapped_column(String(64))
    actor_role: Mapped[str] = mapped_column(String(32))
    action: Mapped[str] = mapped_column(String(64))
    resource: Mapped[str] = mapped_column(String(120))
    details_json: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
