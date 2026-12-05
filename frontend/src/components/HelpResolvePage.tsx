import React, { useState } from 'react';
import { Bus, Car, CheckCircle2, QrCode, ShieldAlert, Users } from 'lucide-react';
import { api } from '../api/client';
import { GrievanceItem, Station, UserProfile } from '../types/metro';

interface Props {
  user: UserProfile;
  stations: Station[];
  grievances: GrievanceItem[];
  onRefresh: () => void;
}

const ISSUE_TILES = [
  { id: 'crowd', label: 'Crowded Train', icon: <Users className="w-5 h-5" />, text: 'Coach overcrowded on Pink Line morning rush.' },
  { id: 'feeder', label: 'Feeder Bus Late', icon: <Bus className="w-5 h-5" />, text: 'PMPML / MetroZip feeder bus delayed outside station.' },
  { id: 'qr', label: 'QR / Gate Queue', icon: <QrCode className="w-5 h-5" />, text: 'Long queue at AFC ticket gate during transfer.' },
  { id: 'parking', label: 'No Parking', icon: <Car className="w-5 h-5" />, text: 'No safe 2-wheeler parking available near station.' },
  { id: 'safety', label: 'Safety / Light', icon: <ShieldAlert className="w-5 h-5" />, text: 'Dark exit walkway or safety concern near gate.' },
];

export const HelpResolvePage: React.FC<Props> = ({ user, stations, grievances, onRefresh }) => {
  const [selectedTile, setSelectedTile] = useState(ISSUE_TILES[1]);
  const [stationId, setStationId] = useState('hinjawadi_ph2_c2');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.createGrievance({
        user_id: user.user_id,
        station_id: stationId,
        description: note.trim() ? `${selectedTile.label}: ${note}` : selectedTile.text,
        is_women_sos: false,
      });
      setNote('');
      setToast(`Ticket #${res.grievance_id} created (${res.priority} · ${res.department})`);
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

      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Report an Issue in 2 Taps</h2>
          <p className="text-xs text-slate-500">Pick what happened—Gemini routes it straight to the right team.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {ISSUE_TILES.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => setSelectedTile(tile)}
              className={`cursor-pointer min-h-[76px] p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                selectedTile.id === tile.id
                  ? 'border-blue-700 bg-blue-50 text-blue-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tile.icon}
              <span>{tile.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            aria-label="Select station"
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            className="min-h-[44px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {stations.filter((s) => s.is_operational).map((s) => (
              <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
            ))}
          </select>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional details (e.g. waited 20 mins)..."
            className="md:col-span-2 min-h-[44px] px-3 text-sm border border-slate-300 rounded-lg bg-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer min-h-[44px] px-4 py-2 text-sm font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700"
          >
            {busy ? 'Sending...' : 'Send Report'}
          </button>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Your Recent Tickets</h3>
        {grievances.length === 0 ? (
          <p className="text-xs text-slate-500">No issues reported yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {grievances.map((g) => (
              <div key={g.grievance_id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{g.station_name} · {g.category}</span>
                  <span className="font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-semibold">{g.status}</span>
                </div>
                <div className="text-slate-600">{g.gemini_summary}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
