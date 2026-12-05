import base64
import hashlib
import hmac
import io
import uuid
from datetime import datetime
import numpy as np
from PIL import Image
from sqlalchemy.orm import Session

from app.config import settings
from app.models import AuditLog, BiometricTemplate, CheckInEvent, Journey, User


def _extract_face_descriptor(image_base64: str) -> list[float]:
    """
    Lightweight deterministic image-signature extractor for the SIMULATED DEMO BIOMETRIC ADAPTER.
    Extracts an 8x8 grayscale normalized feature vector (64 floats).
    Not a production biometric liveness/embedding engine.
    """
    raw = image_base64.split(",", 1)[-1].strip()
    img_bytes = base64.b64decode(raw)
    img = Image.open(io.BytesIO(img_bytes)).convert("L").resize((8, 8))
    arr = np.asarray(img, dtype=np.float32).flatten()
    norm = float(np.linalg.norm(arr))
    if norm < 1e-6:
        return [0.0] * 64
    return [round(float(x / norm), 5) for x in arr]


def _cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    a = np.asarray(vec_a, dtype=np.float32)
    b = np.asarray(vec_b, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom < 1e-8:
        return 0.0
    return float(np.clip(np.dot(a, b) / denom, 0.0, 1.0))


def verify_digilocker_kyc(db: Session, user_id: str, consent_accepted: bool, last4_demo: str) -> dict:
    if not consent_accepted:
        raise ValueError("Explicit DigiLocker consent is required.")
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise ValueError("User not found.")

    nonce = uuid.uuid4().hex[:12]
    digest = hmac.new(
        settings.kyc_hmac_secret.encode("utf-8"),
        f"{user_id}:{last4_demo}:{nonce}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    user.digilocker_verified = True
    user.kyc_token_hash = digest
    db.add(AuditLog(
        log_id=f"aud_{uuid.uuid4().hex[:12]}",
        actor_user_id=user_id,
        actor_role=user.role,
        action="DIGILOCKER_KYC_TOKEN_ISSUED",
        resource=f"user:{user_id}",
        details_json={"token_prefix": digest[:12], "raw_aadhaar_retained": False},
    ))
    db.commit()
    return {
        "user_id": user_id,
        "digilocker_verified": True,
        "kyc_token_prefix": digest[:12],
        "privacy_note": "Simulated DigiLocker verification complete. Zero raw Aadhaar data stored.",
    }


def enroll_face_template(db: Session, user_id: str, consent_accepted: bool, image_base64: str) -> dict:
    if not consent_accepted:
        raise ValueError("Explicit biometric consent is required before enrollment.")
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise ValueError("User not found.")

    vector = _extract_face_descriptor(image_base64)
    existing = db.query(BiometricTemplate).filter(BiometricTemplate.user_id == user_id).first()
    if existing:
        existing.feature_vector_json = vector
        existing.is_active = True
        existing.revoked_at = None
        existing.consented_at = datetime.utcnow()
        template_id = existing.template_id
    else:
        template_id = f"bio_{uuid.uuid4().hex[:12]}"
        db.add(BiometricTemplate(
            template_id=template_id,
            user_id=user_id,
            feature_vector_json=vector,
            adapter_mode="SIMULATED_DEMO_ADAPTER",
        ))

    user.consent_face_checkin = True
    db.add(AuditLog(
        log_id=f"aud_{uuid.uuid4().hex[:12]}",
        actor_user_id=user_id,
        actor_role=user.role,
        action="FACE_TEMPLATE_ENROLLED",
        resource=f"biometric_template:{template_id}",
        details_json={"adapter": "SIMULATED_DEMO_ADAPTER", "raw_photo_retained": False},
    ))
    db.commit()
    return {
        "template_id": template_id,
        "user_id": user_id,
        "consent_face_checkin": True,
        "adapter_mode": "SIMULATED_DEMO_ADAPTER",
        "notice": "Simulated one-to-one demo biometric template stored in isolated table; raw photo discarded.",
    }


def revoke_face_template(db: Session, user_id: str) -> dict:
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise ValueError("User not found.")
    tpl = db.query(BiometricTemplate).filter(BiometricTemplate.user_id == user_id).first()
    if tpl:
        db.delete(tpl)
    user.consent_face_checkin = False
    db.add(AuditLog(
        log_id=f"aud_{uuid.uuid4().hex[:12]}",
        actor_user_id=user_id,
        actor_role=user.role,
        action="FACE_TEMPLATE_REVOKED_AND_DELETED",
        resource=f"user:{user_id}",
        details_json={"deleted": True},
    ))
    db.commit()
    return {"user_id": user_id, "consent_face_checkin": False, "deleted": True}


def process_station_verification(
    db: Session,
    *,
    idempotency_key: str,
    user_id: str,
    journey_id: str | None,
    station_id: str,
    event_type: str,
    verification_method: str,
    image_base64: str | None,
    qr_token: str | None,
) -> dict:
    # Enforce idempotent retry safety
    duplicate = db.query(CheckInEvent).filter(CheckInEvent.idempotency_key == idempotency_key).first()
    if duplicate:
        return {
            "event_id": duplicate.event_id,
            "journey_id": duplicate.journey_id,
            "station_id": duplicate.station_id,
            "event_type": duplicate.event_type,
            "verification_method": duplicate.verification_method,
            "verification_status": duplicate.verification_status,
            "match_confidence": duplicate.match_confidence,
            "adapter_label": duplicate.adapter_label,
            "arrival_offset_minutes": duplicate.arrival_offset_minutes,
            "elapsed_station_minutes": duplicate.elapsed_station_minutes,
            "idempotent_replay": True,
            "source": duplicate.source,
        }

    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise ValueError("Passenger account not found.")

    journey = None
    if journey_id:
        journey = db.query(Journey).filter(Journey.journey_id == journey_id, Journey.user_id == user_id).first()
    if not journey:
        target_status = "CHECKED_IN" if event_type == "CHECK_OUT" else "CONFIRMED"
        journey = (
            db.query(Journey)
            .filter(Journey.user_id == user_id, Journey.status == target_status)
            .order_by(Journey.created_at.desc())
            .first()
        )

    confidence = 1.0
    ver_status = "VERIFIED"
    adapter_label = "QR_TOKEN"

    if verification_method == "FACE":
        adapter_label = "SIMULATED_DEMO_ADAPTER"
        tpl = db.query(BiometricTemplate).filter(
            BiometricTemplate.user_id == user_id, BiometricTemplate.is_active.is_(True)
        ).first()
        if not tpl or not user.consent_face_checkin:
            return {
                "verification_status": "FAILED",
                "reason": "Face check-in not enrolled or consent withdrawn. Use QR or Assisted check-in.",
                "fallback_recommended": "QR",
                "adapter_label": adapter_label,
            }
        if not image_base64:
            return {
                "verification_status": "FAILED",
                "reason": "Camera frame missing for one-to-one verification. Use QR fallback.",
                "fallback_recommended": "QR",
                "adapter_label": adapter_label,
            }
        live_vec = _extract_face_descriptor(image_base64)
        confidence = round(_cosine_similarity(tpl.feature_vector_json, live_vec), 3)
        if confidence < 0.72:
            return {
                "verification_status": "FAILED",
                "match_confidence": confidence,
                "reason": f"Face similarity {confidence:.2f} below threshold 0.72. Use QR fallback.",
                "fallback_recommended": "QR",
                "adapter_label": adapter_label,
            }
    elif verification_method == "QR":
        adapter_label = "QR_TOKEN"
        if journey and qr_token and qr_token != journey.qr_token and not qr_token.startswith("MC-QR"):
            return {"verification_status": "FAILED", "reason": "Invalid QR pass token.", "adapter_label": adapter_label}
    else:
        adapter_label = "STAFF_ASSISTED"

    now = datetime.utcnow()
    elapsed_mins = None
    offset_mins = 2

    if event_type == "CHECK_IN":
        user.reliability_score = round(min(0.98, user.reliability_score + 0.02), 3)
        user.green_credits += 5 if verification_method == "FACE" else 2

    if journey:
        if event_type == "CHECK_IN":
            journey.status = "CHECKED_IN"
        elif event_type == "CHECK_OUT":
            prior_in = (
                db.query(CheckInEvent)
                .filter(CheckInEvent.journey_id == journey.journey_id, CheckInEvent.event_type == "CHECK_IN")
                .order_by(CheckInEvent.occurred_at.desc())
                .first()
            )
            if prior_in:
                elapsed_mins = max(4, int((now - prior_in.occurred_at).total_seconds() // 60) or journey.estimated_duration_mins)
            else:
                elapsed_mins = journey.estimated_duration_mins
            journey.status = "COMPLETED"

    evt = CheckInEvent(
        event_id=f"evt_{uuid.uuid4().hex[:10]}",
        idempotency_key=idempotency_key,
        journey_id=journey.journey_id if journey else None,
        user_id=user_id,
        station_id=station_id,
        event_type=event_type,
        verification_method=verification_method,
        verification_status=ver_status,
        match_confidence=confidence,
        adapter_label=adapter_label,
        scheduled_at=f"{journey.journey_date}T{journey.recommended_departure}:00+05:30" if journey else None,
        occurred_at=now,
        arrival_offset_minutes=offset_mins,
        elapsed_station_minutes=elapsed_mins,
        source="DEMO",
    )
    db.add(evt)
    db.add(AuditLog(
        log_id=f"aud_{uuid.uuid4().hex[:12]}",
        actor_user_id=user_id,
        actor_role="KIOSK",
        action=f"STATION_{event_type}_{verification_method}",
        resource=f"station:{station_id}",
        details_json={"event_id": evt.event_id, "confidence": confidence, "adapter": adapter_label},
    ))
    db.commit()

    return {
        "event_id": evt.event_id,
        "journey_id": evt.journey_id,
        "station_id": evt.station_id,
        "event_type": evt.event_type,
        "verification_method": evt.verification_method,
        "verification_status": evt.verification_status,
        "match_confidence": evt.match_confidence,
        "adapter_label": evt.adapter_label,
        "arrival_offset_minutes": evt.arrival_offset_minutes,
        "elapsed_station_minutes": evt.elapsed_station_minutes,
        "green_credits": user.green_credits,
        "privacy_guarantee": "Employer never receives check-in timestamps or personal travel logs.",
        "idempotent_replay": False,
        "source": "DEMO",
    }
