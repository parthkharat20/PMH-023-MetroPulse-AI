import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileImage,
  Leaf,
  Navigation,
  Sparkles,
  TrainFront,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { GrievanceItem, Journey, OptimizationResult, Station, UserProfile } from '../types/metro';
import { BiometricKioskPanel } from './BiometricKioskPanel';

interface Props {
  user: UserProfile;
  stations: Station[];
  journeys: Journey[];
  grievances: GrievanceItem[];
  onRefresh: () => void;
}

export const PassengerPortal: React.FC<Props> = ({ user, stations, journeys, grievances, onRefresh }) => {
  const [prompt, setPrompt] = useState(
    'I work at Infosys in Hinjawadi. Reach office by 10 AM from District Court Mon to Fri, Wednesdays WFH.',
  );
  const [rosterFile, setRosterFile] = useState<File | null>(null);
  const [aiResponse, setAiResponse] = useState<{ ai_engine: string; extracted: any; optimization: OptimizationResult } | null>(null);
  const [navGuide, setNavGuide] = useState<any | null>(null);
  const [grievanceText, setGrievanceText] = useState('');
  const [grievanceStation, setGrievanceStation] = useState('hinjawadi_ph2_c2');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const nextJourney = journeys.find((j) => j.status === 'CONFIRMED' || j.status === 'CHECKED_IN');

  useEffect(() => {
    api
      .getFirstTimerGuide(
        user.preferred_origin_id || 'district_court',
        user.preferred_dest_id || 'hinjawadi_ph2_c2',
        '08:50',
      )
      .then(setNavGuide)
      .catch(() => {});
  }, [user.user_id]);

  const handlePlan = async (customText?: string) => {
    setBusy(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append('user_id', user.user_id);
      fd.append('prompt_text', customText ?? prompt);
      if (rosterFile) fd.append('roster_image', rosterFile);
      const res = await api.planWithAi(fd);
      setAiResponse(res);
      if (res.optimization?.feasible) {
        const guide = await api.getFirstTimerGuide(
          res.optimization.origin_station_id,
          res.optimization.dest_station_id,
          res.optimization.recommended_departure,
        );
        setNavGuide(guide);
      }
    } catch (e: any) {
      setToast(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmJourney = async (useGreenWindow: boolean) => {
    if (!aiResponse?.optimization?.feasible) return;
    const opt = aiResponse.optimization;
    const ext = aiResponse.extracted;
    setBusy(true);
    try {
      await api.createJourney({
        user_id: user.user_id,
        origin_station_id: opt.origin_station_id,
        dest_station_id: opt.dest_station_id,
        journey_date: ext.journey_date,
        arrival_deadline: ext.arrival_deadline,
        recommended_departure: useGreenWindow ? opt.recommended_departure : opt.baseline_departure,
        slot_bucket: opt.slot_bucket,
        flexibility_mins: ext.flexibility_mins,
        recurrence_days: ext.working_days || ['Mon', 'Tue', 'Thu', 'Fri'],
        wfh_days: ext.wfh_days || [],
        passenger_hours_saved: useGreenWindow ? opt.passenger_hours_saved : 0.05,
        optimizer_note: `${opt.feeder_connection}. ${opt.advisories.join(' ')}`,
      });
      setToast('Journey confirmed and live forecast updated.');
      setAiResponse(null);
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (id: string) => {
    await api.patchJourney(id, 'CANCEL');
    setToast('Journey cancelled and removed from expected demand.');
    onRefresh();
  };

  const handleSubmitGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grievanceText.trim()) return;
    setBusy(true);
    try {
      const res = await api.createGrievance({
        user_id: user.user_id,
        station_id: grievanceStation,
        description: grievanceText,
        is_women_sos: false,
      });
      setGrievanceText('');
      setToast(`Ticket ${res.grievance_id} logged (${res.priority} · ${res.category}).`);
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div role="status" className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top "My Next Ride" Live Strip */}
      {nextJourney && (
        <section className="bg-white border border-blue-200 rounded-lg p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-pink-50 text-pink-700 border border-pink-200">
              <TrainFront className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-pink-700 font-semibold">My Next Ride · {nextJourney.status}</span>
                <span className="text-xs font-mono text-slate-500">{nextJourney.journey_date}</span>
              </div>
              <div className="text-base font-semibold text-slate-900 mt-0.5">
                {nextJourney.origin_name} <ArrowRight className="inline w-4 h-4 mx-1 text-slate-400" /> {nextJourney.dest_name}
              </div>
              <div className="text-xs text-slate-600 mt-1 font-mono">
                Board {nextJourney.recommended_departure} · Est {nextJourney.estimated_duration_mins} min · ₹{nextJourney.estimated_fare_inr} · QR {nextJourney.qr_token}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1.5 rounded">
              <Leaf className="w-3.5 h-3.5" /> {user.green_credits} Green Credits
            </span>
          </div>
        </section>
      )}

      {/* One-Box Gemini Scheduler */}
      <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-pink-600" />
              Where &amp; when do you need to reach?
            </h2>
            <p className="text-sm text-slate-600">
              Describe your commute in plain English or upload a shift roster image. Gemini extracts it for your confirmation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Infosys Ph-2 · 10 AM', text: 'I work at Infosys Phase 2 in Hinjawadi. Need to reach by 10 AM from District Court Mon-Fri, Wed WFH.' },
              { label: 'Wipro Ph-2 · 9:30 AM', text: 'Wipro Phase 2 by 9:30 AM from Wakad Chowk Monday to Thursday.' },
              { label: 'TCS Maan · 9 AM', text: 'TCS Sahyadri Park Maan by 9 AM from Aundh every weekday.' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setPrompt(chip.text);
                  handlePlan(chip.text);
                }}
                className="cursor-pointer min-h-[36px] px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-800 border border-slate-200 rounded-full"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <textarea
            rows={2}
            aria-label="Natural language commute schedule"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="flex-1 p-3 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-blue-700 bg-white"
            placeholder="e.g. Reach Infosys Phase 2 by 10 AM from District Court..."
          />
          <div className="flex flex-col gap-2 min-w-[190px]">
            <label className="cursor-pointer min-h-[44px] px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg flex items-center justify-center gap-1.5 hover:bg-slate-100">
              <FileImage className="w-4 h-4 text-blue-700" />
              {rosterFile ? rosterFile.name.slice(0, 16) : 'Upload Shift Roster'}
              <input type="file" accept="image/*" onChange={(e) => setRosterFile(e.target.files?.[0] || null)} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => handlePlan()}
              disabled={busy}
              className="cursor-pointer min-h-[44px] px-4 py-2 text-sm font-semibold bg-blue-800 text-white rounded-lg hover:bg-blue-900"
            >
              {busy ? 'Analyzing...' : 'Plan with Gemini'}
            </button>
          </div>
        </div>

        {/* Optimization & Anti-Herd Green Window Confirmation */}
        {aiResponse && (
          <div className="border border-blue-200 rounded-lg p-4 bg-slate-50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase text-blue-800 font-semibold">
                Extracted via {aiResponse.ai_engine} · Confirm Before Saving
              </span>
              {aiResponse.extracted.wfh_days?.length > 0 && (
                <span className="text-xs bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                  WFH Skipped: {aiResponse.extracted.wfh_days.join(', ')}
                </span>
              )}
            </div>

            {!aiResponse.optimization.feasible ? (
              <div className="p-3 bg-red-50 text-red-900 rounded text-sm">{aiResponse.optimization.reason}</div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded border border-slate-300 bg-white">
                    <div className="text-xs text-slate-500 font-mono uppercase">Standard Slot</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      Board {aiResponse.optimization.baseline_departure}
                    </div>
                    <div className="text-xs text-slate-700 mt-1">
                      Predicted corridor load: <strong>{aiResponse.optimization.baseline_load_pct}%</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmJourney(false)}
                      className="cursor-pointer mt-3 min-h-[44px] w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-100"
                    >
                      Confirm Standard ({aiResponse.optimization.baseline_departure})
                    </button>
                  </div>

                  <div className="p-3.5 rounded border-2 border-emerald-500 bg-emerald-50/40">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-emerald-800 font-mono font-semibold uppercase">
                        Anti-Herd Green Window
                      </span>
                      <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded font-medium">+25 Credits</span>
                    </div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      Board {aiResponse.optimization.recommended_departure}
                    </div>
                    <div className="text-xs text-slate-700 mt-1">
                      Load: <strong>{aiResponse.optimization.recommended_load_pct}%</strong> · Seat chance:{' '}
                      <strong>{aiResponse.optimization.seat_probability_pct}%</strong> · Est ₹{aiResponse.optimization.estimated_fare_inr}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmJourney(true)}
                      className="cursor-pointer mt-3 min-h-[44px] w-full px-3 py-2 text-xs font-semibold bg-emerald-700 text-white rounded hover:bg-emerald-800"
                    >
                      Accept Green Window &amp; Save
                    </button>
                  </div>
                </div>

                <div className="text-xs text-slate-700 space-y-1">
                  <div>
                    <strong>Last-Mile Sync:</strong> {aiResponse.optimization.feeder_connection}
                  </div>
                  {aiResponse.optimization.advisories.map((a, idx) => (
                    <div key={idx} className="text-amber-800 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {a}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Primary Hero Feature: DigiLocker KYC + 1-to-1 Face Enrollment & Check-In */}
      <BiometricKioskPanel user={user} stations={stations} journeys={journeys} onRefresh={onRefresh} />

      {/* 1st-Timer Guided Navigation + Scheduled Journeys */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-700" />
              First-Timer Pink Line Guided Steps
            </h3>
            <button
              type="button"
              onClick={async () => {
                const g = await api.getFirstTimerGuide(
                  user.preferred_origin_id || 'district_court',
                  user.preferred_dest_id || 'hinjawadi_ph2_c2',
                  '08:50',
                );
                setNavGuide(g);
              }}
              className="cursor-pointer text-xs text-blue-700 font-semibold hover:underline"
            >
              Load My Route Guide
            </button>
          </div>
          {navGuide ? (
            <div className="space-y-2.5">
              {navGuide.steps.map((st: any) => (
                <div key={st.step} className="flex gap-3 p-2.5 rounded bg-slate-50 border border-slate-200">
                  <span className="w-6 h-6 rounded-full bg-pink-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {st.step}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{st.title}</div>
                    <div className="text-xs text-slate-600">{st.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              Click "Load My Route Guide" or plan with Gemini to inspect NCMC tips, District Court transfer steps, and the 4 pending stations currently skipped by trains.
            </p>
          )}
        </section>

        {/* Upcoming Scheduled Journeys */}
        <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-3">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-blue-700" />
            My Scheduled Journeys
          </h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {journeys.map((j) => (
              <div key={j.journey_id} className="p-3 rounded border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">
                    {j.origin_name} → {j.dest_name}
                  </div>
                  <div className="text-slate-600 font-mono">
                    {j.journey_date} · Dep {j.recommended_departure} · {j.status}
                  </div>
                </div>
                {j.status === 'CONFIRMED' && (
                  <button
                    type="button"
                    onClick={() => handleCancel(j.journey_id)}
                    className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-700 border border-red-200 rounded hover:bg-red-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* MetroPulse Resolve Passenger Grievance Submission */}
      <section className="bg-white border border-blue-100 rounded-lg p-5 shadow-xs space-y-3">
        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <Navigation className="w-4 h-4 text-amber-600" />
          MetroPulse Resolve — Report Issue or Feeder Delay
        </h3>
        <form onSubmit={handleSubmitGrievance} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={grievanceStation}
            onChange={(e) => setGrievanceStation(e.target.value)}
            className="min-h-[44px] px-3 text-sm border border-slate-300 rounded bg-white"
          >
            {stations.filter((s) => s.is_operational).map((s) => (
              <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
            ))}
          </select>
          <input
            value={grievanceText}
            onChange={(e) => setGrievanceText(e.target.value)}
            placeholder="e.g. Feeder bus M-14 delayed 20 mins after 8:53 AM train..."
            className="md:col-span-2 min-h-[44px] px-3 text-sm border border-slate-300 rounded bg-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer min-h-[44px] px-4 py-2 text-sm font-semibold bg-amber-600 text-white rounded hover:bg-amber-700"
          >
            Submit to Resolve
          </button>
        </form>
        {grievances.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {grievances.slice(0, 3).map((g) => (
              <span key={g.grievance_id} className="text-xs px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700">
                [{g.priority}] {g.station_name}: <strong>{g.status}</strong>
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
