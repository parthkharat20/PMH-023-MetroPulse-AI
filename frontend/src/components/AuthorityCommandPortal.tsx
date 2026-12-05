import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  BarChart3,
  Clock,
  Cpu,
  Layers,
  MessageSquareWarning,
  Radio,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { API_BASE, api } from '../api/client';
import { GrievanceItem } from '../types/metro';
import { ThreeCoachVisualizer } from './MetroVisuals';

interface Props {
  mode: 'METRO_ADMIN' | 'GRIEVANCE_ADMIN';
  grievances: GrievanceItem[];
  onRefresh: () => void;
}

const cellColor = (cat: string) => {
  switch (cat) {
    case 'Low':
      return 'bg-emerald-100 text-emerald-900';
    case 'Moderate':
      return 'bg-blue-100 text-blue-900';
    case 'Busy':
      return 'bg-amber-200 text-amber-950';
    case 'High':
      return 'bg-orange-400 text-white';
    case 'Critical':
      return 'bg-red-600 text-white font-bold';
    default:
      return 'bg-slate-100 text-slate-400';
  }
};

export const AuthorityCommandPortal: React.FC<Props> = ({ mode, grievances, onRefresh }) => {
  const [direction, setDirection] = useState<'WESTBOUND_HINJAWADI' | 'EASTBOUND_CITY'>('WESTBOUND_HINJAWADI');
  const [includePending, setIncludePending] = useState(false);
  const [stepHour, setStepHour] = useState(9);
  const [demandData, setDemandData] = useState<any | null>(null);
  const [stepwiseData, setStepwiseData] = useState<any | null>(null);
  const [impact, setImpact] = useState<any | null>(null);
  const [insights, setInsights] = useState<any | null>(null);
  const [liveEvents, setLiveEvents] = useState<any[]>([]);

  // Digital Twin / What-If state
  const [addEmployees, setAddEmployees] = useState(500);
  const [adoptionPct, setAdoptionPct] = useState(60);
  const [staggerPct, setStaggerPct] = useState(20);
  const [monsoonPct, setMonsoonPct] = useState(0);
  const [feederSync, setFeederSync] = useState(true);
  const [simResult, setSimResult] = useState<any | null>(null);

  const loadAuthority = async () => {
    const [d, sw, imp, ins] = await Promise.all([
      api.getDemand(direction, includePending),
      api.getStepwise(stepHour, direction, includePending),
      api.getImpact(),
      api.getGrievanceInsights(),
    ]);
    setDemandData(d);
    setStepwiseData(sw);
    setImpact(imp);
    setInsights(ins);
  };

  useEffect(() => {
    loadAuthority();
  }, [direction, includePending, stepHour]);

  useEffect(() => {
    const es = new EventSource(`${API_BASE}/events`);
    es.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed.type !== 'HEARTBEAT' && parsed.type !== 'CONNECTED') {
          setLiveEvents((prev) => [parsed, ...prev].slice(0, 6));
          loadAuthority();
          onRefresh();
        }
      } catch {
        // Ignore malformed SSE
      }
    };
    return () => es.close();
  }, []);

  const handleRunSim = async () => {
    const res = await api.runScenario({
      additional_employees: addEmployees,
      metro_adoption_pct: adoptionPct,
      shift_off_peak_pct: staggerPct,
      monsoon_surge_pct: monsoonPct,
      activate_pending_4_stations: includePending,
      feeder_reschedule_demo: feederSync,
    });
    setSimResult(res);
  };

  const handleGrievanceStep = async (id: string, nextStatus: string) => {
    await api.patchGrievanceStatus(id, nextStatus, `Transitioned to ${nextStatus} by Resolve Desk`);
    onRefresh();
    loadAuthority();
  };

  const p0Alerts = grievances.filter((g) => g.priority === 'P0' && g.status !== 'VERIFIED' && g.status !== 'RESOLVED');

  return (
    <div className="space-y-6">
      {/* P0 Emergency / Women SOS Banner */}
      {p0Alerts.length > 0 && (
        <div className="bg-red-600 text-white rounded-lg p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertOctagon className="w-6 h-6 shrink-0" />
            <div>
              <div className="text-xs font-mono uppercase font-bold tracking-wider">P0 Emergency / Women SOS Active</div>
              <div className="text-sm font-medium">
                {p0Alerts[0].station_name}: {p0Alerts[0].gemini_summary}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleGrievanceStep(p0Alerts[0].grievance_id, 'RESOLVED')}
            className="cursor-pointer min-h-[40px] px-4 py-1.5 text-xs font-bold bg-white text-red-700 rounded hover:bg-red-50"
          >
            Confirm RPF Dispatched &amp; Resolve
          </button>
        </div>
      )}

      {/* North-Star & Operational KPIs */}
      {demandData && impact && (
        <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-blue-900 text-white rounded-lg p-4">
            <div className="text-xs font-mono uppercase text-blue-200">North Star · Time Saved</div>
            <div className="text-2xl font-bold font-mono mt-1">{impact.passenger_hours_saved} hrs</div>
            <div className="text-xs text-blue-200 mt-0.5">Avg wait -{impact.avg_wait_reduction_mins}m</div>
          </div>
          <div className="bg-white border border-blue-100 rounded-lg p-4">
            <div className="text-xs font-mono text-slate-500 uppercase">Scheduled Journeys</div>
            <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
              {demandData.summary.total_scheduled_journeys.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Confirmed user slots</div>
          </div>
          <div className="bg-white border border-blue-100 rounded-lg p-4">
            <div className="text-xs font-mono text-slate-500 uppercase">Observed Check-Ins</div>
            <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">
              {demandData.summary.actual_checkins.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Face / QR verified</div>
          </div>
          <div className="bg-white border border-blue-100 rounded-lg p-4">
            <div className="text-xs font-mono text-slate-500 uppercase">Est. Unscheduled</div>
            <div className="text-2xl font-bold font-mono text-amber-700 mt-1">
              {demandData.summary.estimated_unscheduled.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Deduplicated residual</div>
          </div>
          <div className="bg-white border border-blue-100 rounded-lg p-4">
            <div className="text-xs font-mono text-slate-500 uppercase">Total Predicted</div>
            <div className="text-2xl font-bold font-mono text-blue-900 mt-1">
              {demandData.summary.total_predicted_ridership.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">WAPE {demandData.summary.forecast_wape_pct}% (Demo)</div>
          </div>
        </section>
      )}

      {mode === 'METRO_ADMIN' && demandData && stepwiseData && (
        <>
          {/* Controls & Live SSE Feed */}
          <div className="bg-white border border-blue-100 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDirection('WESTBOUND_HINJAWADI')}
                className={`cursor-pointer min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded ${
                  direction === 'WESTBOUND_HINJAWADI' ? 'bg-blue-800 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                District Court → Maan (Morning IT Flow)
              </button>
              <button
                type="button"
                onClick={() => setDirection('EASTBOUND_CITY')}
                className={`cursor-pointer min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded ${
                  direction === 'EASTBOUND_CITY' ? 'bg-blue-800 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Maan → District Court (Evening Return)
              </button>
              <label className="cursor-pointer inline-flex items-center gap-2 text-xs font-medium text-slate-700 ml-2">
                <input type="checkbox" checked={includePending} onChange={(e) => setIncludePending(e.target.checked)} />
                Simulate Jan 2027 (All 23 Stations Active)
              </label>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-700">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              SSE Live Stream ({liveEvents.length} recent events)
            </div>
          </div>

          {/* Stepwise Corridor Link-Load Strip (3-Coach Ceiling & Left-Behind Risk) */}
          <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-pink-600" />
                  Stepwise Corridor Load &amp; Left-Behind Predictor ({stepwiseData.label})
                </h3>
                <p className="text-xs text-slate-600">
                  3-coach Alstom capacity: {stepwiseData.capacity_15m.toLocaleString()} pax / 15-min window · Bottleneck:{' '}
                  <strong>{stepwiseData.critical_bottleneck_station || 'Within capacity'}</strong> (Est left-behind: {stepwiseData.max_left_behind_est})
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-slate-500" />
                <input
                  type="range"
                  min={6}
                  max={22}
                  value={stepHour}
                  onChange={(e) => setStepHour(Number(e.target.value))}
                  aria-label="Stepwise time hour slider"
                  className="w-40 cursor-pointer"
                />
                <span className="font-mono text-sm font-bold text-blue-900">{String(stepHour).padStart(2, '0')}:00</span>
              </div>
            </div>

            <ThreeCoachVisualizer
              loadPct={Math.max(...stepwiseData.steps.map((s: any) => s.load_pct), 25)}
              label={`Peak Train Load at ${stepwiseData.label}`}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {stepwiseData.steps.map((st: any) => (
                <div
                  key={st.station_id}
                  className={`p-2 rounded border text-xs ${
                    !st.is_operational
                      ? 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
                      : st.left_behind_est > 0
                        ? 'bg-red-50 border-red-300 text-red-900'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="font-semibold truncate" title={st.station_name}>{st.station_name}</div>
                  <div className="font-mono text-[11px] mt-1">
                    {st.is_operational ? `${st.load_pct}% load` : 'Pending Jan 27'}
                  </div>
                  {st.left_behind_est > 0 && (
                    <div className="text-[10px] font-bold text-red-700 mt-0.5">+{st.left_behind_est} left behind</div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 23-Station x 17-Hour Heatmap */}
          <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-700" />
                Station × Hour Passenger Demand Heatmap (19 Active + 4 Pending)
              </h3>
              <span className="text-xs font-mono text-slate-500">{demandData.data_freshness}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 font-mono text-slate-500">
                    <th className="py-2 px-2 text-left min-w-[180px]">Station</th>
                    {Array.from({ length: 17 }, (_, i) => i + 6).map((hr) => (
                      <th key={hr} className="py-2 px-1 text-center">{hr}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {demandData.heatmap.map((row: any) => (
                    <tr key={row.station_id} className="border-b border-slate-100">
                      <td className="py-1.5 px-2 font-medium text-slate-800 whitespace-nowrap">
                        {row.station_name}
                        {!row.is_operational && <span className="ml-1 text-[10px] text-slate-400">(Pending)</span>}
                      </td>
                      {row.cells.map((c: any) => (
                        <td key={c.hour} className="p-0.5 text-center">
                          <div
                            title={`${row.station_name} @ ${c.hour}:00\nTotal: ${c.total_predicted} [p10 ${c.p10} - p90 ${c.p90}]\nScheduled: ${c.scheduled} | Observed: ${c.actual_checkins} | Unscheduled: ${c.unscheduled_est}`}
                            className={`rounded py-1 font-mono ${cellColor(c.category)}`}
                          >
                            {row.is_operational ? c.total_predicted : '-'}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Hourly Chart + Digital Twin What-If Simulator */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-3">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-700" />
                Scheduled vs. Unscheduled Hourly Ridership
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demandData.hourly_totals}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="scheduled" name="Scheduled" stackId="a" fill="#1E40AF" />
                    <Bar dataKey="unscheduled_est" name="Est. Unscheduled" stackId="a" fill="#D97706" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-pink-600" />
                  AI Digital Twin What-If Simulator
                </h3>
                <span className="text-[11px] font-mono bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200">
                  ADVISORY ONLY
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-600">Extra Staff: <strong>{addEmployees}</strong></span>
                  <input type="range" min={0} max={2000} step={100} value={addEmployees} onChange={(e) => setAddEmployees(Number(e.target.value))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">Metro Adoption: <strong>{adoptionPct}%</strong></span>
                  <input type="range" min={10} max={90} step={5} value={adoptionPct} onChange={(e) => setAdoptionPct(Number(e.target.value))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">Shift Off-Peak: <strong>{staggerPct}%</strong></span>
                  <input type="range" min={0} max={60} step={5} value={staggerPct} onChange={(e) => setStaggerPct(Number(e.target.value))} className="w-full" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">Monsoon Surge: <strong>+{monsoonPct}%</strong></span>
                  <input type="range" min={0} max={40} step={5} value={monsoonPct} onChange={(e) => setMonsoonPct(Number(e.target.value))} className="w-full" />
                </label>
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={feederSync} onChange={(e) => setFeederSync(e.target.checked)} />
                  Test 08:58 Feeder Sync (vs 09:15)
                </label>
                <button
                  type="button"
                  onClick={handleRunSim}
                  className="cursor-pointer min-h-[40px] px-4 py-2 text-xs font-semibold bg-blue-800 text-white rounded hover:bg-blue-900"
                >
                  Run Digital Twin
                </button>
              </div>

              {simResult && (
                <div className="p-3 rounded bg-slate-50 border border-slate-200 text-xs space-y-2">
                  <div className="font-mono font-semibold text-blue-900">
                    Peak Load: {simResult.calculations.baseline_peak_load_pct}% → {simResult.calculations.updated_peak_load_pct}% · Net Saved:{' '}
                    {simResult.calculations.net_passenger_hours_saved} pax-hrs
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-slate-700">{simResult.gemini_brief}</pre>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* MetroPulse Resolve Grievance Admin Queue */}
      <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <MessageSquareWarning className="w-4 h-4 text-amber-600" />
            MetroPulse Resolve — Grievance &amp; Hotspot Queue
          </h3>
          {insights && (
            <div className="flex flex-wrap gap-2">
              {insights.clusters.map((c: any) => (
                <span key={c.cluster_key} className="text-xs font-mono bg-amber-50 border border-amber-200 text-amber-900 px-2 py-0.5 rounded">
                  {c.station_name}: {c.category} ({c.count})
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          {grievances.map((g) => (
            <div key={g.grievance_id} className="p-3 rounded border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className={`font-mono px-1.5 py-0.5 rounded font-bold ${g.priority === 'P0' ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-800'}`}>
                    {g.priority}
                  </span>
                  <span className="font-semibold text-slate-900">{g.station_name} · {g.category}</span>
                  <span className="font-mono text-blue-700">{g.status}</span>
                </div>
                <div className="text-slate-700">{g.gemini_summary}</div>
              </div>
              <div className="flex gap-1.5">
                {g.status !== 'RESOLVED' && g.status !== 'VERIFIED' && (
                  <button
                    type="button"
                    onClick={() => handleGrievanceStep(g.grievance_id, 'RESOLVED')}
                    className="cursor-pointer min-h-[36px] px-3 py-1 bg-emerald-700 text-white rounded font-semibold hover:bg-emerald-800"
                  >
                    Mark Resolved
                  </button>
                )}
                {g.status === 'RESOLVED' && (
                  <button
                    type="button"
                    onClick={() => handleGrievanceStep(g.grievance_id, 'VERIFIED')}
                    className="cursor-pointer min-h-[36px] px-3 py-1 bg-blue-800 text-white rounded font-semibold hover:bg-blue-900"
                  >
                    Verify Outcome
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
