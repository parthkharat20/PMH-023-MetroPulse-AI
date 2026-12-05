import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileImage,
  Leaf,
  Sparkles,
  TrainFront,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { Journey, OptimizationResult, Station, UserProfile } from '../types/metro';
import { InteractiveRouteMap, ThreeCoachVisualizer } from './MetroVisuals';

interface Props {
  user: UserProfile;
  stations: Station[];
  journeys: Journey[];
  onRefresh: () => void;
  onGoToGate: () => void;
}

export const PassengerPortal: React.FC<Props> = ({ user, stations, journeys, onRefresh, onGoToGate }) => {
  const [prompt, setPrompt] = useState(
    'Infosys Phase 2 by 10 AM from District Court Mon-Fri, Wed WFH',
  );
  const [rosterFile, setRosterFile] = useState<File | null>(null);
  const [aiResponse, setAiResponse] = useState<{ ai_engine: string; extracted: any; optimization: OptimizationResult } | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const nextJourney = journeys.find((j) => j.status === 'CONFIRMED' || j.status === 'CHECKED_IN');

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
        optimizer_note: opt.feeder_connection,
      });
      setToast('Ride booked & added to live metro forecast.');
      setAiResponse(null);
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Next Ride Card */}
      {nextJourney && (
        <section className="bg-white border border-pink-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-pink-600 text-white">
              <TrainFront className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase text-pink-700 font-semibold">
                Next Ride · {nextJourney.recommended_departure} · ₹{nextJourney.estimated_fare_inr}
              </div>
              <div className="text-base font-bold text-slate-900">
                {nextJourney.origin_name} <ArrowRight className="inline w-4 h-4 mx-1 text-slate-400" /> {nextJourney.dest_name}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
              <Leaf className="w-3.5 h-3.5" /> {user.green_credits} pts
            </span>
            <button
              type="button"
              onClick={onGoToGate}
              className="cursor-pointer min-h-[40px] px-4 py-2 text-xs font-semibold bg-blue-800 text-white rounded-lg hover:bg-blue-900"
            >
              Open Gate Pass →
            </button>
          </div>
        </section>
      )}

      {/* Visual Route Preview */}
      <InteractiveRouteMap
        stations={stations}
        originId={aiResponse?.optimization?.origin_station_id || nextJourney?.origin_station_id || 'district_court'}
        destId={aiResponse?.optimization?.dest_station_id || nextJourney?.dest_station_id || 'hinjawadi_ph2_c2'}
      />

      {/* Simple One-Box AI Planner */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-600" />
            Plan Your Pink Line Ride
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Infosys Ph-2 · 10 AM', text: 'Infosys Phase 2 by 10 AM from District Court Mon-Fri, Wed WFH' },
              { label: 'Wipro Ph-2 · 9:30 AM', text: 'Wipro Phase 2 by 9:30 AM from Wakad Chowk Mon-Thu' },
              { label: 'TCS Maan · 9 AM', text: 'TCS Maan by 9 AM from Aundh Mon-Fri' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setPrompt(chip.text);
                  handlePlan(chip.text);
                }}
                className="cursor-pointer px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-pink-50 hover:text-pink-800 text-slate-700 rounded-full"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            aria-label="Where and when do you want to travel"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="flex-1 min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-2 focus:outline-pink-600 bg-white"
            placeholder="e.g. Infosys Phase 2 by 10 AM from District Court..."
          />
          <label className="cursor-pointer min-h-[44px] px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg flex items-center justify-center gap-1.5 hover:bg-slate-100">
            <FileImage className="w-4 h-4 text-blue-700" />
            {rosterFile ? rosterFile.name.slice(0, 12) : 'Roster Photo'}
            <input type="file" accept="image/*" onChange={(e) => setRosterFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => handlePlan()}
            disabled={busy}
            className="cursor-pointer min-h-[44px] px-5 py-2 text-sm font-semibold bg-pink-600 text-white rounded-lg hover:bg-pink-700"
          >
            {busy ? 'Checking...' : 'Find Best Train'}
          </button>
        </div>

        {/* Visual Ticket Choice + 3-Coach Preview */}
        {aiResponse && aiResponse.optimization.feasible && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <ThreeCoachVisualizer
              loadPct={aiResponse.optimization.recommended_load_pct}
              label={`Recommended ${aiResponse.optimization.recommended_departure} Train Preview`}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">Usual Train</div>
                  <div className="text-lg font-bold text-slate-900">{aiResponse.optimization.baseline_departure}</div>
                  <div className="text-xs text-amber-700 font-semibold">{aiResponse.optimization.baseline_load_pct}% Full</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleConfirmJourney(false)}
                  className="cursor-pointer min-h-[40px] px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-100"
                >
                  Pick {aiResponse.optimization.baseline_departure}
                </button>
              </div>

              <div className="p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50/50 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-emerald-800 uppercase">Green Window · +25 pts</div>
                  <div className="text-lg font-bold text-slate-900">{aiResponse.optimization.recommended_departure}</div>
                  <div className="text-xs text-emerald-800 font-semibold">
                    {aiResponse.optimization.seat_probability_pct}% Seat Chance · ₹{aiResponse.optimization.estimated_fare_inr}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleConfirmJourney(true)}
                  className="cursor-pointer min-h-[40px] px-4 py-2 text-xs font-bold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
                >
                  Book Green Slot
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Compact Upcoming Rides */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-blue-700" />
          Booked Rides ({journeys.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {journeys.map((j) => (
            <div key={j.journey_id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-slate-900">{j.origin_name} → {j.dest_name}</div>
                <div className="text-slate-500 font-mono">{j.recommended_departure} · {j.status}</div>
              </div>
              {j.status === 'CONFIRMED' && (
                <button
                  type="button"
                  onClick={async () => { await api.patchJourney(j.journey_id, 'CANCEL'); onRefresh(); }}
                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 text-red-700 border border-red-200 rounded hover:bg-red-50"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
