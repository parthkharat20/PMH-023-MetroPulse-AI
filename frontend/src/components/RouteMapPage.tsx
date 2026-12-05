import React, { useEffect, useState } from 'react';
import { Bus, Car, CheckCircle2, Clock, CreditCard, MapPin } from 'lucide-react';
import { api } from '../api/client';
import { Station, UserProfile } from '../types/metro';
import { InteractiveRouteMap } from './MetroVisuals';

interface Props {
  user: UserProfile;
  stations: Station[];
}

export const RouteMapPage: React.FC<Props> = ({ user, stations }) => {
  const [originId, setOriginId] = useState(user.preferred_origin_id || 'district_court');
  const [destId, setDestId] = useState(user.preferred_dest_id || 'hinjawadi_ph2_c2');
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [guide, setGuide] = useState<any | null>(null);

  useEffect(() => {
    api.getFirstTimerGuide(originId, destId, '08:50').then(setGuide).catch(() => {});
  }, [originId, destId]);

  return (
    <div className="space-y-5">
      {/* Compact Route Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Pink Line Route Explorer</h2>
          <p className="text-xs text-slate-500">Tap any station dot below to inspect parking, feeders &amp; status.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Origin station"
            value={originId}
            onChange={(e) => setOriginId(e.target.value)}
            className="min-h-[40px] px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            {stations.map((s) => (
              <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
            ))}
          </select>
          <span className="text-xs text-slate-400 font-bold">→</span>
          <select
            aria-label="Destination station"
            value={destId}
            onChange={(e) => setDestId(e.target.value)}
            className="min-h-[40px] px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            {stations.map((s) => (
              <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
            ))}
          </select>
        </div>
      </section>

      {/* Interactive Corridor Strip */}
      <InteractiveRouteMap
        stations={stations}
        originId={originId}
        destId={destId}
        selectedId={selectedStation?.station_id}
        onSelectStation={setSelectedStation}
      />

      {/* Selected Station Detail Card */}
      {selectedStation && (
        <section className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-pink-600" />
              <span className="text-sm font-bold text-slate-900">{selectedStation.station_name}</span>
              <span className={`text-[11px] font-mono px-2 py-0.5 rounded ${selectedStation.is_operational ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {selectedStation.is_operational ? 'Active' : 'Opening Jan 2027'}
              </span>
            </div>
            <div className="text-xs text-slate-600">{selectedStation.landmark}</div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-200">
              <Car className="w-3.5 h-3.5 text-slate-600" />
              {selectedStation.has_adequate_parking ? 'Parking Available' : 'Limited Parking'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-slate-200">
              <Bus className="w-3.5 h-3.5 text-blue-700" />
              {selectedStation.feeder_routes.length > 0 ? selectedStation.feeder_routes[0] : 'Walkable Exit'}
            </span>
          </div>
        </section>
      )}

      {/* Visual 4-Step First-Timer Cards */}
      {guide && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {guide.steps.map((st: any) => (
            <div key={st.step} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-full bg-pink-600 text-white text-xs font-bold flex items-center justify-center">
                  {st.step}
                </span>
                {st.step === 1 && <CreditCard className="w-4 h-4 text-blue-700" />}
                {st.step === 2 && <Clock className="w-4 h-4 text-pink-600" />}
                {st.step === 3 && <CheckCircle2 className="w-4 h-4 text-amber-600" />}
                {st.step === 4 && <Bus className="w-4 h-4 text-emerald-600" />}
              </div>
              <div className="text-sm font-semibold text-slate-900">{st.title}</div>
              <div className="text-xs text-slate-600 leading-relaxed">{st.detail}</div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
