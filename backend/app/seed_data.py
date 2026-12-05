from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session

from app.models import (
    BaselineDemand,
    EmployeeRoster,
    FeederSchedule,
    Grievance,
    GrievanceHistory,
    Journey,
    Organization,
    Station,
    User,
)

# Verified Dec 5, 2026 Pune Metro Line 3 (Pink Line) — 23 Stations (Maan -> District Court)
PINK_LINE_STATIONS = [
    ("maan", 1, "Maan", "Megapolis Circle / TCS Sahyadri Park", True, 0, True, False, ["PMPML M-01 Blue Ridge", "HIA MetroZip Ph3"], ["tcs", "megapolis", "phase 3"]),
    ("maan_midc_c2", 2, "Maan - MIDC Circle, Phase II", "Embassy Quadron", True, 2, True, False, ["PMPML M-02 Quadron-Neelsoft"], ["quadron", "embassy", "neelsoft"]),
    ("maan_bus_depot", 3, "Maan Bus Depot", "Dohler India", True, 4, True, False, ["PMPML M-03 Depot Loop"], ["dohler", "maan depot"]),
    ("hinjawadi_ph2_c2", 4, "Hinjawadi Phase II - Circle II", "Infosys Phase 2 Campus", True, 6, False, False, ["PMPML M-14 Infosys Gate 3", "HIA MetroZip Gate-Loop"], ["infosys", "infosys phase 2", "phase 2"]),
    ("hinjawadi_ph2_c1", 5, "Hinjawadi Phase II - Circle I", "Wipro Phase 2 / TechZone", True, 8, False, False, ["PMPML M-15 Embassy TechZone", "HIA MetroZip Wipro"], ["wipro", "wipro phase 2", "capgemini", "tech mahindra"]),
    ("padmabhushan_chowk", 6, "Padmabhushan Chowk", "Pall India / Phase 2 Junction", True, 10, True, False, ["PMPML M-16 Pall Loop"], ["pall", "phase 2"]),
    ("shivaji_chowk_hinj", 7, "Shree Shiv Chhatrapati Shivaji Maharaj Chowk, Hinjawadi", "Hinjawadi Chowk / Courtyard Marriott", True, 12, False, False, ["PMPML M-18 Phase 1-2 Connector"], ["shivaji chowk", "hinjawadi chowk"]),
    ("hinjawadi_ph1", 8, "Hinjawadi Phase I", "RGIP Phase 1 (Infosys Ph1 / Persistent / HCL)", True, 14, False, False, ["PMPML M-19 RGIP Phase 1", "HIA MetroZip Ph1"], ["phase 1", "infosys phase 1", "persistent", "hcl", "cognizant"]),
    ("wakad_chowk", 9, "Wakad Chowk", "Wakad Phata Junction", True, 17, False, False, ["PMPML W-04 Wakad-Tathawade", "PMPML W-05 Punawale"], ["wakad"]),
    ("mahalunge_stadium", 10, "Shree Shiv Chhatrapati Sports Complex, Mahalunge", "Balewadi Stadium", True, 19, True, False, ["PMPML B-01 Mahalunge"], ["mahalunge", "balewadi stadium"]),
    ("mitcon_balewadi", 11, "Mitcon Balewadi", "MITCON Institute", True, 21, True, False, ["PMPML B-02 Balewadi"], ["mitcon"]),
    ("rk_laxman_balewadi", 12, "R K Laxman Museum Balewadi", "R.K. Laxman Memorial", True, 23, True, False, ["PMPML B-03 Baner-Balewadi"], ["rk laxman"]),
    ("balewadi_high_street", 13, "Balewadi High Street", "High Street Commercial Hub (Opened Nov 25)", True, 25, False, False, ["PMPML B-04 High Street"], ["balewadi high street"]),
    ("balewadi_phata", 14, "Balewadi Phata", "Baner-Balewadi Link (Opened Nov 25)", True, 27, False, False, ["PMPML B-05 Baner Link"], ["balewadi phata"]),
    ("baner_gaon", 15, "Baner Gaon", "Baner Main Road (Pending Jan 2027)", False, 29, True, False, [], ["baner gaon", "baner"]),
    ("baner_pashan", 16, "Baner Pashan Link Road", "Pashan Link Junction (Pending Jan 2027)", False, 31, True, False, [], ["baner pashan"]),
    ("aundh", 17, "Aundh", "Aundh / Parihar Chowk", True, 33, True, False, ["PMPML A-07 Aundh-Sangvi"], ["aundh"]),
    ("sakal_nagar", 18, "Sakal Nagar", "SB Road Junction", True, 35, True, False, ["PMPML S-02 SB Road"], ["sakal nagar"]),
    ("sppu", 19, "Savitribai Phule Pune University", "SPPU Circle", True, 37, True, False, ["PMPML U-01 University Loop"], ["sppu", "pune university", "university"]),
    ("bhosale_nagar", 20, "Bhosale Nagar", "Range Hills / RBI (Pending Jan 2027)", False, 39, True, False, [], ["bhosale nagar", "rbi"]),
    ("agriculture_college", 21, "Agriculture College", "Sinchan Nagar", True, 40, True, False, ["PMPML C-03 Shivajinagar Edge"], ["agriculture college"]),
    ("shivaji_nagar_l3", 22, "Shivaji Nagar", "Shivajinagar Rly/ST (Line 3 Pending Jan 2027)", False, 42, True, False, [], ["shivajinagar", "shivaji nagar"]),
    ("district_court", 23, "District Court, Pune", "Civil Court (Lines 1 Purple & 2 Aqua Interchange)", True, 44, True, True, ["Line 1 Purple Interchange", "Line 2 Aqua Interchange", "PMPML Hub"], ["district court", "civil court", "pune station", "swargate", "vanaz"]),
]


def seed_database(db: Session) -> None:
    if db.query(Station).count() > 0:
        return

    for s in PINK_LINE_STATIONS:
        db.add(
            Station(
                station_id=s[0],
                order_idx=s[1],
                station_name=s[2],
                landmark=s[3],
                is_operational=s[4],
                cumulative_mins_from_maan=s[5],
                has_adequate_parking=s[6],
                is_interchange=s[7],
                feeder_routes_json=s[8],
                campus_tags_json=s[9],
            )
        )
    db.flush()

    orgs = [
        Organization(org_id="infosys", name="Infosys Hinjawadi (Illustrative Demo)", office_station_id="hinjawadi_ph2_c2", enrolled_employees=2400, metro_adoption_pct=0.70, flexible_window_mins=30, hybrid_wfh_days_json=["Wed"]),
        Organization(org_id="wipro", name="Wipro Technologies Ph-2 (Illustrative Demo)", office_station_id="hinjawadi_ph2_c1", enrolled_employees=1600, metro_adoption_pct=0.62, flexible_window_mins=15, hybrid_wfh_days_json=["Fri"]),
        Organization(org_id="tcs", name="TCS Sahyadri Park (Illustrative Demo)", office_station_id="maan", enrolled_employees=2100, metro_adoption_pct=0.65, flexible_window_mins=30, hybrid_wfh_days_json=["Thu"]),
    ]
    db.add_all(orgs)
    db.flush()

    users = [
        User(
            user_id="usr_priya",
            display_name="Priya Deshmukh",
            email="priya.demo@mahacommute.in",
            role="PASSENGER",
            organization_id="infosys",
            preferred_origin_id="district_court",
            preferred_dest_id="hinjawadi_ph2_c2",
            flexibility_mins=30,
            reliability_score=0.92,
            green_credits=145,
            digilocker_verified=False,
            consent_face_checkin=False,
        ),
        User(
            user_id="usr_amit",
            display_name="Amit Kulkarni",
            email="amit.demo@mahacommute.in",
            role="PASSENGER",
            organization_id="wipro",
            preferred_origin_id="wakad_chowk",
            preferred_dest_id="hinjawadi_ph2_c1",
            flexibility_mins=0,
            reliability_score=0.86,
            green_credits=80,
            digilocker_verified=True,
            kyc_token_hash="demo_kyc_hmac_verified_amit",
            consent_face_checkin=False,
        ),
        User(
            user_id="usr_sneha",
            display_name="Sneha Nair (Occasional)",
            email="sneha.demo@mahacommute.in",
            role="PASSENGER",
            organization_id=None,
            preferred_origin_id="district_court",
            preferred_dest_id="sppu",
            flexibility_mins=45,
            reliability_score=0.84,
            green_credits=40,
            digilocker_verified=False,
            consent_face_checkin=False,
        ),
        User(
            user_id="usr_corp_admin",
            display_name="Meera Joshi (Corp Mobility)",
            email="corp.demo@mahacommute.in",
            role="CORPORATE_ADMIN",
            organization_id="infosys",
        ),
        User(
            user_id="usr_metro_admin",
            display_name="R. Patwardhan (Metro Ops)",
            email="ops.demo@mahacommute.in",
            role="METRO_ADMIN",
        ),
        User(
            user_id="usr_feeder_ops",
            display_name="S. Pawar (Feeder Dispatch)",
            email="feeder.demo@mahacommute.in",
            role="FEEDER_OPERATOR",
        ),
        User(
            user_id="usr_grievance_admin",
            display_name="A. Kulkarni (Resolve Desk)",
            email="resolve.demo@mahacommute.in",
            role="GRIEVANCE_ADMIN",
        ),
    ]
    db.add_all(users)
    db.flush()

    today_str = date.today().isoformat()
    tomorrow_str = (date.today() + timedelta(days=1)).isoformat()

    # Seed realistic 50k/day Pink Line baseline across 6 AM - 10 PM
    hour_weights = {
        6: 0.03, 7: 0.06, 8: 0.14, 9: 0.17, 10: 0.09,
        11: 0.05, 12: 0.04, 13: 0.04, 14: 0.04, 15: 0.04,
        16: 0.05, 17: 0.08, 18: 0.10, 19: 0.04, 20: 0.02, 21: 0.01, 22: 0.01,
    }
    station_weights = {
        "district_court": 0.22,
        "wakad_chowk": 0.15,
        "hinjawadi_ph2_c2": 0.11,
        "hinjawadi_ph2_c1": 0.09,
        "maan": 0.10,
        "hinjawadi_ph1": 0.08,
        "aundh": 0.06,
        "sppu": 0.05,
        "balewadi_high_street": 0.04,
    }
    for s in PINK_LINE_STATIONS:
        sid, _, _, _, is_op, *_ = s
        sw = station_weights.get(sid, 0.015) if is_op else 0.0
        for hr, hw in hour_weights.items():
            base_total = int(50000 * sw * hw)
            wb = int(base_total * (0.72 if hr <= 12 else 0.30))
            eb = max(0, base_total - wb)
            interchange_w = int(wb * 0.35) if sid == "district_court" else 0
            db.add(BaselineDemand(
                station_id=sid, hour=hr, direction="WESTBOUND_HINJAWADI",
                historical_avg=wb, unscheduled_est=max(10, int(wb * 0.55)), interchange_surge=interchange_w,
            ))
            db.add(BaselineDemand(
                station_id=sid, hour=hr, direction="EASTBOUND_CITY",
                historical_avg=eb, unscheduled_est=max(10, int(eb * 0.55)), interchange_surge=0,
            ))

    # Synthetic employer roster waves (non-overlapping aggregate)
    rosters = [
        EmployeeRoster(roster_id="rst_infy_0830", organization_id="infosys", station_id="hinjawadi_ph2_c2", shift_date=tomorrow_str, slot_bucket="08:30", direction="WESTBOUND_HINJAWADI", headcount=420, flexible_pct=0.35),
        EmployeeRoster(roster_id="rst_infy_0900", organization_id="infosys", station_id="hinjawadi_ph2_c2", shift_date=tomorrow_str, slot_bucket="09:00", direction="WESTBOUND_HINJAWADI", headcount=680, flexible_pct=0.40),
        EmployeeRoster(roster_id="rst_wipro_0900", organization_id="wipro", station_id="hinjawadi_ph2_c1", shift_date=tomorrow_str, slot_bucket="09:00", direction="WESTBOUND_HINJAWADI", headcount=460, flexible_pct=0.25),
        EmployeeRoster(roster_id="rst_tcs_0845", organization_id="tcs", station_id="maan", shift_date=tomorrow_str, slot_bucket="08:45", direction="WESTBOUND_HINJAWADI", headcount=520, flexible_pct=0.30),
    ]
    db.add_all(rosters)

    # Demo journeys
    journeys = [
        Journey(
            journey_id="jrn_demo_001",
            user_id="usr_priya",
            organization_id="infosys",
            origin_station_id="district_court",
            dest_station_id="hinjawadi_ph2_c2",
            journey_date=today_str,
            direction="WESTBOUND_HINJAWADI",
            arrival_deadline="10:00",
            recommended_departure="08:50",
            slot_bucket="08:45",
            recurrence_days_json=["Mon", "Tue", "Thu", "Fri"],
            wfh_days_json=["Wed"],
            flexibility_mins=30,
            status="CONFIRMED",
            estimated_duration_mins=38,
            estimated_fare_inr=55,
            passenger_hours_saved=0.28,
            optimizer_note="District Court -> Hinjawadi Ph-II Circle II. Use One Pune NCMC card to bypass dual-QR queue.",
            qr_token="MC-QR-JRN001-PRIYA",
        ),
        Journey(
            journey_id="jrn_demo_002",
            user_id="usr_amit",
            organization_id="wipro",
            origin_station_id="wakad_chowk",
            dest_station_id="hinjawadi_ph2_c1",
            journey_date=today_str,
            direction="WESTBOUND_HINJAWADI",
            arrival_deadline="09:30",
            recommended_departure="09:00",
            slot_bucket="09:00",
            recurrence_days_json=["Mon", "Tue", "Wed", "Thu"],
            wfh_days_json=["Fri"],
            flexibility_mins=0,
            status="CONFIRMED",
            estimated_duration_mins=12,
            estimated_fare_inr=20,
            passenger_hours_saved=0.10,
            optimizer_note="Fixed shift protected. Wakad Chowk lacks parking—take PMPML W-04 feeder to station.",
            qr_token="MC-QR-JRN002-AMIT",
        ),
    ]
    db.add_all(journeys)

    # Feeders (including the exact 09:15 -> 08:58 MetroPulse Resolve synchronization scenario!)
    feeders = [
        FeederSchedule(
            feeder_id="fdr_infy_01",
            provider="PMPML",
            station_id="hinjawadi_ph2_c2",
            destination_zone="Infosys Phase 2 Gate 3",
            route_code="M-14",
            departure_time="09:15",
            proposed_departure_time="08:58",
            vehicle_capacity=45,
            projected_riders=42,
            avg_wait_mins=22,
            status="PROPOSED",
        ),
        FeederSchedule(
            feeder_id="fdr_wipro_01",
            provider="HIA_METROZIP",
            station_id="hinjawadi_ph2_c1",
            destination_zone="Embassy TechZone & Wipro",
            route_code="MZ-202",
            departure_time="09:05",
            proposed_departure_time=None,
            vehicle_capacity=38,
            projected_riders=31,
            avg_wait_mins=6,
            status="PUBLISHED",
        ),
        FeederSchedule(
            feeder_id="fdr_maan_01",
            provider="PMPML",
            station_id="maan",
            destination_zone="TCS Sahyadri & Blue Ridge",
            route_code="M-01",
            departure_time="09:10",
            proposed_departure_time="09:02",
            vehicle_capacity=45,
            projected_riders=39,
            avg_wait_mins=14,
            status="PROPOSED",
        ),
    ]
    db.add_all(feeders)

    # Seed sample MetroPulse Resolve grievances (linking directly to feeder fdr_infy_01!)
    g1 = Grievance(
        grievance_id="grv_demo_001",
        user_id="usr_priya",
        station_id="hinjawadi_ph2_c2",
        category="Feeder Connectivity",
        priority="P2",
        status="IN_PROGRESS",
        description="Train arrives at 08:53 AM but PMPML M-14 feeder bus to Infosys Gate 3 departs at 09:15 AM (22 min wait).",
        gemini_summary="22-min feeder transfer gap at Hinjawadi Ph-II Circle II after 08:53 train arrival (86 related reports in cluster).",
        cluster_key="hinjawadi_ph2_feeder_wait",
        department="Feeder Transport",
    )
    g2 = Grievance(
        grievance_id="grv_demo_002",
        user_id="usr_amit",
        station_id="district_court",
        category="Ticketing/Payments",
        priority="P2",
        status="ASSIGNED",
        description="Dual QR ticket scan for Aqua Line to Pink Line transfer caused 8 minute queue at AFC gate.",
        gemini_summary="District Court dual-QR AFC gate congestion during morning interchange wave.",
        cluster_key="district_court_dual_qr",
        department="AFC Ticketing",
    )
    db.add_all([g1, g2])
    db.add_all([
        GrievanceHistory(grievance_id="grv_demo_001", from_status=None, to_status="SUBMITTED", actor_role="PASSENGER", note="Submitted via MetroPulse Resolve"),
        GrievanceHistory(grievance_id="grv_demo_001", from_status="SUBMITTED", to_status="IN_PROGRESS", actor_role="GRIEVANCE_ADMIN", note="Clustered with 86 reports; digital twin proposed 08:58 shuttle."),
        GrievanceHistory(grievance_id="grv_demo_002", from_status=None, to_status="SUBMITTED", actor_role="PASSENGER", note="Submitted via MetroPulse Resolve"),
    ])

    db.commit()
