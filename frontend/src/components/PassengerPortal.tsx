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

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const PassengerPortal: React.FC<Props> = ({ user, stations, journeys, onRefresh, onGoToGate }) => {
  const [prompt, setPrompt] = useState('Infosys Phase 2 by 10 AM from District Court');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Tue', 'Thu', 'Fri']);
  const [rosterFile, setRosterFile] = useState<File | null>(null);
  const [aiResponse, setAiResponse] = useState<{ ai_engine: string; extracted: any; optimization: OptimizationResult } | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const nextJourney = journeys.find((j) => j.status === 'CONFIRMED' || j.status === 'CHECKED_IN');
  const firstName = user.display_name.split(' ')[0];

  const toggleDay = (d: string) => {
    setSelectedDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handlePlan = async (customText?: string) => {
    setBusy(true);
    setToast(null);
    try {
      const fd = new FormData();
      fd.append('user_id', user.user_id);
      fd.append('prompt_text', customText ?? `${prompt} on ${selectedDays.join(', ')}`);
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
        recurrence_days: selectedDays,
        wfh_days: WEEK_DAYS.filter((d) => !selectedDays.includes(d)),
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

      {/* Clean Pune Metro Hero Banner (Aligned with TS22 Pink Line Train Livery) */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-300/80 bg-slate-900 text-white min-h-[164px] flex items-center shadow-sm">
        <img
          src="/pune-pink-line-train.jpg"
          alt="Real Pune Metro Line 3 Pink Line train at station platform"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
        <div className="relative z-10 p-5 w-full bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-950/35 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400" /> Pink Line · Live
            </span>
            <h2 className="text-xl sm:text-2xl font-bold mt-1.5">Good Morning, {firstName}</h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">Smarter commutes. Less crowding.</p>
          </div>
          {nextJourney && (
            <div className="bg-white text-slate-900 rounded-xl p-3.5 shadow-sm flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-800">
                <TrainFront className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <div className="font-mono text-emerald-700 font-semibold">Next Ride · {nextJourney.recommended_departure}</div>
                <div className="font-bold text-slate-900">
                  {nextJourney.origin_name} <ArrowRight className="inline w-3 h-3" /> {nextJourney.dest_name}
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToGate}
                className="cursor-pointer min-h-[38px] px-3 py-1.5 text-xs font-semibold bg-blue-800 text-white rounded-lg hover:bg-blue-900"
              >
                Gate Pass
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Corridor */}
      <InteractiveRouteMap
        stations={stations}
        originId={aiResponse?.optimization?.origin_station_id || nextJourney?.origin_station_id || 'district_court'}
        destId={aiResponse?.optimization?.dest_station_id || nextJourney?.dest_station_id || 'hinjawadi_ph2_c2'}
      />

      {/* Simple Planner Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-700" />
            Plan Your Journey
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Infosys Ph-2 · 10 AM', text: 'Infosys Phase 2 by 10 AM from District Court' },
              { label: 'Wipro Ph-2 · 9:30 AM', text: 'Wipro Phase 2 by 9:30 AM from Wakad Chowk' },
              { label: 'TCS Maan · 9 AM', text: 'TCS Maan by 9 AM from Aundh' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setPrompt(chip.text);
                  handlePlan(chip.text);
                }}
                className="cursor-pointer px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-800 text-slate-700 rounded-full"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Recurring Day Chips (from Mockup) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Recurring:</span>
          {WEEK_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => toggleDay(d)}
              className={`cursor-pointer w-9 h-9 rounded-full text-xs font-semibold transition-colors ${
                selectedDays.includes(d)
                  ? 'bg-blue-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {d.slice(0, 1)}
            </button>
          ))}
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <Leaf className="w-3.5 h-3.5" /> {user.green_credits} pts
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            aria-label="Where and when do you want to travel"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="flex-1 min-h-[44px] px-3.5 text-sm border border-slate-300 rounded-xl focus:outline-2 focus:outline-blue-700 bg-white"
            placeholder="e.g. Infosys Phase 2 by 10 AM from District Court..."
          />
          <label className="cursor-pointer min-h-[44px] px-3.5 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl flex items-center justify-center gap-1.5 hover:bg-slate-100">
            <FileImage className="w-4 h-4 text-blue-700" />
            {rosterFile ? rosterFile.name.slice(0, 12) : 'Roster'}
            <input type="file" accept="image/*" onChange={(e) => setRosterFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => handlePlan()}
            disabled={busy}
            className="cursor-pointer min-h-[44px] px-5 py-2 text-sm font-semibold bg-blue-800 text-white rounded-xl hover:bg-blue-900"
          >
            {busy ? 'Checking...' : 'Plan with Gemini'}
          </button>
        </div>

        {aiResponse && aiResponse.optimization.feasible && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <ThreeCoachVisualizer
              loadPct={aiResponse.optimization.recommended_load_pct}
              label={`Train at ${aiResponse.optimization.recommended_departure}`}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">Standard Train</div>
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

      {/* Booked Rides */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-blue-700" />
          Booked Rides ({journeys.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {journeys.map((j) => (
            <div key={j.journey_id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-slate-900">{j.origin_name} → {j.dest_name}</div>
                <div className="text-slate-500 font-mono">{j.recommended_departure} · {j.status}</div>
              </div>
              {j.status === 'CONFIRMED' && (
                <button
                  type="button"
                  onClick={async () => { await api.patchJourney(j.journey_id, 'CANCEL'); onRefresh(); }}
                  className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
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
