import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Bus,
  Cpu,
  Leaf,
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

const PAGES: { id: PageId; label: string; mobileLabel: string; icon: React.ReactNode }[] = [
  { id: 'PLAN', label: 'Plan Ride', mobileLabel: 'Home', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'GATE', label: 'Express Gate', mobileLabel: 'Gate', icon: <ScanFace className="w-4 h-4" /> },
  { id: 'MAP', label: 'Live Map', mobileLabel: 'Map', icon: <Map className="w-4 h-4" /> },
  { id: 'FEEDERS', label: 'Bus & Work', mobileLabel: 'Bus', icon: <Bus className="w-4 h-4" /> },
  { id: 'COMMAND', label: 'Metro Ops', mobileLabel: 'Ops', icon: <Cpu className="w-4 h-4" /> },
  { id: 'HELP', label: 'Help & SOS', mobileLabel: 'Help', icon: <MessageSquareWarning className="w-4 h-4" /> },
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
        Loading MahaCommute · Pune Metro...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen text-slate-900 flex flex-col md:flex-row pb-16 md:pb-0">
      {/* Real Pune Pink Line Train Platform Background */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-20 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: "url('/pune-pink-line-train.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-white/45 backdrop-blur-[1px] pointer-events-none"
      />
      {/* Desktop Web App Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white/90 backdrop-blur-md border-r border-slate-200/80 shadow-sm z-30">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <PuneMetroLogo className="w-16 h-16" />
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 leading-tight tracking-tight">MahaCommute</h1>
            <p className="text-[11px] font-bold text-pink-700 tracking-wide uppercase mt-0.5">Pune Metro</p>
            <p className="text-[10px] text-slate-500">Pink Line · Line 3</p>
          </div>
        </div>

        <nav aria-label="Sidebar navigation" className="flex-1 p-3 space-y-1">
          {PAGES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPage(p.id)}
              className={`w-full cursor-pointer min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors ${
                page === p.id
                  ? 'bg-pink-50 text-pink-800 font-semibold border border-pink-200 shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <span className={page === p.id ? 'text-pink-600' : 'text-slate-400'}>{p.icon}</span>
              {p.label}
            </button>
          ))}
        </nav>

        <div className="p-3 m-3 rounded-xl bg-white/95 border border-emerald-200 text-xs space-y-2 shadow-xs">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-900">
            <Leaf className="w-4 h-4 text-emerald-600" /> Green City
          </div>
          <p className="text-emerald-800 text-[11px]">Greener Tomorrow</p>
          <img
            src="/pune-pink-line-train.jpg"
            alt="Pune Pink Line Train"
            className="w-full h-14 object-cover rounded-lg border border-slate-200"
          />
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 md:hidden">
              <PuneMetroLogo className="w-11 h-11" />
              <div>
                <div className="text-sm font-bold text-slate-900">MahaCommute</div>
                <div className="text-[10px] font-bold text-pink-700">PUNE METRO · PINK LINE</div>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-700">
              <PuneMetroLogo className="w-9 h-9" />
              <span className="inline-block w-2 h-2 rounded-full bg-pink-600" />
              <span className="font-semibold text-slate-900">Pune Metro Pink Line · Live</span>
              <span className="text-slate-400">·</span>
              <span>District Court ↔ Maan (19/23 Active)</span>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="persona-select" className="sr-only">Commuter Profile</label>
              <select
                id="persona-select"
                value={activeUserId}
                onChange={(e) => setActiveUserId(e.target.value)}
                className="min-h-[40px] px-2.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
              >
                <option value="usr_priya">Priya (Daily · Infosys)</option>
                <option value="usr_amit">Amit (Daily · Wipro)</option>
                <option value="usr_sneha">Sneha (1st-Time / Occasional)</option>
              </select>

              <button
                type="button"
                onClick={() => setSosModalOpen(true)}
                className="cursor-pointer min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-red-600 text-white rounded-full hover:bg-red-700 shadow-xs"
              >
                <AlertOctagon className="w-4 h-4" />
                SOS
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl w-full mx-auto px-4 py-5 flex-1">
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
                  className={`cursor-pointer px-3 py-1.5 text-xs font-semibold rounded-md ${
                    opsTab === 'FEEDER' ? 'bg-blue-800 text-white' : 'text-slate-600'
                  }`}
                >
                  PMPML &amp; MetroZip
                </button>
                <button
                  type="button"
                  onClick={() => setOpsTab('CORPORATE')}
                  className={`cursor-pointer px-3 py-1.5 text-xs font-semibold rounded-md ${
                    opsTab === 'CORPORATE' ? 'bg-blue-800 text-white' : 'text-slate-600'
                  }`}
                >
                  Workplaces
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
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-6 px-1 py-1"
      >
        {PAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPage(p.id)}
            className={`cursor-pointer min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium rounded-lg ${
              page === p.id ? 'text-blue-800 bg-blue-50 font-semibold' : 'text-slate-500'
            }`}
          >
            {p.icon}
            <span>{p.mobileLabel}</span>
          </button>
        ))}
      </nav>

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
