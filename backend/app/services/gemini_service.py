import json
from google import genai
from google.genai import types

from app.config import settings
from app.schemas import GeminiGrievanceExtract, GeminiPlanExtract

STATION_CONTEXT = """
Official Pune Metro Line 3 (Pink Line) station_id mapping:
- maan: Maan (Megapolis Circle / TCS Sahyadri Park) [ACTIVE]
- maan_midc_c2: Maan - MIDC Circle, Phase II (Embassy Quadron) [ACTIVE]
- maan_bus_depot: Maan Bus Depot [ACTIVE]
- hinjawadi_ph2_c2: Hinjawadi Phase II - Circle II (Infosys Phase 2) [ACTIVE]
- hinjawadi_ph2_c1: Hinjawadi Phase II - Circle I (Wipro Phase 2 / TechZone) [ACTIVE]
- padmabhushan_chowk: Padmabhushan Chowk [ACTIVE]
- shivaji_chowk_hinj: Shree Shiv Chhatrapati Shivaji Maharaj Chowk, Hinjawadi [ACTIVE]
- hinjawadi_ph1: Hinjawadi Phase I (Infosys Phase 1 / HCL / Persistent) [ACTIVE]
- wakad_chowk: Wakad Chowk [ACTIVE]
- mahalunge_stadium: Balewadi Stadium [ACTIVE]
- mitcon_balewadi: Mitcon Balewadi [ACTIVE]
- rk_laxman_balewadi: R K Laxman Museum Balewadi [ACTIVE]
- balewadi_high_street: Balewadi High Street [ACTIVE]
- balewadi_phata: Balewadi Phata [ACTIVE]
- baner_gaon: Baner Gaon [PENDING JAN 2027]
- baner_pashan: Baner Pashan Link Road [PENDING JAN 2027]
- aundh: Aundh [ACTIVE]
- sakal_nagar: Sakal Nagar [ACTIVE]
- sppu: Savitribai Phule Pune University [ACTIVE]
- bhosale_nagar: Bhosale Nagar [PENDING JAN 2027]
- agriculture_college: Agriculture College [ACTIVE]
- shivaji_nagar_l3: Shivaji Nagar Line 3 [PENDING JAN 2027]
- district_court: District Court, Pune (Civil Court Interchange) [ACTIVE]
"""


def _get_client():
    key = (settings.gemini_api_key or "").strip()
    if not key or key.startswith("your_") or key.startswith("DISABLED_"):
        return None
    return genai.Client(api_key=key)


def _fallback_parse_plan(text: str, default_date: str) -> GeminiPlanExtract:
    low = text.lower()
    origin = "district_court"
    for kw, sid in [
        ("wakad", "wakad_chowk"),
        ("aundh", "aundh"),
        ("baner", "baner_gaon"),
        ("shivaji nagar", "shivaji_nagar_l3"),
        ("shivajinagar", "shivaji_nagar_l3"),
        ("sppu", "sppu"),
        ("university", "sppu"),
        ("balewadi", "balewadi_high_street"),
        ("district court", "district_court"),
        ("civil court", "district_court"),
    ]:
        if kw in low:
            origin = sid
            break

    dest = "hinjawadi_ph2_c2"
    workplace = "Infosys" if "infosys" in low else ("Wipro" if "wipro" in low else ("TCS" if "tcs" in low else None))
    if "wipro" in low:
        dest = "hinjawadi_ph2_c1"
    elif "tcs" in low or "maan" in low or "megapolis" in low:
        dest = "maan"
    elif "phase 1" in low or "phase i" in low:
        dest = "hinjawadi_ph1"

    arr = "09:00" if "9" in low else ("10:00" if "10" in low else "09:30")
    wfh = ["Wed"] if ("wed" in low and "wfh" in low) else []
    days = [d for d in ["Mon", "Tue", "Wed", "Thu", "Fri"] if d not in wfh]
    pending_note = (
        "Selected station is pending Jan 2027 opening; optimizer will route via nearest active hub."
        if origin in ("baner_gaon", "baner_pashan", "bhosale_nagar", "shivaji_nagar_l3")
        else ""
    )
    return GeminiPlanExtract(
        workplace_name=workplace,
        origin_station_id=origin,
        dest_station_id=dest,
        journey_date=default_date,
        arrival_deadline=arr,
        flexibility_mins=15,
        working_days=days,
        wfh_days=wfh,
        prefer_less_crowded=True,
        pending_station_note=pending_note,
    )


def parse_commute_plan(text: str, default_date: str, image_bytes: bytes | None = None) -> tuple[GeminiPlanExtract, str]:
    client = _get_client()
    if client:
        try:
            contents = [
                STATION_CONTEXT,
                f"Default date: {default_date}. Extract structured Pune Metro commute plan from: {text}",
            ]
            if image_bytes:
                contents.insert(1, types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"))
            resp = client.models.generate_content(
                model=settings.gemini_model_fast,
                contents=contents,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=GeminiPlanExtract,
                    temperature=0.1,
                ),
            )
            return GeminiPlanExtract.model_validate_json(resp.text), "gemini-2.5-flash"
        except Exception:
            pass
    return _fallback_parse_plan(text, default_date), "deterministic-fallback"


def triage_grievance(description: str, is_women_sos: bool = False) -> tuple[GeminiGrievanceExtract, str]:
    if is_women_sos:
        return (
            GeminiGrievanceExtract(
                category="Safety Concerns",
                priority="P0",
                summary="P0 Emergency: Women SOS alert triggered — route immediately to station RPF/security.",
                cluster_key="women_sos_p0_emergency",
                department="RPF Safety",
            ),
            "safety-override",
        )

    client = _get_client()
    if client:
        try:
            resp = client.models.generate_content(
                model=settings.gemini_model_fast,
                contents=[
                    "Classify this Pune Metro grievance conservatively. Never downgrade safety issues.",
                    description,
                ],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=GeminiGrievanceExtract,
                    temperature=0.1,
                ),
            )
            return GeminiGrievanceExtract.model_validate_json(resp.text), "gemini-2.5-flash"
        except Exception:
            pass

    low = description.lower()
    if any(w in low for w in ["harass", "unsafe", "medical", "sos", "emergency", "stalk"]):
        return GeminiGrievanceExtract(category="Safety Concerns", priority="P0", summary=description[:140], cluster_key="safety_p0_alert", department="RPF Safety"), "deterministic-fallback"
    if any(w in low for w in ["feeder", "bus", "shuttle", "pmpml", "wait"]):
        return GeminiGrievanceExtract(category="Feeder Connectivity", priority="P2", summary=f"Feeder connectivity delay: {description[:110]}", cluster_key="hinjawadi_ph2_feeder_wait", department="Feeder Transport"), "deterministic-fallback"
    if any(w in low for w in ["qr", "ticket", "ncmc", "gate", "afc"]):
        return GeminiGrievanceExtract(category="Ticketing/Payments", priority="P2", summary=f"AFC/QR ticketing friction: {description[:110]}", cluster_key="district_court_dual_qr", department="AFC Ticketing"), "deterministic-fallback"
    if any(w in low for w in ["crowd", "packed", "left behind", "full"]):
        return GeminiGrievanceExtract(category="Overcrowding", priority="P2", summary=f"Platform/coach crowding: {description[:110]}", cluster_key="peak_overcrowding", department="Station Operations"), "deterministic-fallback"
    return GeminiGrievanceExtract(category="Suggestions", priority="P3", summary=description[:140], cluster_key="general_feedback", department="Station Operations"), "deterministic-fallback"


def narrate_digital_twin(sim_result: dict) -> str:
    calc = sim_result["calculations"]
    client = _get_client()
    if client:
        try:
            resp = client.models.generate_content(
                model=settings.gemini_model_fast,
                contents=[
                    "Summarize these deterministic Pune Metro Pink Line digital twin results in 3 crisp operational bullet points. Do NOT invent any numbers outside the JSON.",
                    json.dumps(sim_result),
                ],
                config=types.GenerateContentConfig(temperature=0.2),
            )
            return resp.text.strip()
        except Exception:
            pass

    return (
        f"• Ridership shifts from {calc['baseline_total_ridership']:,} to {calc['updated_total_ridership']:,} "
        f"(peak corridor load {calc['baseline_peak_load_pct']}% → {calc['updated_peak_load_pct']}%).\n"
        f"• Primary congestion bottleneck remains {sim_result['affected_bottleneck_station']}; "
        f"{calc['shifted_off_peak_commuters']} commuters successfully shifted off-peak.\n"
        f"• Advisory: Stage additional AFC staff and verify feeder sync (estimated {calc['net_passenger_hours_saved']} passenger-hours saved)."
    )
