export type PortalRole =
  | 'PASSENGER'
  | 'CORPORATE_ADMIN'
  | 'METRO_ADMIN'
  | 'FEEDER_OPERATOR'
  | 'GRIEVANCE_ADMIN'
  | 'KIOSK';

export interface Station {
  station_id: string;
  order_idx: number;
  station_name: string;
  landmark: string;
  is_operational: boolean;
  cumulative_mins_from_maan: number;
  has_adequate_parking: boolean;
  step_free_accessible: boolean;
  is_interchange: boolean;
  feeder_routes: string[];
}

export interface UserProfile {
  user_id: string;
  display_name: string;
  email: string;
  role: PortalRole;
  organization_id: string | null;
  preferred_origin_id: string | null;
  preferred_dest_id: string | null;
  flexibility_mins: number;
  reliability_score: number;
  green_credits: number;
  digilocker_verified: boolean;
  consent_face_checkin: boolean;
  step_free_required: boolean;
  language: string;
}

export interface Journey {
  journey_id: string;
  user_id: string;
  origin_station_id: string;
  origin_name: string;
  dest_station_id: string;
  dest_name: string;
  journey_date: string;
  direction: string;
  arrival_deadline: string;
  recommended_departure: string;
  slot_bucket: string;
  recurrence_days: string[];
  wfh_days: string[];
  status: string;
  estimated_duration_mins: number;
  estimated_fare_inr: number;
  passenger_hours_saved: number;
  optimizer_note: string;
  qr_token: string;
}

export interface OptimizationResult {
  feasible: boolean;
  reason?: string;
  origin_station_id: string;
  origin_station_name: string;
  dest_station_id: string;
  dest_station_name: string;
  direction: string;
  baseline_departure: string;
  baseline_load_pct: number;
  recommended_departure: string;
  slot_bucket: string;
  recommended_load_pct: number;
  seat_probability_pct: number;
  green_window_shifted: boolean;
  offset_mins: number;
  estimated_duration_mins: number;
  estimated_fare_inr: number;
  passenger_hours_saved: number;
  feeder_connection: string;
  advisories: string[];
}

export interface GrievanceItem {
  grievance_id: string;
  user_id: string;
  station_id: string;
  station_name: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  gemini_summary: string;
  cluster_key: string;
  department: string;
  is_sensitive_safety: boolean;
  resolution_note: string | null;
  created_at: string;
}

export interface FeederItem {
  feeder_id: string;
  provider: string;
  station_id: string;
  station_name: string;
  destination_zone: string;
  route_code: string;
  departure_time: string;
  proposed_departure_time: string | null;
  vehicle_capacity: number;
  projected_riders: number;
  avg_wait_mins: number;
  status: string;
  occupancy_pct: number;
}
