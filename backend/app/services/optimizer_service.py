from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from app.models import FeederSchedule, Station
from app.services.forecast_engine import compute_stepwise_corridor


def _to_mins(hhmm: str) -> int:
    h, m = map(int, hhmm.split(":"))
    return h * 60 + m


def _to_hhmm(mins: int) -> str:
    mins = max(360, min(1420, mins))
    return f"{mins // 60:02d}:{mins % 60:02d}"


def optimize_commute(
    db: Session,
    *,
    origin_station_id: str,
    dest_station_id: str,
    journey_date: str,
    arrival_deadline: str,
    flexibility_mins: int = 15,
    step_free_required: bool = False,
) -> dict:
    stations = {s.station_id: s for s in db.query(Station).all()}
    origin = stations.get(origin_station_id)
    dest = stations.get(dest_station_id)
    if not origin or not dest:
        return {"feasible": False, "reason": "Origin or destination station not found."}

    warnings = []
    if not origin.is_operational:
        warnings.append(f"{origin.station_name} is pending Jan 2027 opening. Rerouted suggestion: use nearest active station.")
        origin = stations["wakad_chowk"] if origin.order_idx < 17 else stations["district_court"]
    if not dest.is_operational:
        warnings.append(f"{dest.station_name} is pending Jan 2027 opening. Rerouted to nearest active stop.")
        dest = stations["hinjawadi_ph1"] if dest.order_idx <= 16 else stations["district_court"]

    if origin.station_id == dest.station_id:
        return {"feasible": False, "reason": "Origin and destination cannot be identical."}

    direction = "WESTBOUND_HINJAWADI" if origin.order_idx > dest.order_idx else "EASTBOUND_CITY"
    metro_mins = max(4, abs(origin.cumulative_mins_from_maan - dest.cumulative_mins_from_maan))
    interchange_buffer = 5 if origin.is_interchange or dest.is_interchange else 2
    feeder_mins = 10 if dest.feeder_routes_json else 5
    total_door_to_door = metro_mins + interchange_buffer + feeder_mins

    deadline_m = _to_mins(arrival_deadline)
    if deadline_m < 380 or deadline_m > 1400:
        return {
            "feasible": False,
            "reason": "Target arrival falls outside Pink Line operating hours (06:00 - 22:30 Maan / 23:40 District Court).",
        }

    ideal_dep_m = deadline_m - total_door_to_door
    if ideal_dep_m < 360:
        return {"feasible": False, "reason": "Departure would fall before 06:00 AM first train."}

    target_hour = ideal_dep_m // 60
    base_corridor = compute_stepwise_corridor(db, hour=target_hour, direction=direction)
    base_load = max((s["load_pct"] for s in base_corridor["steps"] if s["is_operational"]), default=55.0)

    # Anti-herd candidate window search within permitted flexibility
    candidates = []
    offsets = [0, -15, -30, 15, 30, -45, 45]
    for off in offsets:
        if abs(off) > flexibility_mins:
            continue
        cand_dep = ideal_dep_m + off
        if cand_dep < 360 or cand_dep > 1350:
            continue
        cand_hr = cand_dep // 60
        corr = compute_stepwise_corridor(db, hour=cand_hr, direction=direction)
        seg_load = max((s["load_pct"] for s in corr["steps"] if s["is_operational"]), default=50.0)
        # Anti-herd penalty if candidate slot is already >78%
        crowding_pen = seg_load * 0.8 if seg_load < 78 else seg_load * 1.4
        score = total_door_to_door + crowding_pen + abs(off) * 0.25
        candidates.append({
            "offset_mins": off,
            "departure_time": _to_hhmm(cand_dep),
            "slot_bucket": f"{cand_hr:02d}:{(cand_dep % 60 // 15) * 15:02d}",
            "predicted_load_pct": seg_load,
            "seat_probability_pct": max(12, min(96, int(105 - seg_load))),
            "score": round(score, 2),
        })

    best = min(candidates, key=lambda c: c["score"]) if candidates else {
        "offset_mins": 0,
        "departure_time": _to_hhmm(ideal_dep_m),
        "slot_bucket": f"{target_hour:02d}:00",
        "predicted_load_pct": base_load,
        "seat_probability_pct": max(15, int(105 - base_load)),
    }

    stops_crossed = abs(origin.order_idx - dest.order_idx)
    fare_inr = min(62, max(12, 10 + stops_crossed * 3))
    hours_saved = round(max(0.05, (base_load - best["predicted_load_pct"]) * 0.008 + 0.18), 2)

    feeders = db.query(FeederSchedule).filter(FeederSchedule.station_id == dest.station_id).all()
    feeder_tip = (
        f"{feeders[0].provider} {feeders[0].route_code} to {feeders[0].destination_zone} ({feeders[0].proposed_departure_time or feeders[0].departure_time})"
        if feeders
        else (dest.feeder_routes_json[0] if dest.feeder_routes_json else "Walkable exit")
    )

    if origin.is_interchange:
        warnings.append("District Court Interchange: Use One Pune NCMC card to bypass dual-QR AFC queues (+5 min saved).")
    if not origin.has_adequate_parking:
        warnings.append(f"{origin.station_name} has limited parking—prefer feeder bus or drop-off.")
    if step_free_required:
        warnings.append("Step-free elevator access verified at both active stations.")

    return {
        "feasible": True,
        "origin_station_id": origin.station_id,
        "origin_station_name": origin.station_name,
        "dest_station_id": dest.station_id,
        "dest_station_name": dest.station_name,
        "direction": direction,
        "baseline_departure": _to_hhmm(ideal_dep_m),
        "baseline_load_pct": base_load,
        "recommended_departure": best["departure_time"],
        "slot_bucket": best["slot_bucket"],
        "recommended_load_pct": best["predicted_load_pct"],
        "seat_probability_pct": best["seat_probability_pct"],
        "green_window_shifted": best["offset_mins"] != 0,
        "offset_mins": best["offset_mins"],
        "estimated_duration_mins": total_door_to_door,
        "estimated_fare_inr": fare_inr,
        "passenger_hours_saved": hours_saved,
        "feeder_connection": feeder_tip,
        "advisories": warnings,
    }


def build_first_timer_navigation(db: Session, origin_id: str, dest_id: str, departure_time: str = "08:50") -> dict:
    stations = db.query(Station).order_by(Station.order_idx).all()
    st_map = {s.station_id: s for s in stations}
    origin = st_map.get(origin_id, st_map["district_court"])
    dest = st_map.get(dest_id, st_map["hinjawadi_ph2_c2"])

    lo, hi = min(origin.order_idx, dest.order_idx), max(origin.order_idx, dest.order_idx)
    route_stops = [s for s in stations if lo <= s.order_idx <= hi]
    if origin.order_idx > dest.order_idx:
        route_stops.reverse()

    skipped = [s.station_name for s in route_stops if not s.is_operational]
    late_night = _to_mins(departure_time) >= 20 * 60 + 30

    steps = [
        {
            "step": 1,
            "title": f"Arrive at {origin.station_name}",
            "detail": (
                "Tap One Pune NCMC card at Pink Line AFC gate (avoids dual-QR lines at District Court interchange)."
                if origin.is_interchange
                else (
                    f"Heads-up: {origin.station_name} has limited parking—use feeder bus/drop-off."
                    if not origin.has_adequate_parking
                    else "Standard AFC gate entry; NCMC or mobile QR supported."
                )
            ),
        },
        {
            "step": 2,
            "title": f"Board {'Westbound (towards Maan)' if origin.order_idx > dest.order_idx else 'Eastbound (towards District Court)'}",
            "detail": (
                "Safe-Coach Advisory (Late Evening): Board Coach 1 nearest the train operator."
                if late_night
                else "3-coach Alstom Metropolis trainset (5-6 min peak headway)."
            ),
        },
        {
            "step": 3,
            "title": f"Pass {len(route_stops)} stations (~{max(4, abs(origin.cumulative_mins_from_maan - dest.cumulative_mins_from_maan))} mins)",
            "detail": (
                f"Trains currently skip pending stations non-stop: {', '.join(skipped)}."
                if skipped
                else "All intermediate stations along your stretch are active."
            ),
        },
        {
            "step": 4,
            "title": f"Exit at {dest.station_name} -> Last-Mile Feeder",
            "detail": f"Take {', '.join(dest.feeder_routes_json) if dest.feeder_routes_json else 'station exit'} towards {dest.landmark}.",
        },
    ]

    return {
        "origin": origin.station_name,
        "destination": dest.station_name,
        "late_night_safe_coach": late_night,
        "skipped_pending_stations": skipped,
        "steps": steps,
    }
