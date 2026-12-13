import React, { useState, useEffect } from 'react';
import PageHeader from '../components/shared/PageHeader';
import RecommendationKpis from '../components/recommendations/RecommendationKpis';
import TopLocationCard from '../components/recommendations/TopLocationCard';
import CandidateLocationsTable from '../components/recommendations/CandidateLocationsTable';
import SimulatedLocationMap from '../components/recommendations/SimulatedLocationMap';
import LocationDetailsModal from '../components/recommendations/LocationDetailsModal';
import Toast from '../components/shared/Toast';
import { getApi } from '../utils/api';
import { StationCandidate } from '../types/stationRecommendation';
import { RefreshCw, FileText } from 'lucide-react';

const StationRecommendation: React.FC = () => {
  const [selectedCandidate, setSelectedCandidate] = useState<StationCandidate | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRecs = async () => {
    setIsLoading(true);
    try {
      const [recsRes, stationsRes] = await Promise.all([
        getApi<any>('recommendations/top').catch(() => []),
        getApi<any>('stations?limit=25').catch(() => []),
      ]);
      const recs = Array.isArray(recsRes) ? recsRes : recsRes?.data || [];
      const rawStations = Array.isArray(stationsRes) ? stationsRes : stationsRes?.data || [];
      const source = recs.length > 0 ? recs : rawStations;

      const mapped = source.map((r: any, i: number) => {
        const locName = r.zone || r.city || r.address || r.name || `Zone ${i + 1}`;
        const lat = r.location?.coordinates ? r.location.coordinates[1] : 11.0168 + i * 0.01;
        const lng = r.location?.coordinates ? r.location.coordinates[0] : 76.9558 + i * 0.01;
        return {
          id: r.recommendationId || r.stationId || r._id || `c-${i}`,
          name: r.name || `Expansion Hub — ${locName}`,
          coordinates: [lat, lng],
          opportunityScore: r.opportunityScore ?? (r.rating ? Math.round(r.rating * 20) : 82),
          demandScore: r.demandScore ?? 80,
          demandFactor: r.demandScore ?? 80,
          infrastructureGap: r.infrastructureGap ?? 70,
          evGrowth: r.evGrowth ?? 15,
          accessibility: r.accessibility ?? 88,
          roiEstimate: '1.5 yrs',
          suggestedChargers: r.recommendedChargers ?? 4,
          recommendedMix: { ac: 2, dc: 2, ultra: 0 },
          priority: (r.opportunityScore ?? 80) >= 80 ? 'High' : 'Medium',
          status: 'Ready for Review',
        };
      });
      setCandidates(mapped);
    } catch (err) {
      console.error(err);
      setCandidates([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecs();
  }, []);

  const topLocation =
    candidates.length > 0 ? [...candidates].sort((a, b) => b.opportunityScore - a.opportunityScore)[0] : null;

  const handleAddQueue = (candidate: StationCandidate) => {
    setToast({ message: `${candidate.name} added to planning queue.`, type: 'success' });
  };

  const handleGenerateReport = () => {
    const csv = [
      ['ID', 'Name', 'Opportunity Score', 'Demand Score', 'Priority'].join(','),
      ...candidates.map((c) => [c.id, `"${c.name}"`, c.opportunityScore, c.demandScore, c.priority].join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gridwise-station-recommendations.csv';
    a.click();
    URL.revokeObjectURL(url);
    setToast({ message: 'Recommendation report downloaded.', type: 'success' });
  };

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center font-semibold text-slate-500">Loading Recommendations...</div>;
  }

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="New Station Recommendation"
        subtitle="Identify high-potential locations for future EV charging infrastructure."
        actions={
          <>
            <button
              onClick={fetchRecs}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-bold text-sm transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Analysis
            </button>
            <button
              onClick={handleGenerateReport}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold text-sm transition-colors shadow-md shadow-blue-500/20"
            >
              <FileText className="w-4 h-4" />
              Generate Report
            </button>
          </>
        }
      />

      <RecommendationKpis candidates={candidates} />

      {topLocation && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-1">
            <TopLocationCard location={topLocation} />
          </div>
          <div className="lg:col-span-2">
            <SimulatedLocationMap candidates={candidates} onLocationClick={setSelectedCandidate} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 mb-6">
        <CandidateLocationsTable candidates={candidates} onViewDetails={setSelectedCandidate} />
      </div>

      <LocationDetailsModal
        isOpen={!!selectedCandidate}
        onClose={() => setSelectedCandidate(null)}
        candidate={selectedCandidate}
        onAddQueue={handleAddQueue}
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default StationRecommendation;
