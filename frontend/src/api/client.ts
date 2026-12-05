const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const API_BASE = `${API_ORIGIN}/api`;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(body.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getStations: () => request<{ active_count: number; pending_count: number; stations: any[] }>('/stations'),
  getUsers: () => request<any[]>('/users'),
  verifyDigiLocker: (user_id: string, aadhaar_last4_demo: string) =>
    request<any>('/kyc/digilocker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id, consent_accepted: true, aadhaar_last4_demo }),
    }),
  enrollFace: (user_id: string, image_base64: string) =>
    request<any>('/biometrics/enroll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id, consent_accepted: true, image_base64 }),
    }),
  revokeFace: (user_id: string) => request<any>(`/biometrics/enroll/${user_id}`, { method: 'DELETE' }),
  planWithAi: (formData: FormData) =>
    request<any>('/ai/plan', { method: 'POST', body: formData }),
  createJourney: (payload: any) =>
    request<any>('/journeys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  patchJourney: (id: string, action: string) =>
    request<any>(`/journeys/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    }),
  getJourneys: (userId?: string) => request<any[]>(userId ? `/journeys?user_id=${userId}` : '/journeys'),
  checkIn: (payload: any) =>
    request<any>('/checkins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  checkOut: (payload: any) =>
    request<any>('/checkouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getRecentCheckins: () => request<any[]>('/checkins/recent'),
  getFirstTimerGuide: (originId: string, destId: string, depTime: string) =>
    request<any>(`/navigation/first-timer?origin_station_id=${originId}&dest_station_id=${destId}&departure_time=${depTime}`),
  getOrganizations: () => request<any>('/organizations'),
  importRoster: (payload: any) =>
    request<any>('/organizations/rosters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getDemand: (direction = 'WESTBOUND_HINJAWADI', includePending = false) =>
    request<any>(`/demand?direction=${direction}&include_pending_4=${includePending}`),
  getStepwise: (hour = 9, direction = 'WESTBOUND_HINJAWADI', includePending = false) =>
    request<any>(`/stepwise?hour=${hour}&direction=${direction}&include_pending_4=${includePending}`),
  runScenario: (payload: any) =>
    request<any>('/scenarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getFeeders: () => request<any[]>('/feeders'),
  approveFeeder: (feeder_id: string, role = 'FEEDER_OPERATOR') =>
    request<any>('/feeders/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Metro-Role': role },
      body: JSON.stringify({ feeder_id, approve: true }),
    }),
  getGrievances: (userId?: string) => request<any[]>(userId ? `/grievances?user_id=${userId}` : '/grievances'),
  getGrievanceInsights: () => request<any>('/grievances/insights'),
  createGrievance: (payload: any) =>
    request<any>('/grievances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  patchGrievanceStatus: (id: string, to_status: string, note: string) =>
    request<any>(`/grievances/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to_status, note, actor_role: 'GRIEVANCE_ADMIN' }),
    }),
  getImpact: () => request<any>('/impact'),
  getAuditLogs: () => request<any[]>('/audit-logs'),
};
