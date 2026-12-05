from datetime import date
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuditLog, CheckInEvent, Journey, Station, User
from app.schemas import (
    DigiLockerKycRequest,
    FaceEnrollRequest,
    JourneyCreateRequest,
    JourneyPatchRequest,
    JourneyPlanRequest,
    OptimizeRequest,
    VerificationCheckRequest,
)
from app.services.event_bus import event_bus
from app.services.gemini_service import parse_commute_plan
from app.services.optimizer_service import build_first_timer_navigation, optimize_commute
from app.services.verification_service import (
    enroll_face_template,
    process_station_verification,
    revoke_face_template,
    verify_digilocker_kyc,
)

router = APIRouter(prefix="/api", tags=["Commuter & Verification"])


@router.get("/stations")
def list_stations(db: Session = Depends(get_db)):
    stations = db.query(Station).order_by(Station.order_idx).all()
    return {
        "corridor": "Pune Metro Line 3 (Pink Line): Maan <-> District Court",
        "active_count": sum(1 for s in stations if s.is_operational),
        "pending_count": sum(1 for s in stations if not s.is_operational),
        "stations": [
            {
                "station_id": s.station_id,
                "order_idx": s.order_idx,
                "station_name": s.station_name,
                "landmark": s.landmark,
                "is_operational": s.is_operational,
                "cumulative_mins_from_maan": s.cumulative_mins_from_maan,
                "has_adequate_parking": s.has_adequate_parking,
                "step_free_accessible": s.step_free_accessible,
                "is_interchange": s.is_interchange,
                "feeder_routes": s.feeder_routes_json,
            }
            for s in stations
        ],
    }


@router.get("/users")
def list_demo_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    return [
        {
            "user_id": u.user_id,
            "display_name": u.display_name,
            "email": u.email,
            "role": u.role,
            "organization_id": u.organization_id,
            "preferred_origin_id": u.preferred_origin_id,
            "preferred_dest_id": u.preferred_dest_id,
            "flexibility_mins": u.flexibility_mins,
            "reliability_score": u.reliability_score,
            "green_credits": u.green_credits,
            "digilocker_verified": u.digilocker_verified,
            "consent_face_checkin": u.consent_face_checkin,
            "step_free_required": u.step_free_required,
            "language": u.language,
        }
        for u in users
    ]


@router.post("/kyc/digilocker")
def digilocker_verify(req: DigiLockerKycRequest, db: Session = Depends(get_db)):
    try:
        return verify_digilocker_kyc(db, req.user_id, req.consent_accepted, req.aadhaar_last4_demo)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/biometrics/enroll")
def enroll_biometrics(req: FaceEnrollRequest, db: Session = Depends(get_db)):
    try:
        return enroll_face_template(db, req.user_id, req.consent_accepted, req.image_base64)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/biometrics/enroll/{user_id}")
def revoke_biometrics(user_id: str, db: Session = Depends(get_db)):
    try:
        return revoke_face_template(db, user_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/ai/plan")
async def ai_plan_commute(
    user_id: str = Form(...),
    prompt_text: str = Form(""),
    journey_date: str = Form(""),
    roster_image: UploadFile | None = File(None),
    db: Session = Depends(get_db),
):
    target_date = journey_date or date.today().isoformat()
    img_bytes = await roster_image.read() if roster_image else None
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    extracted, ai_source = parse_commute_plan(prompt_text or "Infosys Phase 2 by 09:00 from District Court", target_date, img_bytes)
    optimized = optimize_commute(
        db,
        origin_station_id=extracted.origin_station_id,
        dest_station_id=extracted.dest_station_id,
        journey_date=extracted.journey_date,
        arrival_deadline=extracted.arrival_deadline,
        flexibility_mins=extracted.flexibility_mins,
        step_free_required=user.step_free_required,
    )
    return {
        "ai_engine": ai_source,
        "extracted": extracted.model_dump(),
        "optimization": optimized,
    }


@router.post("/optimize")
def run_optimize(req: OptimizeRequest, db: Session = Depends(get_db)):
    return optimize_commute(
        db,
        origin_station_id=req.origin_station_id,
        dest_station_id=req.dest_station_id,
        journey_date=req.journey_date,
        arrival_deadline=req.arrival_deadline,
        flexibility_mins=req.flexibility_mins,
        step_free_required=req.step_free_required,
    )


@router.get("/journeys")
def list_journeys(user_id: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Journey)
    if user_id:
        q = q.filter(Journey.user_id == user_id)
    rows = q.order_by(Journey.created_at.desc()).all()
    stations = {s.station_id: s.station_name for s in db.query(Station).all()}
    return [
        {
            "journey_id": j.journey_id,
            "user_id": j.user_id,
            "origin_station_id": j.origin_station_id,
            "origin_name": stations.get(j.origin_station_id, j.origin_station_id),
            "dest_station_id": j.dest_station_id,
            "dest_name": stations.get(j.dest_station_id, j.dest_station_id),
            "journey_date": j.journey_date,
            "direction": j.direction,
            "arrival_deadline": j.arrival_deadline,
            "recommended_departure": j.recommended_departure,
            "slot_bucket": j.slot_bucket,
            "recurrence_days": j.recurrence_days_json,
            "wfh_days": j.wfh_days_json,
            "status": j.status,
            "estimated_duration_mins": j.estimated_duration_mins,
            "estimated_fare_inr": j.estimated_fare_inr,
            "passenger_hours_saved": j.passenger_hours_saved,
            "optimizer_note": j.optimizer_note,
            "qr_token": j.qr_token,
        }
        for j in rows
    ]


@router.post("/journeys")
async def create_journey(req: JourneyCreateRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.user_id == req.user_id).first()
    origin = db.query(Station).filter(Station.station_id == req.origin_station_id).first()
    dest = db.query(Station).filter(Station.station_id == req.dest_station_id).first()
    if not user or not origin or not dest:
        raise HTTPException(status_code=400, detail="Invalid user or station ID.")

    direction = "WESTBOUND_HINJAWADI" if origin.order_idx > dest.order_idx else "EASTBOUND_CITY"
    dur = max(5, abs(origin.cumulative_mins_from_maan - dest.cumulative_mins_from_maan) + 6)
    fare = min(62, max(12, 10 + abs(origin.order_idx - dest.order_idx) * 3))
    jid = f"jrn_{uuid.uuid4().hex[:10]}"
    qr = f"MC-QR-{jid[-6:].upper()}"

    j = Journey(
        journey_id=jid,
        user_id=user.user_id,
        organization_id=user.organization_id,
        origin_station_id=origin.station_id,
        dest_station_id=dest.station_id,
        journey_date=req.journey_date,
        direction=direction,
        arrival_deadline=req.arrival_deadline,
        recommended_departure=req.recommended_departure,
        slot_bucket=req.slot_bucket,
        recurrence_days_json=req.recurrence_days,
        wfh_days_json=req.wfh_days,
        flexibility_mins=req.flexibility_mins,
        status="CONFIRMED",
        estimated_duration_mins=dur,
        estimated_fare_inr=fare,
        passenger_hours_saved=req.passenger_hours_saved,
        optimizer_note=req.optimizer_note or f"{origin.station_name} -> {dest.station_name}",
        qr_token=qr,
    )
    user.green_credits += 25 if req.passenger_hours_saved >= 0.2 else 10
    db.add(j)
    db.commit()

    await event_bus.publish("JOURNEY_CONFIRMED", {"journey_id": jid, "station_id": origin.station_id, "slot": req.slot_bucket})
    return {"journey_id": jid, "qr_token": qr, "status": "CONFIRMED", "green_credits": user.green_credits}


@router.patch("/journeys/{journey_id}")
async def patch_journey(journey_id: str, req: JourneyPatchRequest, db: Session = Depends(get_db)):
    j = db.query(Journey).filter(Journey.journey_id == journey_id).first()
    if not j:
        raise HTTPException(status_code=404, detail="Journey not found")
    if req.action == "CANCEL":
        j.status = "CANCELLED"
    elif req.action == "RESCHEDULE" and req.new_slot_bucket:
        j.slot_bucket = req.new_slot_bucket
        j.recommended_departure = req.new_departure or req.new_slot_bucket
    else:
        raise HTTPException(status_code=400, detail="Unsupported action")
    db.commit()
    await event_bus.publish("JOURNEY_UPDATED", {"journey_id": journey_id, "status": j.status})
    return {"journey_id": journey_id, "status": j.status, "slot_bucket": j.slot_bucket}


@router.post("/checkins")
async def station_checkin(req: VerificationCheckRequest, db: Session = Depends(get_db)):
    try:
        res = process_station_verification(
            db,
            idempotency_key=req.idempotency_key,
            user_id=req.user_id,
            journey_id=req.journey_id,
            station_id=req.station_id,
            event_type="CHECK_IN",
            verification_method=req.verification_method,
            image_base64=req.image_base64,
            qr_token=req.qr_token,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if res.get("verification_status") == "VERIFIED" and not res.get("idempotent_replay"):
        await event_bus.publish("STATION_CHECK_IN", {
            "station_id": req.station_id,
            "method": req.verification_method,
            "adapter": res.get("adapter_label"),
        })
    return res


@router.post("/checkouts")
async def station_checkout(req: VerificationCheckRequest, db: Session = Depends(get_db)):
    try:
        res = process_station_verification(
            db,
            idempotency_key=req.idempotency_key,
            user_id=req.user_id,
            journey_id=req.journey_id,
            station_id=req.station_id,
            event_type="CHECK_OUT",
            verification_method=req.verification_method,
            image_base64=req.image_base64,
            qr_token=req.qr_token,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    if res.get("verification_status") == "VERIFIED" and not res.get("idempotent_replay"):
        await event_bus.publish("STATION_CHECK_OUT", {
            "station_id": req.station_id,
            "elapsed_mins": res.get("elapsed_station_minutes"),
        })
    return res


@router.get("/navigation/first-timer")
def first_timer_navigation(
    origin_station_id: str = "district_court",
    dest_station_id: str = "hinjawadi_ph2_c2",
    departure_time: str = "08:50",
    db: Session = Depends(get_db),
):
    return build_first_timer_navigation(db, origin_station_id, dest_station_id, departure_time)


@router.get("/checkins/recent")
def recent_checkins(db: Session = Depends(get_db)):
    events = db.query(CheckInEvent).order_by(CheckInEvent.occurred_at.desc()).limit(12).all()
    return [
        {
            "event_id": e.event_id,
            "station_id": e.station_id,
            "event_type": e.event_type,
            "verification_method": e.verification_method,
            "verification_status": e.verification_status,
            "match_confidence": e.match_confidence,
            "adapter_label": e.adapter_label,
            "elapsed_station_minutes": e.elapsed_station_minutes,
            "occurred_at": e.occurred_at.isoformat() + "Z",
            "source": e.source,
        }
        for e in events
    ]
