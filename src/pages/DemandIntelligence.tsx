import React, { useState, useEffect } from 'react';
import { getApi } from '../utils/api';
import DemandHeader from '../components/demand/DemandHeader';
import DemandKpiCards from '../components/demand/DemandKpiCards';
import DemandHeatmap from '../components/demand/DemandHeatmap';
import HourlyDemandChart from '../components/demand/HourlyDemandChart';
import PeakDemand from '../components/demand/PeakDemand';
import AIDemandInsight from '../components/demand/AIDemandInsight';
import DemandForecast from '../components/demand/DemandForecast';
import ForecastSummary from '../components/demand/ForecastSummary';
import ZoneRanking from '../components/demand/ZoneRanking';
import LowDemandZones from '../components/demand/LowDemandZones';
import CapacityGap from '../components/demand/CapacityGap';
import ZoneCapacityTable from '../components/demand/ZoneCapacityTable';
import DemandAlerts from '../components/demand/DemandAlerts';
import DynamicPricingSimulation from '../components/demand/DynamicPricingSimulation';
import QueueAnalysis from '../components/demand/QueueAnalysis';
import StationCongestion from '../components/demand/StationCongestion';
import DemandCapacityChart from '../components/demand/DemandCapacityChart';
import GrowthTrend from '../components/demand/GrowthTrend';
import ExpansionZones from '../components/demand/ExpansionZones';
import AIExpansionRecommendation from '../components/demand/AIExpansionRecommendation';
import RecommendationModal from '../components/demand/RecommendationModal';
import DemandFactors from '../components/demand/DemandFactors';
import DemandFactorImpact from '../components/demand/DemandFactorImpact';
import DemandScenarios from '../components/demand/DemandScenarios';

const DemandIntelligence: React.FC = () => {
  const [showRecModal, setShowRecModal] = useState(false);
  const [hourlyDemand, setHourlyDemand] = useState<any[]>([]);
  const [demandZones, setDemandZones] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDemandData = async () => {
      try {
        const [trendRes, zoneRes] = await Promise.all([
          getApi<any>('demand/trend').catch(() => []),
          getApi<any>('demand/by-zone').catch(() => []),
        ]);

        const trendList = Array.isArray(trendRes) ? trendRes : trendRes?.data || [];
        const zoneList = Array.isArray(zoneRes) ? zoneRes : zoneRes?.data || [];

        const mappedTrends = trendList.slice(-24).map((t: any, i: number) => {
          const val = Math.min(100, Math.max(0, Math.round(t.avgDemand || 0)));
          return {
            hour: `${String(t._id?.day ?? i).padStart(2, '0')}/${String(t._id?.month ?? 1).padStart(2, '0')}`,
            demand: val,
            current: val,
            predicted: Math.min(100, Math.max(0, Math.round((t.peakDemand || t.avgDemand || 0) * 0.9))),
            capacity: 100,
          };
        });

        const coords = [
          { x: 24, y: 38 },
          { x: 52, y: 28 },
          { x: 74, y: 46 },
          { x: 35, y: 68 },
          { x: 64, y: 72 },
          { x: 48, y: 50 },
        ];
        const mappedZones = zoneList.slice(0, 6).map((z: any, i: number) => ({
          id: `zone-${i}`,
          name: z._id || `Zone ${i + 1}`,
          demandScore: Math.min(100, Math.round(z.avgDemand || 45)),
          capacity: 100,
          utilization: Math.min(100, Math.round((z.avgDemand || 50) * 1.1)),
          trend: 'up',
          x: coords[i % coords.length].x,
          y: coords[i % coords.length].y,
          coordinates: [11.0168 + i * 0.015, 76.9558 + i * 0.015],
        }));

        setHourlyDemand(mappedTrends);
        setDemandZones(mappedZones);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDemandData();
  }, []);

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center font-semibold text-slate-500">Loading Demand Data...</div>;
  }

  return (
    <div className="max-w-[1600px] mx-auto min-h-full flex flex-col pb-8">
      {showRecModal && <RecommendationModal onClose={() => setShowRecModal(false)} />}

      <DemandHeader />
      <DemandKpiCards />

      <div className="mb-6">
        <DemandHeatmap zones={demandZones} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <HourlyDemandChart data={hourlyDemand} />
        </div>
        <div className="lg:col-span-1">
          <PeakDemand />
        </div>
      </div>

      <AIDemandInsight />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <DemandForecast
            data={hourlyDemand.slice(0, 7).map((h: any) => ({
              day: h.hour,
              date: h.hour,
              actual: h.current,
              forecast: h.predicted,
            }))}
          />
        </div>
        <div className="lg:col-span-1">
          <ForecastSummary />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="xl:col-span-2">
          <ZoneRanking zones={demandZones} />
        </div>
        <div className="xl:col-span-1">
          <LowDemandZones zones={[]} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <CapacityGap />
        <ZoneCapacityTable recommendations={[]} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-6">
        <DemandAlerts alerts={[]} />
        <DynamicPricingSimulation />
        <QueueAnalysis />
        <StationCongestion stations={[]} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <DemandCapacityChart />
        <GrowthTrend data={{}} />
      </div>

      <ExpansionZones />
      <AIExpansionRecommendation onReview={() => setShowRecModal(true)} />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-6">
        <DemandFactors factors={[]} />
        <DemandFactorImpact factors={[]} />
        <DemandScenarios />
      </div>
    </div>
  );
};

export default DemandIntelligence;
