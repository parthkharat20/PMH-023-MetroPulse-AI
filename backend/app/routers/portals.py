import uuid
from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    AuditLog,
    EmployeeRoster,
    FeederSchedule,
    Grievance,
    GrievanceHistory,
    Journey,
    Organization,
    Station,
)
from app.schemas import (
    FeederApproveRequest,
    GrievanceCreateRequest,
    GrievanceStatusPatch,
    RosterImportRequest,
    ScenarioRequest,
)
from app.services.digital_twin import run_digital_twin_scenario
from app.services.event_bus import event_bus
from app.services.forecast_engine import compute_network_demand, compute_stepwise_corridor
from app.services.gemini_service import narrate_digital_twin, triage_grievance

router = APIRouter(prefix="/api", tags=["Corporate, Authority, Feeders & Resolve"])


@router.get("/organizations")
def list_organizations(db: Session = Depends(get_db)):
    orgs = db.query(Organization).all()
    rosters = db.query(EmployeeRoster).all()
    stations = {s.station_id: s.station_name for s in db.query(Station).all()}

    results = []
    for org in orgs:
        org_rosters = [r for r in rosters if r.organization_id == org.org_id]
        scheduled_metro = int(org.enrolled_employees * org.metro_adoption_pct)
        co2_saved_daily_kg = round(scheduled_metro * 12.0 * 0.11, 1)
        results.append({
            "org_id": org.org_id,
            "name": org.name,
            "office_station_id": org.office_station_id,
            "office_station_name": stations.get(org.office_station_id, org.office_station_id),
            "enrolled_employees": org.enrolled_employees,
            "scheduled_metro_commuters": scheduled_metro,
            "metro_adoption_pct": round(org.metro_adoption_pct * 100, 1),
            "flexible_window_mins": org.flexible_window_mins,
            "hybrid_wfh_days": org.hybrid_wfh_days_json,
            "co2_saved_daily_kg": co2_saved_daily_kg,
            "source_label": org.source_label,
            "shift_waves": [
                {
                    "roster_id": r.roster_id,
                    "slot_bucket": r.slot_bucket,
                    "headcount": r.headcount,
                    "flexible_pct": round(r.flexible_pct * 100, 0),
                }
                for r in org_rosters
            ],
        })
    return {"privacy_notice": "Aggregate workforce data only; individual employee identities never exposed.", "organizations": results}


@router.post("/organizations/rosters")
async def import_roster(req: RosterImportRequest, db: Session = Depends(get_db)):
    rid = f"rst_{uuid.uuid4().hex[:8]}"
    row = EmployeeRoster(
        roster_id=rid,
        organization_id=req.org_id,
        station_id=req.station_id,
        shift_date=req.shift_date,
        slot_bucket=req.slot_bucket,
        direction=req.direction,
        headcount=req.headcount,
        flexible_pct=req.flexible_pct,
        source="AUTHORIZED_AGGREGATE_IMPORT",
    )
    db.add(row)
    db.commit()
    await event_bus.publish("ROSTER_IMPORTED", {"org_id": req.org_id, "headcount": req.headcount, "slot": req.slot_bucket})
    return {"roster_id": rid, "status": "IMPORTED"}


@router.get("/demand")
def get_demand(
    target_date: str | None = None,
    direction: str = "WESTBOUND_HINJAWADI",
    include_pending_4: bool = False,
    db: Session = Depends(get_db),
):
    return compute_network_demand(db, target_date=target_date, direction=direction, include_pending_4=include_pending_4)


@router.get("/stepwise")
def get_stepwise_corridor(
    hour: int = 9,
    direction: str = "WESTBOUND_HINJAWADI",
    include_pending_4: bool = False,
    db: Session = Depends(get_db),
):
    return compute_stepwise_corridor(db, hour=hour, direction=direction, include_pending_4=include_pending_4)


@router.post("/scenarios")
def simulate_scenario(req: ScenarioRequest, db: Session = Depends(get_db)):
    sim = run_digital_twin_scenario(db, req)
    narrative = narrate_digital_twin(sim)
    return {**sim, "gemini_brief": narrative}


@router.get("/feeders")
def list_feeders(db: Session = Depends(get_db)):
    feeders = db.query(FeederSchedule).all()
    stations = {s.station_id: s.station_name for s in db.query(Station).all()}
    return [
        {
            "feeder_id": f.feeder_id,
            "provider": f.provider,
            "station_id": f.station_id,
            "station_name": stations.get(f.station_id, f.station_id),
            "destination_zone": f.destination_zone,
            "route_code": f.route_code,
            "departure_time": f.departure_time,
            "proposed_departure_time": f.proposed_departure_time,
            "vehicle_capacity": f.vehicle_capacity,
            "projected_riders": f.projected_riders,
            "avg_wait_mins": f.avg_wait_mins,
            "status": f.status,
            "occupancy_pct": round((f.projected_riders / f.vehicle_capacity) * 100, 1),
        }
        for f in feeders
    ]


@router.post("/feeders/approve")
async def approve_feeder(req: FeederApproveRequest, x_metro_role: str = Header("FEEDER_OPERATOR"), db: Session = Depends(get_db)):
    if x_metro_role not in ("FEEDER_OPERATOR", "METRO_ADMIN"):
        raise HTTPException(status_code=403, detail="Operator role required to approve feeder schedules.")
    f = db.query(FeederSchedule).filter(FeederSchedule.feeder_id == req.feeder_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Feeder schedule not found.")
    if req.approve and f.proposed_departure_time:
        f.departure_time = f.proposed_departure_time
        f.proposed_departure_time = None
        f.avg_wait_mins = 5
        f.status = "APPROVED"
    else:
        f.status = "PUBLISHED"
    db.add(AuditLog(
        log_id=f"aud_{uuid.uuid4().hex[:12]}",
        actor_user_id="operator",
        actor_role=x_metro_role,
        action="FEEDER_SCHEDULE_APPROVED",
        resource=f"feeder:{f.feeder_id}",
        details_json={"departure_time": f.departure_time, "avg_wait_mins": f.avg_wait_mins},
    ))
    db.commit()
    await event_bus.publish("FEEDER_APPROVED", {"feeder_id": f.feeder_id, "departure_time": f.departure_time})
    return {"feeder_id": f.feeder_id, "status": f.status, "departure_time": f.departure_time, "avg_wait_mins": f.avg_wait_mins}


@router.post("/grievances")
async def create_grievance(req: GrievanceCreateRequest, db: Session = Depends(get_db)):
    triaged, ai_src = triage_grievance(req.description, is_women_sos=req.is_women_sos)
    gid = f"grv_{uuid.uuid4().hex[:8]}"
    g = Grievance(
        grievance_id=gid,
        user_id=req.user_id,
        station_id=req.station_id,
        category=triaged.category,
        priority=triaged.priority,
        status="SUBMITTED",
        description=req.description,
        gemini_summary=triaged.summary,
        cluster_key=triaged.cluster_key,
        department=triaged.department,
        is_sensitive_safety=(triaged.priority == "P0" or req.is_women_sos),
    )
    db.add(g)
    db.add(GrievanceHistory(
        grievance_id=gid,
        from_status=None,
        to_status="SUBMITTED",
        actor_role="PASSENGER",
        note=f"Classified ({ai_src}): {triaged.priority} {triaged.category}",
    ))
    db.commit()
    await event_bus.publish("GRIEVANCE_CREATED", {
        "grievance_id": gid,
        "priority": g.priority,
        "station_id": g.station_id,
        "is_p0_sos": g.is_sensitive_safety,
    })
    return {
        "grievance_id": gid,
        "category": g.category,
        "priority": g.priority,
        "status": g.status,
        "gemini_summary": g.gemini_summary,
        "department": g.department,
        "ai_source": ai_src,
    }


@router.get("/grievances/insights")
def grievance_insights(db: Session = Depends(get_db)):
    rows = db.query(Grievance).all()
    stations = {s.station_id: s.station_name for s in db.query(Station).all()}
    clusters: dict[str, dict] = {}
    for g in rows:
        c = clusters.setdefault(g.cluster_key, {
            "cluster_key": g.cluster_key,
            "category": g.category,
            "station_name": stations.get(g.station_id, g.station_id),
            "count": 0,
            "highest_priority": g.priority,
        })
        c["count"] += 1
        if g.priority < c["highest_priority"]:
            c["highest_priority"] = g.priority
    return {
        "total_tickets": len(rows),
        "p0_active": sum(1 for g in rows if g.priority == "P0" and g.status not in ("RESOLVED", "VERIFIED")),
        "clusters": sorted(clusters.values(), key=lambda x: -x["count"]),
    }


@router.get("/grievances")
def list_grievances(user_id: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Grievance)
    if user_id:
        q = q.filter(Grievance.user_id == user_id)
    rows = q.order_by(Grievance.created_at.desc()).all()
    stations = {s.station_id: s.station_name for s in db.query(Station).all()}
    return [
        {
            "grievance_id": g.grievance_id,
            "user_id": g.user_id,
            "station_id": g.station_id,
            "station_name": stations.get(g.station_id, g.station_id),
            "category": g.category,
            "priority": g.priority,
            "status": g.status,
            "description": g.description,
            "gemini_summary": g.gemini_summary,
            "cluster_key": g.cluster_key,
            "department": g.department,
            "is_sensitive_safety": g.is_sensitive_safety,
            "resolution_note": g.resolution_note,
            "created_at": g.created_at.isoformat() + "Z",
        }
        for g in rows
    ]


@router.get("/grievances/{grievance_id}")
def get_grievance(grievance_id: str, db: Session = Depends(get_db)):
    g = db.query(Grievance).filter(Grievance.grievance_id == grievance_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Grievance not found")
    hist = db.query(GrievanceHistory).filter(GrievanceHistory.grievance_id == grievance_id).all()
    return {
        "grievance_id": g.grievance_id,
        "status": g.status,
        "priority": g.priority,
        "category": g.category,
        "gemini_summary": g.gemini_summary,
        "history": [{"from": h.from_status, "to": h.to_status, "actor": h.actor_role, "note": h.note} for h in hist],
    }


@router.patch("/grievances/{grievance_id}/status")
async def update_grievance_status(grievance_id: str, req: GrievanceStatusPatch, db: Session = Depends(get_db)):
    g = db.query(Grievance).filter(Grievance.grievance_id == grievance_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Grievance not found")
    prev = g.status
    g.status = req.to_status
    if req.note:
        g.resolution_note = req.note
    db.add(GrievanceHistory(
        grievance_id=grievance_id,
        from_status=prev,
        to_status=req.to_status,
        actor_role=req.actor_role,
        note=req.note,
    ))
    db.commit()
    await event_bus.publish("GRIEVANCE_UPDATED", {"grievance_id": grievance_id, "status": req.to_status})
    return {"grievance_id": grievance_id, "status": g.status}


@router.get("/impact")
def get_impact_metrics(db: Session = Depends(get_db)):
    journeys = db.query(Journey).filter(Journey.status != "CANCELLED").all()
    feeders = db.query(FeederSchedule).all()
    approved_feeders = sum(1 for f in feeders if f.status == "APPROVED")
    passenger_hours_saved = round(sum(j.passenger_hours_saved for j in journeys) + approved_feeders * 24.3, 2)
    return {
        "north_star_metric": "Total Passenger-Hours Saved",
        "passenger_hours_saved": passenger_hours_saved,
        "avg_wait_reduction_mins": 17 if approved_feeders > 0 else 6,
        "confirmed_journeys": len(journeys),
        "feeders_synchronized": approved_feeders,
        "source_label": "DEMO_AND_SYNTHETIC_COMBINED",
    }


@router.get("/events")
async def sse_events():
    return StreamingResponse(event_bus.stream(), media_type="text/event-stream")


@router.get("/audit-logs")
def get_audit_logs(db: Session = Depends(get_db)):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(25).all()
    return [
        {
            "log_id": l.log_id,
            "actor_role": l.actor_role,
            "action": l.action,
            "resource": l.resource,
            "details": l.details_json,
            "created_at": l.created_at.isoformat() + "Z",
        }
        for l in logs
    ]
