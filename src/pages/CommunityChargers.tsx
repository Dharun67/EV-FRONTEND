import React, { useState, useEffect, useMemo } from 'react';
import { PlusCircle, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getApi } from '../utils/api';

import CommunityHero from '../components/community/CommunityHero';
import CommunitySearch from '../components/community/CommunitySearch';
import CommunityFilters from '../components/community/CommunityFilters';
import CommunityChargerCard from '../components/community/CommunityChargerCard';
import CommunityChargerMap from '../components/community/CommunityChargerMap';
import CommunityChargerDetailsModal from '../components/community/CommunityChargerDetailsModal';
import CommunityInsights from '../components/community/CommunityInsights';
import TopHosts from '../components/community/TopHosts';
import BecomeHostCard from '../components/community/BecomeHostCard';
import ListChargerModal from '../components/community/ListChargerModal';
import CommunityActivity from '../components/community/CommunityActivity';

const CommunityChargers: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Recommended');
  const [selectedChargerId, setSelectedChargerId] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);

  const [chargers, setChargers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const stationsRes = await getApi<any>('stations?limit=50').catch(() => []);
      const list = Array.isArray(stationsRes) ? stationsRes : stationsRes?.data || [];

      setChargers(
        list.map((s: any) => ({
          id: s.stationId || s.id || s._id,
          name: s.name || s.station_name || 'Community Charger',
          type: s.type || 'Community',
          location: s.address || s.city || 'Coimbatore',
          distanceKm: s.distanceKm || 2.5,
          powerKw: s.powerCapacityKw || s.powerKw || 22,
          connector: s.connectorType || s.connector_type || 'Type 2',
          pricePerKwh: s.pricePerKwh || 15,
          status: s.status === 'Operational' ? 'Available' : s.status || 'Available',
          rating: s.rating || 4.8,
          hostName: s.hostName || 'GridWise Host',
          sessionsCompleted: s.sessionsCompleted || 12,
          coordinates: s.location?.coordinates ? [s.location.coordinates[1], s.location.coordinates[0]] : [11.0168, 76.9558],
        }))
      );
    } catch (err) {
      console.error('Failed to fetch community data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const hosts = useMemo(() => {
    const map = new Map<string, any>();
    chargers.forEach((c) => {
      if (!map.has(c.hostName)) {
        map.set(c.hostName, { name: c.hostName, rating: c.rating, chargersCount: 1, role: 'HOST' });
      } else {
        map.get(c.hostName).chargersCount += 1;
      }
    });
    return Array.from(map.values()).slice(0, 5);
  }, [chargers]);

  const filteredChargers = useMemo(() => {
    let list = chargers.filter((charger) => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        (charger.name && charger.name.toLowerCase().includes(searchLower)) ||
        (charger.location && charger.location.toLowerCase().includes(searchLower)) ||
        (charger.hostName && charger.hostName.toLowerCase().includes(searchLower));

      let matchesFilter = true;
      if (selectedFilter === 'Available Now') matchesFilter = charger.status === 'Available';
      if (selectedFilter === 'Home Chargers') matchesFilter = charger.type === 'Home';
      if (selectedFilter === 'Apartment Chargers') matchesFilter = charger.type === 'Apartment';
      if (selectedFilter === 'Workplace') matchesFilter = charger.type === 'Workplace';
      if (selectedFilter === 'Business') matchesFilter = charger.type === 'Business' || charger.type === 'Hotel' || charger.type === 'Commercial';
      if (selectedFilter === 'Low Cost') matchesFilter = charger.pricePerKwh <= 15;
      if (selectedFilter === 'Fast Charging') matchesFilter = charger.powerKw >= 22;
      if (selectedFilter === 'Top Rated') matchesFilter = charger.rating >= 4.7;

      return matchesSearch && matchesFilter;
    });

    if (sortBy === 'Nearest') list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
    if (sortBy === 'Cheapest') list = [...list].sort((a, b) => a.pricePerKwh - b.pricePerKwh);
    if (sortBy === 'Fastest') list = [...list].sort((a, b) => b.powerKw - a.powerKw);
    if (sortBy === 'Highest Rated') list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [chargers, searchQuery, selectedFilter, sortBy]);

  const selectedCharger = chargers.find((c) => c.id === selectedChargerId);
  const hostForSelected = selectedCharger
    ? { name: selectedCharger.hostName || 'Community Host', rating: selectedCharger.rating || 4.8, role: 'HOST' }
    : null;

  const handleReserve = (id: string) => {
    navigate(`/booking?station=${encodeURIComponent(id)}`);
  };

  return (
    <div className="max-w-[1600px] mx-auto min-h-full flex flex-col relative pb-8">
      {showListModal && (
        <ListChargerModal
          onClose={() => {
            setShowListModal(false);
            fetchData();
          }}
        />
      )}

      {showDetailsModal && selectedCharger && hostForSelected && (
        <CommunityChargerDetailsModal
          charger={selectedCharger}
          host={hostForSelected}
          onClose={() => setShowDetailsModal(false)}
        />
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-1">Community Chargers</h1>
          <p className="text-slate-500 font-medium">Discover trusted EV chargers shared by people and businesses near you.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => document.getElementById('community-search-section')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Search className="w-4 h-4" /> Find a Charger
          </button>
          <button
            onClick={() => setShowListModal(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2.5 rounded-xl font-bold text-white transition-all shadow-md"
          >
            <PlusCircle className="w-4 h-4" /> List Your Charger
          </button>
        </div>
      </div>

      <CommunityHero />

      <div id="community-search-section" className="mb-8">
        <CommunitySearch onSearch={setSearchQuery} />
        <CommunityFilters selectedFilter={selectedFilter} onSelectFilter={setSelectedFilter} />

        <div className="flex justify-between items-center mt-2 mb-4">
          <p className="text-sm font-bold text-slate-500">{filteredChargers.length} chargers found</p>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-sm font-bold text-slate-900 bg-transparent border-none focus:ring-0 cursor-pointer outline-none"
            >
              <option>Recommended</option>
              <option>Nearest</option>
              <option>Cheapest</option>
              <option>Fastest</option>
              <option>Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:gap-6">
            {isLoading ? (
              <div className="col-span-full py-12 text-center text-slate-500">Loading Community Chargers...</div>
            ) : (
              filteredChargers.map((charger) => (
                <CommunityChargerCard
                  key={charger.id}
                  charger={charger}
                  isSelected={selectedChargerId === charger.id}
                  onClick={() => setSelectedChargerId(charger.id)}
                  onViewDetails={() => {
                    setSelectedChargerId(charger.id);
                    setShowDetailsModal(true);
                  }}
                  onReserve={(e: any) => {
                    e.stopPropagation();
                    handleReserve(charger.id);
                  }}
                />
              ))
            )}

            {!isLoading && filteredChargers.length === 0 && (
              <div className="col-span-full py-12 text-center bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-slate-500 font-medium">No chargers found matching your criteria.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedFilter('All');
                  }}
                  className="mt-4 text-blue-600 font-bold hover:underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 xl:col-span-4 hidden lg:block">
          <CommunityChargerMap
            chargers={filteredChargers}
            selectedId={selectedChargerId}
            onSelectMarker={setSelectedChargerId}
          />
        </div>
      </div>

      <div className="lg:hidden mb-12">
        <CommunityChargerMap
          chargers={filteredChargers}
          selectedId={selectedChargerId}
          onSelectMarker={setSelectedChargerId}
        />
      </div>

      <CommunityInsights />
      <TopHosts hosts={hosts} />
      <BecomeHostCard onListCharger={() => setShowListModal(true)} />
      <CommunityActivity activities={chargers.slice(0, 5)} />
    </div>
  );
};

export default CommunityChargers;
