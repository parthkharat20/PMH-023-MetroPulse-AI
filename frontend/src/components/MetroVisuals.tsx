import React from 'react';
import { Station } from '../types/metro';

/** Official Pune Metro Logo Emblem (Prominent & Crisp) */
export const PuneMetroLogo: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <img
    src="/pune-metro-logo.png"
    alt="Maha Metro Pune Metro Logo"
    className={`${className} rounded-2xl bg-white object-contain p-1 border border-slate-200/90 shadow-sm shrink-0`}
  />
);

/** 3D Perspective Animated Pune Pink Line Metro Train Gliding on Curved Viaduct */
export const PuneTrain3DTrack: React.FC<{ subtitle?: string }> = ({ subtitle = 'Pink Line Express · Approaching Gate' }) => (
  <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-fuchsia-950/90 border border-slate-700/60 px-5 py-3 text-white shadow-sm">
    {/* Curved Pink Line Wave Accent */}
    <svg viewBox="0 0 600 70" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-25 pointer-events-none" aria-hidden="true">
      <path d="M0 45 Q 150 10, 300 40 T 600 28 L 600 70 L 0 70 Z" fill="#EC4899" />
    </svg>

    <div className="relative z-10 flex items-center justify-between text-[11px] font-mono mb-1.5">
      <span className="inline-flex items-center gap-1.5 text-pink-300 font-semibold">
        <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
        {subtitle}
      </span>
      <span className="text-slate-300">3-Coach Alstom Metropolis · 85 km/h</span>
    </div>

    {/* Gliding 3D Train SVG */}
    <div className="relative h-12 overflow-hidden">
      <div className="absolute inset-x-0 bottom-1.5 h-1 rounded-full bg-gradient-to-r from-sky-400/40 via-pink-500/80 to-sky-400/40" />
      <div className="animate-train-3d w-72">
        <svg viewBox="0 0 320 44" className="w-72 h-11 drop-shadow-lg" role="img" aria-label="Animated 3D Pune Metro Pink Line train">
          {/* Coach 1 */}
          <rect x="6" y="8" width="90" height="26" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="6" y="23" width="90" height="5" fill="#DB2777" />
          <rect x="14" y="13" width="16" height="8" rx="2" fill="#0F172A" />
          <rect x="36" y="13" width="18" height="8" rx="2" fill="#0F172A" />
          <rect x="60" y="13" width="18" height="8" rx="2" fill="#0F172A" />
          {/* Coach 2 */}
          <rect x="102" y="8" width="92" height="26" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="102" y="23" width="92" height="5" fill="#DB2777" />
          <rect x="112" y="13" width="18" height="8" rx="2" fill="#0F172A" />
          <rect x="136" y="13" width="18" height="8" rx="2" fill="#0F172A" />
          <rect x="160" y="13" width="18" height="8" rx="2" fill="#0F172A" />
          {/* Aerodynamic Lead Cab (Coach 3) */}
          <path d="M200 8 H282 C298 8 310 18 314 34 H200 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M200 23 H308 L311 28 H200 Z" fill="#DB2777" />
          <path d="M276 11 L304 20 L292 22 L276 22 Z" fill="#0F172A" />
          <rect x="210" y="13" width="20" height="8" rx="2" fill="#0F172A" />
          <rect x="236" y="13" width="20" height="8" rx="2" fill="#0F172A" />
          {/* Headlight Glow */}
          <circle cx="309" cy="29" r="3" fill="#FDE047" />
          {/* Wheels */}
          <circle cx="24" cy="36" r="3.5" fill="#334155" />
          <circle cx="78" cy="36" r="3.5" fill="#334155" />
          <circle cx="122" cy="36" r="3.5" fill="#334155" />
          <circle cx="176" cy="36" r="3.5" fill="#334155" />
          <circle cx="222" cy="36" r="3.5" fill="#334155" />
          <circle cx="282" cy="36" r="3.5" fill="#334155" />
        </svg>
      </div>
    </div>
  </div>
);

/** Interactive Visual 3-Coach Alstom Metropolis Train Occupancy Strip */
export const ThreeCoachVisualizer: React.FC<{ loadPct: number; label?: string }> = ({ loadPct, label }) => {
  const clamped = Math.max(8, Math.min(130, loadPct));
  const tone =
    clamped > 95
      ? { fill: '#DC2626', bg: '#FEE2E2', text: 'Crowded' }
      : clamped > 75
        ? { fill: '#D97706', bg: '#FEF3C7', text: 'Busy' }
        : { fill: '#059669', bg: '#D1FAE5', text: 'Seats Open' };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800">{label || '3-Coach Pink Line Train'}</span>
        <span className="font-mono font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: tone.bg, color: tone.fill }}>
          {Math.round(loadPct)}% · {tone.text}
        </span>
      </div>
      <svg viewBox="0 0 360 54" className="w-full h-12" role="img" aria-label={`3-coach train load ${Math.round(loadPct)} percent`}>
        {[0, 1, 2].map((coachIdx) => {
          const x = coachIdx * 116 + 6;
          const coachFillPct = Math.min(100, Math.max(12, clamped + (coachIdx === 0 ? 4 : coachIdx === 2 ? -6 : 0)));
          const barW = Math.round((coachFillPct / 100) * 96);
          return (
            <g key={coachIdx}>
              <rect x={x} y={6} width={108} height={34} rx={8} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
              <rect x={x + 6} y={14} width={barW} height={18} rx={4} fill={tone.fill} opacity="0.18" />
              <rect x={x + 6} y={14} width={Math.min(barW, 96)} height={3.5} rx={2} fill={tone.fill} />
              <text x={x + 54} y={31} textAnchor="middle" fontSize="10" fontWeight="600" fill="#1E293B" fontFamily="Fira Code, monospace">
                Coach {coachIdx + 1} · {Math.round(coachFillPct)}%
              </text>
              <circle cx={x + 22} cy={45} r={3.5} fill="#475569" />
              <circle cx={x + 86} cy={45} r={3.5} fill="#475569" />
            </g>
          );
        })}
        <line x1="114" y1="23" x2="122" y2="23" stroke="#94A3B8" strokeWidth="2.5" />
        <line x1="230" y1="23" x2="238" y2="23" stroke="#94A3B8" strokeWidth="2.5" />
      </svg>
    </div>
  );
};

/** Clean Interactive Pink Line Corridor Strip (Restrained thin Pink Line rail on crisp white) */
export const InteractiveRouteMap: React.FC<{
  stations: Station[];
  originId: string;
  destId: string;
  selectedId?: string;
  onSelectStation?: (station: Station) => void;
}> = ({ stations, originId, destId, selectedId, onSelectStation }) => {
  const ordered = [...stations].sort((a, b) => b.order_idx - a.order_idx);
  const originIdx = ordered.findIndex((s) => s.station_id === originId);
  const destIdx = ordered.findIndex((s) => s.station_id === destId);
  const lo = Math.min(originIdx, destIdx);
  const hi = Math.max(originIdx, destIdx);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-900">Line 3 Corridor (District Court → Hinjawadi / Maan)</span>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-700" /> Origin</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-600" /> Dest</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-pink-500" /> Pink Line (19)</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full border border-dashed border-slate-400" /> Jan 2027 (4)</span>
        </div>
      </div>

      <div className="min-w-[960px] py-3 px-2">
        <div className="relative flex items-center justify-between">
          <div className="absolute left-3 right-3 top-3.5 h-1.5 bg-slate-200 rounded-full" />
          {lo >= 0 && hi > lo && (
            <div
              className="absolute top-3.5 h-1.5 bg-gradient-to-r from-sky-600 via-pink-600 to-fuchsia-600 rounded-full transition-all"
              style={{
                left: `${(lo / (ordered.length - 1)) * 100}%`,
                width: `${((hi - lo) / (ordered.length - 1)) * 100}%`,
              }}
            />
          )}

          {ordered.map((st, idx) => {
            const isOrigin = st.station_id === originId;
            const isDest = st.station_id === destId;
            const isSelected = st.station_id === selectedId;
            const inRange = lo >= 0 && idx >= lo && idx <= hi;
            const shortLabel = st.station_name
              .replace('Shree Shiv Chhatrapati ', '')
              .replace('Savitribai Phule ', '')
              .replace('Hinjawadi Phase II - ', 'Hinj Ph2 ')
              .replace('Hinjawadi Phase I', 'Hinj Ph1')
              .replace('Balewadi High Street', 'Balewadi HS')
              .replace('Baner Pashan Link Road', 'Baner Link')
              .replace('Agriculture College', 'Agri College')
              .replace(', Pune', '')
              .split(',')[0];

            return (
              <button
                key={st.station_id}
                type="button"
                onClick={() => onSelectStation?.(st)}
                title={`${st.station_name} — ${st.landmark}`}
                className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none w-10"
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full transition-transform group-hover:scale-125 ${
                    isOrigin
                      ? 'bg-sky-600 ring-4 ring-sky-100'
                      : isDest
                        ? 'bg-emerald-600 ring-4 ring-emerald-100'
                        : isSelected
                          ? 'bg-amber-500 ring-4 ring-amber-100'
                          : !st.is_operational
                            ? 'bg-white border-2 border-dashed border-slate-400'
                            : inRange
                              ? 'bg-pink-600'
                              : 'bg-white border-2 border-slate-300'
                  }`}
                />
                <span
                  className={`mt-2 text-[9px] leading-tight text-center ${
                    isOrigin || isDest || isSelected ? 'font-bold text-slate-900' : 'text-slate-600'
                  }`}
                >
                  {shortLabel.length > 11 ? `${shortLabel.slice(0, 10)}…` : shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
