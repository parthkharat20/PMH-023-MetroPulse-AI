import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Building2,
  Bus,
  Cpu,
  MessageSquareWarning,
  ScanFace,
  TrainFront,
  User,
} from 'lucide-react';
import { api } from './api/client';
import { AuthorityCommandPortal } from './components/AuthorityCommandPortal';
import { BiometricKioskPanel } from './components/BiometricKioskPanel';
import { CorporateFeederPortal } from './components/CorporateFeederPortal';
import { PassengerPortal } from './components/PassengerPortal';
import { GrievanceItem, Journey, PortalRole, Station, UserProfile } from './types/metro';

const TABS: { id: PortalRole; label: string; icon: React.ReactNode }[] = [
  { id: 'PASSENGER', label: 'Passenger', icon: <User className="w-4 h-4" /> },
  { id: 'KIOSK', label: 'Station Kiosk', icon: <ScanFace className="w-4 h-4" /> },
  { id: 'CORPORATE_ADMIN', label: 'Corporate', icon: <Building2 className="w-4 h-4" /> },
  { id: 'FEEDER_OPERATOR', label: 'Feeders', icon: <Bus className="w-4 h-4" /> },
  { id: 'METRO_ADMIN', label: 'Metro Command', icon: <Cpu className="w-4 h-4" /> },
  { id: 'GRIEVANCE_ADMIN', label: 'Resolve Desk', icon: <MessageSquareWarning className="w-4 h-4" /> },
];

export default function App() {
  const [activePortal, setActivePortal] = useState<PortalRole>('PASSENGER');
  const [stations, setStations] = useState<Station[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [activeUserId, setActiveUserId] = useState('usr_priya');
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [grievances, setGrievances] = useState<GrievanceItem[]>([]);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosStation, setSosStation] = useState('hinjawadi_ph2_c2');
  const [sosNote, setSosNote] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [st, us, jrn, grv] = await Promise.all([
        api.getStations(),
        api.getUsers(),
        api.getJourneys(),
        api.getGrievances(),
      ]);
      setStations(st.stations || []);
      setUsers(us || []);
      setJourneys(jrn || []);
      setGrievances(grv || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const currentUser = users.find((u) => u.user_id === activeUserId) || users[0];
  const userJourneys = journeys.filter((j) => j.user_id === activeUserId);

  const triggerWomenSos = async (categoryNote: string) => {
    await api.createGrievance({
      user_id: activeUserId,
      station_id: sosStation,
      description: `P0 WOMEN SOS: ${categoryNote}. ${sosNote}`.trim(),
      is_women_sos: true,
    });
    setSosModalOpen(false);
    setSosNote('');
    await loadAll();
    setActivePortal('METRO_ADMIN');
  };

  if (loading || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-700 text-sm font-mono">
        Loading MahaCommute · MetroPulse AI Pink Line OS...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Persistent Top App Shell */}
      <header className="sticky top-0 z-30 bg-white border-b border-blue-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-pink-600 text-white">
              <TrainFront className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">MahaCommute · MetroPulse AI</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  PINK LINE DEMO · SYNTHETIC + SIMULATED VERIFICATION
                </span>
              </div>
              <p className="text-xs text-slate-500">Pune Metro Line 3 (District Court ↔ Maan/Hinjawadi · 19/23 Stations Active)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="persona-select" className="sr-only">Demo Commuter Persona</label>
            <select
              id="persona-select"
              value={activeUserId}
              onChange={(e) => setActiveUserId(e.target.value)}
              className="min-h-[40px] px-2.5 text-xs font-medium border border-slate-300 rounded bg-white"
            >
              <option value="usr_priya">Priya Deshmukh (Daily · Infosys Flex)</option>
              <option value="usr_amit">Amit Kulkarni (Daily · Wipro Fixed)</option>
              <option value="usr_sneha">Sneha Nair (Occasional / 1st-Time Rider)</option>
            </select>

            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className="cursor-pointer min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-red-600 text-white rounded hover:bg-red-700"
            >
              <AlertOctagon className="w-4 h-4" />
              Women SOS
            </button>
          </div>
        </div>

        {/* 6-Portal Navigation */}
        <nav aria-label="Primary portal navigation" className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 border-t border-slate-100">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActivePortal(t.id)}
              className={`cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                activePortal === t.id
                  ? 'border-pink-600 text-pink-700 bg-pink-50/40'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activePortal === 'PASSENGER' && (
          <PassengerPortal
            user={currentUser}
            stations={stations}
            journeys={userJourneys}
            grievances={grievances.filter((g) => g.user_id === activeUserId)}
            onRefresh={loadAll}
          />
        )}
        {activePortal === 'KIOSK' && (
          <BiometricKioskPanel
            user={currentUser}
            stations={stations}
            journeys={userJourneys}
            onRefresh={loadAll}
            showKioskMode
          />
        )}
        {(activePortal === 'CORPORATE_ADMIN' || activePortal === 'FEEDER_OPERATOR') && (
          <CorporateFeederPortal mode={activePortal === 'CORPORATE_ADMIN' ? 'CORPORATE' : 'FEEDER'} stations={stations} onRefresh={loadAll} />
        )}
        {(activePortal === 'METRO_ADMIN' || activePortal === 'GRIEVANCE_ADMIN') && (
          <AuthorityCommandPortal mode={activePortal} grievances={grievances} onRefresh={loadAll} />
        )}
      </main>

      {/* P0 Women SOS Modal */}
      {sosModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-5 space-y-4 border-2 border-red-600 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-red-700 flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" /> P0 Emergency · Women SOS
              </h2>
              <button type="button" onClick={() => setSosModalOpen(false)} className="cursor-pointer text-xs text-slate-500 hover:text-slate-900">
                Close
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Immediate alert routes directly to Metro Authority Ops &amp; RPF Safety Desk. In real emergencies, also dial 112 / Maha Metro Helpline.
            </p>
            <select
              value={sosStation}
              onChange={(e) => setSosStation(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded"
            >
              {stations.filter((s) => s.is_operational).map((s) => (
                <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
              ))}
            </select>
            <input
              value={sosNote}
              onChange={(e) => setSosNote(e.target.value)}
              placeholder="Optional coach / exit gate note..."
              className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded"
            />
            <div className="grid grid-cols-2 gap-2">
              {['Harassment / Threat', 'Unsafe Dark Exit', 'Medical Emergency', 'Late-Night Escort'].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => triggerWomenSos(reason)}
                  className="cursor-pointer min-h-[44px] px-3 py-2 text-xs font-bold bg-red-600 text-white rounded hover:bg-red-700"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
