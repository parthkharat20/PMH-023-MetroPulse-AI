import React, { useEffect, useState } from 'react';
import { Building2, Bus, CheckCircle2, Leaf, Upload } from 'lucide-react';
import { api } from '../api/client';
import { FeederItem, Station } from '../types/metro';

interface Props {
  mode: 'CORPORATE' | 'FEEDER';
  stations: Station[];
  onRefresh: () => void;
}

export const CorporateFeederPortal: React.FC<Props> = ({ mode, stations, onRefresh }) => {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [feeders, setFeeders] = useState<FeederItem[]>([]);
  const [orgId, setOrgId] = useState('infosys');
  const [stationId, setStationId] = useState('hinjawadi_ph2_c2');
  const [slotBucket, setSlotBucket] = useState('09:30');
  const [headcount, setHeadcount] = useState(250);
  const [msg, setMsg] = useState<string | null>(null);

  const loadData = async () => {
    const [o, f] = await Promise.all([api.getOrganizations(), api.getFeeders()]);
    setOrgs(o.organizations || []);
    setFeeders(f || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleImportRoster = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.importRoster({
      org_id: orgId,
      station_id: stationId,
      shift_date: new Date().toISOString().slice(0, 10),
      slot_bucket: slotBucket,
      headcount: Number(headcount),
      flexible_pct: 0.35,
    });
    setMsg(`Aggregate roster wave (+${headcount} employees at ${slotBucket}) imported without PII.`);
    await loadData();
    onRefresh();
  };

  const handleApproveFeeder = async (feederId: string) => {
    const res = await api.approveFeeder(feederId, 'FEEDER_OPERATOR');
    setMsg(`Feeder ${res.feeder_id} approved & published at ${res.departure_time} (avg wait reduced to ${res.avg_wait_mins} min).`);
    await loadData();
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {mode === 'CORPORATE' ? (
        <>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Privacy Guard:</strong> Displays aggregate employer mobility &amp; Scope-3 ESG metrics only. Individual employee identities and schedules are never exposed.
            </span>
            <span className="font-mono bg-white px-2 py-0.5 rounded border border-blue-200">SYNTHETIC ILLUSTRATIVE COHORTS</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {orgs.map((o) => (
              <div key={o.org_id} className="bg-white border border-blue-100 rounded-lg p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-blue-700" />
                      {o.name}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">{o.office_station_name}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-slate-50 border border-slate-100">
                    <div className="text-slate-500">Enrolled / Metro</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {o.enrolled_employees} / {o.scheduled_metro_commuters} ({o.metro_adoption_pct}%)
                    </div>
                  </div>
                  <div className="p-2 rounded bg-emerald-50 border border-emerald-100">
                    <div className="text-emerald-700 flex items-center gap-1">
                      <Leaf className="w-3 h-3" /> CO₂ Saved/Day
                    </div>
                    <div className="font-mono font-bold text-emerald-900 mt-0.5">{o.co2_saved_daily_kg} kg</div>
                  </div>
                </div>
                <div className="text-xs text-slate-600">
                  Flex Window: <strong>±{o.flexible_window_mins}m</strong> · Hybrid WFH: <strong>{o.hybrid_wfh_days.join(', ')}</strong>
                </div>
                <div className="space-y-1">
                  {o.shift_waves.map((w: any) => (
                    <div key={w.roster_id} className="flex items-center justify-between text-xs font-mono bg-slate-50 px-2 py-1 rounded">
                      <span>{w.slot_bucket}</span>
                      <span>{w.headcount} pax ({w.flexible_pct}% flex)</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-3">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-700" />
              Import Authorized Aggregate Shift Demand (No PII)
            </h3>
            <form onSubmit={handleImportRoster} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select value={orgId} onChange={(e) => setOrgId(e.target.value)} className="min-h-[44px] px-3 text-sm border border-slate-300 rounded">
                <option value="infosys">Infosys Hinjawadi</option>
                <option value="wipro">Wipro Ph-2</option>
                <option value="tcs">TCS Sahyadri</option>
              </select>
              <select value={stationId} onChange={(e) => setStationId(e.target.value)} className="min-h-[44px] px-3 text-sm border border-slate-300 rounded">
                {stations.filter((s) => s.is_operational).map((s) => (
                  <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  value={slotBucket}
                  onChange={(e) => setSlotBucket(e.target.value)}
                  className="w-24 min-h-[44px] px-2.5 text-sm font-mono border border-slate-300 rounded"
                />
                <input
                  type="number"
                  value={headcount}
                  onChange={(e) => setHeadcount(Number(e.target.value))}
                  min={20}
                  max={2000}
                  className="flex-1 min-h-[44px] px-2.5 text-sm font-mono border border-slate-300 rounded"
                />
              </div>
              <button type="submit" className="cursor-pointer min-h-[44px] px-4 py-2 text-sm font-semibold bg-blue-800 text-white rounded hover:bg-blue-900">
                Add Aggregate Shift
              </button>
            </form>
          </section>
        </>
      ) : (
        <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Bus className="w-5 h-5 text-blue-700" />
                Feeder Transport Coordination (PMPML &amp; HIA MetroZip)
              </h2>
              <p className="text-xs text-slate-600">
                Synchronize last-mile departures with metro train arrivals. Schedule changes require explicit human operator approval.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-mono text-slate-500 uppercase">
                  <th className="py-2.5 px-3">Provider / Route</th>
                  <th className="py-2.5 px-3">Metro Station → Zone</th>
                  <th className="py-2.5 px-3">Current Dep</th>
                  <th className="py-2.5 px-3">Optimizer Proposal</th>
                  <th className="py-2.5 px-3">Load / Wait</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feeders.map((f) => (
                  <tr key={f.feeder_id} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-medium text-slate-900">
                      {f.provider} <span className="font-mono text-xs text-blue-700">{f.route_code}</span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">
                      <strong>{f.station_name}</strong> → {f.destination_zone}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs">{f.departure_time}</td>
                    <td className="py-3 px-3 font-mono text-xs">
                      {f.proposed_departure_time ? (
                        <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-semibold">
                          Sync to {f.proposed_departure_time}
                        </span>
                      ) : (
                        <span className="text-slate-400">Synchronized</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs">
                      {f.projected_riders}/{f.vehicle_capacity} ({f.occupancy_pct}%) · {f.avg_wait_mins}m wait
                    </td>
                    <td className="py-3 px-3">
                      {f.proposed_departure_time ? (
                        <button
                          type="button"
                          onClick={() => handleApproveFeeder(f.feeder_id)}
                          className="cursor-pointer min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded hover:bg-emerald-800"
                        >
                          Approve &amp; Publish
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">{f.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
