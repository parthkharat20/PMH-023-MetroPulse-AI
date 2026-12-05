from sqlalchemy.orm import Session

from app.schemas import ScenarioRequest
from app.services.forecast_engine import compute_network_demand, compute_stepwise_corridor


def run_digital_twin_scenario(db: Session, req: ScenarioRequest) -> dict:
    """
    Deterministic digital twin comparing baseline vs. simulated operational/demand intervention
    using identical baseline populations and clearly labeled synthetic inputs.
    """
    baseline_demand = compute_network_demand(db, direction="WESTBOUND_HINJAWADI", include_pending_4=False)
    baseline_step = compute_stepwise_corridor(db, hour=9, direction="WESTBOUND_HINJAWADI", include_pending_4=False)

    # Calculate deterministic additional commuter deltas
    additional_metro = int(round(req.additional_employees * (req.metro_adoption_pct / 100.0)))
    shifted_off_peak = int(round(additional_metro * (req.shift_off_peak_pct / 100.0)))
    net_peak_added = additional_metro - shifted_off_peak

    base_total = baseline_demand["summary"]["total_predicted_ridership"]
    monsoon_add = int(round(base_total * (req.monsoon_surge_pct / 100.0)))

    sim_step = compute_stepwise_corridor(
        db,
        hour=9,
        direction="WESTBOUND_HINJAWADI",
        include_pending_4=req.activate_pending_4_stations,
    )

    cap_15m = sim_step["capacity_15m"]
    base_peak_load = max((s["load_pct"] for s in baseline_step["steps"]), default=75.0)

    # Apply workforce & monsoon delta proportionally to morning peak 15-min bucket
    peak_delta_15m = int(round((net_peak_added * 0.25) + (monsoon_add * 0.08)))
    new_peak_load = round(min(145.0, max(35.0, base_peak_load + (peak_delta_15m / cap_15m) * 100)), 1)

    feeder_wait_saved_mins = 17 if req.feeder_reschedule_demo else 0
    stagger_hours_saved = round(shifted_off_peak * 0.22 + (86 * (feeder_wait_saved_mins / 60.0)), 1)
    peak_penalty_hours = round(max(0, net_peak_added) * 0.14, 1)
    net_passenger_hours_saved = round(max(0.0, stagger_hours_saved - peak_penalty_hours), 1)

    return {
        "source_label": "SYNTHETIC_DIGITAL_TWIN_SIMULATION",
        "inputs": req.model_dump(),
        "calculations": {
            "additional_metro_commuters": additional_metro,
            "shifted_off_peak_commuters": shifted_off_peak,
            "net_peak_demand_added": net_peak_added,
            "monsoon_unscheduled_added": monsoon_add,
            "baseline_total_ridership": base_total,
            "updated_total_ridership": base_total + additional_metro + monsoon_add,
            "baseline_peak_load_pct": base_peak_load,
            "updated_peak_load_pct": new_peak_load,
            "feeder_wait_saved_mins": feeder_wait_saved_mins,
            "net_passenger_hours_saved": net_passenger_hours_saved,
            "pending_4_stations_active": req.activate_pending_4_stations,
        },
        "affected_bottleneck_station": sim_step["critical_bottleneck_station"] or "Wakad Chowk",
    }
