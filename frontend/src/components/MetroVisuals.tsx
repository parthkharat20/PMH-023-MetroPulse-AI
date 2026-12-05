import React from 'react';
import { Station } from '../types/metro';

/** Pune Maha Metro / Line 3 Crest Logo (Clean Navy & White with subtle Pink Line ribbon) */
export const PuneMetroLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#1E3A8A" />
    {/* Subtle Pink Line 3 ribbon */}
    <path d="M6 34.5H42" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
    <path d="M13 36L16 41M35 36L32 41" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
    {/* Sleek Metro Coach Front */}
    <rect x="12" y="10" width="24" height="21" rx="6" fill="#FFFFFF" />
    <rect x="15.5" y="14" width="17" height="8" rx="2.5" fill="#0F172A" />
    <path d="M15 26.5H33" stroke="#EC4899" strokeWidth="2" strokeLinecap="round" />
    <circle cx="17.5" cy="28.5" r="1.5" fill="#F59E0B" />
    <circle cx="30.5" cy="28.5" r="1.5" fill="#F59E0B" />
    <path d="M20 7H28" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
  </svg>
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

      <div className="min-w-[820px] py-2">
        <div className="relative flex items-center justify-between">
          <div className="absolute left-3 right-3 top-3.5 h-1 bg-slate-200 rounded-full" />
          {lo >= 0 && hi > lo && (
            <div
              className="absolute top-3.5 h-1 bg-pink-500 rounded-full transition-all"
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
              .replace(', Pune', '')
              .split(',')[0]
              .slice(0, 13);

            return (
              <button
                key={st.station_id}
                type="button"
                onClick={() => onSelectStation?.(st)}
                title={`${st.station_name} — ${st.landmark}`}
                className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full transition-transform group-hover:scale-125 ${
                    isOrigin
                      ? 'bg-blue-700 ring-4 ring-blue-100'
                      : isDest
                        ? 'bg-emerald-600 ring-4 ring-emerald-100'
                        : isSelected
                          ? 'bg-amber-500 ring-4 ring-amber-100'
                          : !st.is_operational
                            ? 'bg-white border-2 border-dashed border-slate-400'
                            : inRange
                              ? 'bg-pink-500'
                              : 'bg-white border-2 border-slate-300'
                  }`}
                />
                <span
                  className={`mt-1.5 text-[9px] leading-tight text-center max-w-[48px] truncate ${
                    isOrigin || isDest || isSelected ? 'font-bold text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
