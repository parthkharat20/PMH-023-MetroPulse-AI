import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Building2,
  Bus,
  Cpu,
  Map,
  MessageSquareWarning,
  ScanFace,
  Sparkles,
} from 'lucide-react';
import { api } from './api/client';
import { AuthorityCommandPortal } from './components/AuthorityCommandPortal';
import { BiometricKioskPanel } from './components/BiometricKioskPanel';
import { CorporateFeederPortal } from './components/CorporateFeederPortal';
import { HelpResolvePage } from './components/HelpResolvePage';
import { PuneMetroLogo } from './components/MetroVisuals';
import { PassengerPortal } from './components/PassengerPortal';
import { RouteMapPage } from './components/RouteMapPage';
import { GrievanceItem, Journey, Station, UserProfile } from './types/metro';

type PageId = 'PLAN' | 'GATE' | 'MAP' | 'FEEDERS' | 'COMMAND' | 'HELP';

const PAGES: { id: PageId; label: string; icon: React.ReactNode }[] = [
  { id: 'PLAN', label: 'Plan Ride', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'GATE', label: 'Express Gate', icon: <ScanFace className="w-4 h-4" /> },
  { id: 'MAP', label: 'Route Map', icon: <Map className="w-4 h-4" /> },
  { id: 'FEEDERS', label: 'Bus & Work', icon: <Bus className="w-4 h-4" /> },
  { id: 'COMMAND', label: 'Metro Ops', icon: <Cpu className="w-4 h-4" /> },
  { id: 'HELP', label: 'Help & SOS', icon: <MessageSquareWarning className="w-4 h-4" /> },
];

export default function App() {
  const [page, setPage] = useState<PageId>('PLAN');
  const [opsTab, setOpsTab] = useState<'CORPORATE' | 'FEEDER'>('FEEDER');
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
    setPage('COMMAND');
  };

  if (loading || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-700 text-sm font-mono">
        Loading MahaCommute · Pune Pink Line...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Clean Branded Pune Metro Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PuneMetroLogo className="w-10 h-10 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">MahaCommute</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-pink-50 text-pink-700 border border-pink-200 font-semibold">
                  PUNE PINK LINE · PROTOTYPE
                </span>
              </div>
              <p className="text-xs text-slate-500">District Court ↔ Hinjawadi / Maan</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="persona-select" className="sr-only">Commuter Profile</label>
            <select
              id="persona-select"
              value={activeUserId}
              onChange={(e) => setActiveUserId(e.target.value)}
              className="min-h-[40px] px-2.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value="usr_priya">Priya (Daily · Infosys)</option>
              <option value="usr_amit">Amit (Daily · Wipro)</option>
              <option value="usr_sneha">Sneha (1st-Time / Occasional)</option>
            </select>

            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className="cursor-pointer min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              <AlertOctagon className="w-4 h-4" />
              SOS
            </button>
          </div>
        </div>

        {/* Multi-Page Navigation */}
        <nav aria-label="Main navigation" className="max-w-7xl mx-auto px-4 flex overflow-x-auto gap-1 border-t border-slate-100">
          {PAGES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPage(p.id)}
              className={`cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                page === p.id
                  ? 'border-pink-600 text-pink-700 bg-pink-50/40'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {p.icon}
              {p.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Focused Single-Page View */}
      <main className="max-w-7xl mx-auto px-4 py-5">
        {page === 'PLAN' && (
          <PassengerPortal
            user={currentUser}
            stations={stations}
            journeys={userJourneys}
            onRefresh={loadAll}
            onGoToGate={() => setPage('GATE')}
          />
        )}
        {page === 'GATE' && (
          <BiometricKioskPanel
            user={currentUser}
            stations={stations}
            journeys={userJourneys}
            onRefresh={loadAll}
            showKioskMode
          />
        )}
        {page === 'MAP' && <RouteMapPage user={currentUser} stations={stations} />}
        {page === 'FEEDERS' && (
          <div className="space-y-4">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setOpsTab('FEEDER')}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md ${
                  opsTab === 'FEEDER' ? 'bg-pink-600 text-white' : 'text-slate-600'
                }`}
              >
                <Bus className="w-3.5 h-3.5" /> PMPML &amp; MetroZip
              </button>
              <button
                type="button"
                onClick={() => setOpsTab('CORPORATE')}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md ${
                  opsTab === 'CORPORATE' ? 'bg-pink-600 text-white' : 'text-slate-600'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" /> Workplaces
              </button>
            </div>
            <CorporateFeederPortal mode={opsTab} stations={stations} onRefresh={loadAll} />
          </div>
        )}
        {page === 'COMMAND' && (
          <AuthorityCommandPortal mode="METRO_ADMIN" grievances={grievances} onRefresh={loadAll} />
        )}
        {page === 'HELP' && (
          <HelpResolvePage
            user={currentUser}
            stations={stations}
            grievances={grievances.filter((g) => g.user_id === activeUserId)}
            onRefresh={loadAll}
          />
        )}
      </main>

      {/* P0 Women SOS Modal */}
      {sosModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 border-2 border-red-600 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-red-700 flex items-center gap-2">
                <AlertOctagon className="w-5 h-5" /> Emergency Women SOS
              </h2>
              <button type="button" onClick={() => setSosModalOpen(false)} className="cursor-pointer text-xs text-slate-500">
                Close
              </button>
            </div>
            <select
              value={sosStation}
              onChange={(e) => setSosStation(e.target.value)}
              className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-lg"
            >
              {stations.filter((s) => s.is_operational).map((s) => (
                <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
              ))}
            </select>
            <input
              value={sosNote}
              onChange={(e) => setSosNote(e.target.value)}
              placeholder="Optional coach / exit note..."
              className="w-full min-h-[44px] px-3 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              {['Harassment / Threat', 'Dark Exit Walkway', 'Medical Help', 'Late-Night Escort'].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => triggerWomenSos(reason)}
                  className="cursor-pointer min-h-[44px] px-3 py-2 text-xs font-bold bg-red-600 text-white rounded-lg hover:bg-red-700"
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
