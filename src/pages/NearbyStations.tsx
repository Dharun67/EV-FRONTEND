import React, { useState, useEffect, useMemo } from 'react';
import { Zap, Search, Sparkles } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { stationApi } from '../services/stationApi';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const createStationIcon = (status: string, isSelected: boolean) => {
  let color = 'bg-gridwise-primary';
  if (status === 'Busy') color = 'bg-gridwise-warning';
  if (status === 'Full' || status === 'Offline') color = 'bg-gridwise-danger';

  const scale = isSelected ? 'scale-125 z-50' : 'hover:scale-110 z-40';

  return new L.DivIcon({
    className: 'bg-transparent border-0',
    html: `<div class="w-10 h-10 rounded-full ${color} flex items-center justify-center border-2 border-[#0a1114] transition-transform duration-300 ${scale} shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-[#0a1114]"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg></div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

const userIcon = new L.DivIcon({
  className: 'bg-transparent border-0',
  html: `<div class="relative flex items-center justify-center"><div class="absolute w-12 h-12 bg-blue-600/30 rounded-full animate-ping"></div><div class="w-5 h-5 bg-blue-600 rounded-full border-2 border-white shadow-[0_0_15px_rgba(59,130,246,0.8)] relative z-10"></div></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const DEFAULT_LAT = 11.0168;
const DEFAULT_LNG = 76.9558;

const NearbyStations: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [stationsData, setStationsData] = useState<any[]>([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchText, setSearchText] = useState(searchParams.get('q') || '');
  const [selectedStation, setSelectedStation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filters = ['All', 'Fast', 'Available', 'Cheapest', 'Nearest', 'Community'];

  const fetchStations = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await stationApi.getNearby(DEFAULT_LAT, DEFAULT_LNG, 30);
      const rawStations = response.data || [];
      const stations = rawStations.map((s: any, idx: number) => ({
        ...s,
        id: s.id || s.stationId || s._id || `station-${idx}`,
      }));
      setStationsData(stations);
      if (stations.length > 0) {
        setSelectedStation(stations[0].id);
      }
    } catch (e) {
      console.error(e);
      setError('Unable to load charging stations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations();
  }, []);

  const filteredStations = useMemo(() => {
    let list = [...stationsData];
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      list = list.filter(
        (s) =>
          (s.name && s.name.toLowerCase().includes(q)) ||
          (s.address && s.address.toLowerCase().includes(q)) ||
          (s.city && s.city.toLowerCase().includes(q))
      );
    }
    if (activeFilter === 'Fast') list = list.filter((s) => (s.maxPowerKw || 0) >= 50);
    if (activeFilter === 'Available') list = list.filter((s) => (s.charger_count || 0) > 0 && s.status === 'Operational');
    if (activeFilter === 'Community') list = list.filter((s) => s.type && s.type !== 'Commercial');
    if (activeFilter === 'Cheapest') list.sort((a, b) => (a.pricePerKwh || 18) - (b.pricePerKwh || 18));
    if (activeFilter === 'Nearest') list.sort((a, b) => (a.distance_km || 0) - (b.distance_km || 0));
    return list;
  }, [stationsData, searchText, activeFilter]);

  return (
    <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden bg-gridwise-bg">
      {/* Top Search & Filter Overlay */}
      <div className="absolute top-4 left-4 right-4 z-30 flex flex-col sm:flex-row gap-3 items-start sm:items-center pointer-events-none">
        <div className="relative w-full sm:w-80 pointer-events-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search Coimbatore stations..."
            className="w-full pl-10 pr-4 py-2.5 bg-white/95 backdrop-blur border border-slate-200 rounded-xl text-sm font-medium text-slate-900 shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto max-w-full pb-1 pointer-events-auto scrollbar-hide">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all shadow-md ${
                activeFilter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/95 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Real Interactive Map */}
      <div className="absolute inset-0 z-0">
        <MapContainer
          center={[DEFAULT_LAT, DEFAULT_LNG]}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <Marker position={[DEFAULT_LAT, DEFAULT_LNG]} icon={userIcon}>
            <Popup className="gridwise-popup">
              <div className="text-slate-900 font-bold">Your Location</div>
            </Popup>
          </Marker>

          {filteredStations.map((station, idx) => (
            <Marker
              key={`marker-${station.id || idx}`}
              position={[station.lat, station.lng]}
              icon={createStationIcon(station.status, station.id === selectedStation)}
              eventHandlers={{
                click: () => setSelectedStation(station.id),
              }}
            >
              <Popup>
                <div className="text-slate-900 font-bold text-xs">
                  {station.name}
                  <div className="text-slate-500 font-normal">
                    {station.maxPowerKw} kW • ₹{station.pricePerKwh || 18}/kWh
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="absolute inset-0 z-40 bg-gridwise-bg/80 flex flex-col items-center justify-center backdrop-blur-sm">
          <Zap className="w-8 h-8 text-gridwise-primary animate-pulse mb-4" />
          <p className="text-gridwise-text font-bold tracking-wider">Finding nearby chargers...</p>
        </div>
      )}

      {error && !loading && (
        <div className="absolute inset-0 z-40 bg-gridwise-bg/80 flex flex-col items-center justify-center backdrop-blur-sm">
          <p className="text-gridwise-danger font-bold mb-4">{error}</p>
          <button onClick={fetchStations} className="px-6 py-2 bg-blue-600 text-white rounded-full font-bold">
            Retry
          </button>
        </div>
      )}

      {/* Bottom Station Cards */}
      <div className="absolute bottom-6 left-0 right-0 z-30">
        {!loading && filteredStations.length === 0 ? (
          <div className="mx-auto max-w-md bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-5 text-center shadow-lg">
            <p className="font-bold text-slate-900 mb-1">No matching stations found</p>
            <button
              onClick={() => {
                setActiveFilter('All');
                setSearchText('');
              }}
              className="text-sm font-bold text-blue-600 hover:underline"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto px-4 pb-4 scrollbar-hide snap-x">
            {filteredStations.map((station, index) => {
              const isMain = index === 0;
              const isSelected = station.id === selectedStation;

              return (
                <div
                  key={`card-${station.id || index}`}
                  onClick={() => setSelectedStation(station.id)}
                  className={`snap-center shrink-0 w-[85vw] md:w-[400px] bg-gridwise-card border rounded-3xl p-5 cursor-pointer transition-all relative ${
                    isMain ? 'border-gridwise-primary/40' : 'border-gridwise-border opacity-90 hover:opacity-100'
                  } ${isSelected ? 'ring-2 ring-blue-500 opacity-100' : ''}`}
                >
                  {isMain && (
                    <div className="absolute top-0 right-0 p-3 bg-gridwise-primary/10 rounded-bl-2xl flex items-center gap-1 border-l border-b border-gridwise-primary/20">
                      <Sparkles className="w-3.5 h-3.5 text-gridwise-action" />
                      <span className="text-[10px] font-bold text-gridwise-action tracking-wide">AI TOP PICK</span>
                    </div>
                  )}

                  <div className="flex items-start gap-3 mb-4">
                    <div
                      className={`w-12 h-12 rounded-full ${
                        isMain ? 'bg-gridwise-primary/10 border-gridwise-primary/30' : 'bg-gridwise-bg border-gridwise-border'
                      } flex items-center justify-center border flex-shrink-0`}
                    >
                      <Zap className={`w-6 h-6 ${isMain ? 'text-gridwise-primary' : 'text-gridwise-text'}`} />
                    </div>
                    <div className="truncate pr-16">
                      <h3 className="font-bold text-xl text-gridwise-text truncate">{station.name}</h3>
                      <div className="flex items-center gap-2 text-xs text-gridwise-text-muted mt-1 font-medium">
                        <span>{station.distance_km ?? 0} km</span>
                        <span className="w-1 h-1 bg-gridwise-border rounded-full"></span>
                        <span>{Math.max(2, Math.ceil((station.distance_km || 1) * 2))} min drive</span>
                        <span className="w-1 h-1 bg-gridwise-border rounded-full"></span>
                        <span className="truncate">{station.operator || 'GridWise Network'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <div className="bg-gridwise-bg border border-gridwise-border rounded-xl p-3">
                      <p className="text-[10px] text-gridwise-text-muted uppercase font-bold tracking-wider mb-1">Availability</p>
                      <p className="font-black text-gridwise-text text-lg">
                        {station.charger_count ?? 0}
                        <span className="text-sm font-medium text-gridwise-text-muted"> Available</span>
                      </p>
                    </div>
                    <div className="bg-gridwise-bg border border-gridwise-border rounded-xl p-3">
                      <p className="text-[10px] text-gridwise-text-muted uppercase font-bold tracking-wider mb-1">Power</p>
                      <p className="font-black text-gridwise-text text-lg flex items-center">{station.maxPowerKw || 0} kW</p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/route-planner?destination=${encodeURIComponent(station.address || station.name)}`);
                      }}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-colors"
                    >
                      Navigate
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/booking?station=${encodeURIComponent(station.id)}`);
                      }}
                      className="flex-1 bg-gridwise-bg border border-gridwise-border hover:bg-gridwise-border/50 text-gridwise-text font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      Book Slot
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NearbyStations;
