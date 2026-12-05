import React from 'react';
import { Station } from '../types/metro';

/** Custom Pune Metro Line 3 / MahaCommute SVG Emblem */
export const PuneMetroLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect width="48" height="48" rx="12" fill="#BE185D" />
    <path d="M8 33H40" stroke="#FBCFE8" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M13 33L16 39M35 33L32 39" stroke="#F9A8D4" strokeWidth="2" strokeLinecap="round" />
    <rect x="11" y="13" width="26" height="17" rx="5" fill="#FFFFFF" />
    <rect x="14.5" y="16.5" width="8" height="6" rx="1.5" fill="#1E3A8A" />
    <rect x="25.5" y="16.5" width="8" height="6" rx="1.5" fill="#1E3A8A" />
    <circle cx="17" cy="26.5" r="1.5" fill="#F59E0B" />
    <circle cx="31" cy="26.5" r="1.5" fill="#F59E0B" />
    <path d="M19 10H29" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

/** Interactive Visual 3-Coach Alstom Metropolis Train Occupancy Strip */
export const ThreeCoachVisualizer: React.FC<{ loadPct: number; label?: string }> = ({ loadPct, label }) => {
  const clamped = Math.max(8, Math.min(130, loadPct));
  const tone =
    clamped > 95 ? { fill: '#DC2626', bg: '#FEE2E2', text: 'Crowded' } : clamped > 75 ? { fill: '#D97706', bg: '#FEF3C7', text: 'Busy' } : { fill: '#059669', bg: '#D1FAE5', text: 'Seats Open' };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800">{label || '3-Coach Pink Line Train'}</span>
        <span className="font-mono font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: tone.bg, color: tone.fill }}>
          {Math.round(loadPct)}% · {tone.text}
        </span>
      </div>
      <svg viewBox="0 0 360 54" className="w-full h-12" role="img" aria-label={`3-coach train load ${Math.round(loadPct)} percent`}>
        {[0, 1, 2].map((coachIdx) => {
          const x = coachIdx * 116 + 6;
          // Coach 1 slightly fuller at front, Coach 3 slightly lighter
          const coachFillPct = Math.min(100, Math.max(12, clamped + (coachIdx === 0 ? 4 : coachIdx === 2 ? -6 : 0)));
          const barW = Math.round((coachFillPct / 100) * 96);
          return (
            <g key={coachIdx}>
              <rect x={x} y={6} width={108} height={34} rx={8} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
              <rect x={x + 6} y={14} width={barW} height={18} rx={4} fill={tone.fill} opacity="0.22" />
              <rect x={x + 6} y={14} width={Math.min(barW, 96)} height={4} rx={2} fill={tone.fill} />
              <text x={x + 54} y={31} textAnchor="middle" fontSize="10" fontWeight="600" fill="#1E293B" fontFamily="Fira Code, monospace">
                Coach {coachIdx + 1} · {Math.round(coachFillPct)}%
              </text>
              <circle cx={x + 22} cy={45} r={4} fill="#475569" />
              <circle cx={x + 86} cy={45} r={4} fill="#475569" />
            </g>
          );
        })}
        <line x1="114" y1="23" x2="122" y2="23" stroke="#64748B" strokeWidth="3" />
        <line x1="230" y1="23" x2="238" y2="23" stroke="#64748B" strokeWidth="3" />
      </svg>
    </div>
  );
};

/** Interactive Clickable Pink Line Metro Route Strip */
export const InteractiveRouteMap: React.FC<{
  stations: Station[];
  originId: string;
  destId: string;
  selectedId?: string;
  onSelectStation?: (station: Station) => void;
}> = ({ stations, originId, destId, selectedId, onSelectStation }) => {
  // Show key landmark stations + endpoints cleanly so it fits horizontally without clutter
  const ordered = [...stations].sort((a, b) => b.order_idx - a.order_idx); // District Court (23) -> Maan (1)
  const originIdx = ordered.findIndex((s) => s.station_id === originId);
  const destIdx = ordered.findIndex((s) => s.station_id === destId);
  const lo = Math.min(originIdx, destIdx);
  const hi = Math.max(originIdx, destIdx);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 overflow-x-auto">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-900">Pink Line Interactive Corridor (District Court → Hinjawadi / Maan)</span>
        <div className="flex items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-pink-600" /> Active (19)</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-slate-400" /> Opening Jan 2027 (4)</span>
        </div>
      </div>

      <div className="min-w-[880px] py-3">
        <div className="relative flex items-center justify-between">
          {/* Base Pink Line Rail */}
          <div className="absolute left-3 right-3 top-4 h-1.5 bg-pink-100 rounded-full" />
          {/* Highlighted Active Stretch */}
          {lo >= 0 && hi > lo && (
            <div
              className="absolute top-4 h-1.5 bg-pink-600 rounded-full transition-all"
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
              .slice(0, 14);

            return (
              <button
                key={st.station_id}
                type="button"
                onClick={() => onSelectStation?.(st)}
                title={`${st.station_name} — ${st.landmark}`}
                className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-4 h-4 rounded-full transition-transform group-hover:scale-125 ${
                    isOrigin
                      ? 'bg-blue-700 ring-4 ring-blue-200'
                      : isDest
                        ? 'bg-emerald-600 ring-4 ring-emerald-200'
                        : isSelected
                          ? 'bg-amber-500 ring-4 ring-amber-200'
                          : !st.is_operational
                            ? 'bg-white border-2 border-dashed border-slate-400'
                            : inRange
                              ? 'bg-pink-600'
                              : 'bg-white border-2 border-pink-400'
                  }`}
                />
                <span
                  className={`mt-2 text-[9px] leading-tight text-center max-w-[52px] truncate ${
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
