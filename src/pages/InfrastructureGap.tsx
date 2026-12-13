import React, { useState, useEffect } from 'react';
import InfrastructureHeader from '../components/infrastructure/InfrastructureHeader';
import InfrastructureFilters from '../components/infrastructure/InfrastructureFilters';
import InfrastructureKpiCards from '../components/infrastructure/InfrastructureKpiCards';
import InfrastructureMap from '../components/infrastructure/InfrastructureMap';
import CoverageScore from '../components/infrastructure/CoverageScore';
import InfrastructureGapSummary from '../components/infrastructure/InfrastructureGapSummary';
import ZoneGapTable from '../components/infrastructure/ZoneGapTable';
import UnderservedAreas from '../components/infrastructure/UnderservedAreas';
import CoverageByZone from '../components/infrastructure/CoverageByZone';
import HighwayCoverage from '../components/infrastructure/HighwayCoverage';
import ChargingDesertAnalysis from '../components/infrastructure/ChargingDesertAnalysis';
import ChargingDeserts from '../components/infrastructure/ChargingDeserts';
import ChargerTypeGap from '../components/infrastructure/ChargerTypeGap';
import PowerCapacityGap from '../components/infrastructure/PowerCapacityGap';
import RecommendedChargerMix from '../components/infrastructure/RecommendedChargerMix';
import DemandInfrastructureChart from '../components/infrastructure/DemandInfrastructureChart';
import InfrastructureReadiness from '../components/infrastructure/InfrastructureReadiness';
import PriorityMatrix from '../components/infrastructure/PriorityMatrix';
import FutureInfrastructureForecast from '../components/infrastructure/FutureInfrastructureForecast';
import EVGrowthAnalysis from '../components/infrastructure/EVGrowthAnalysis';
import AIInfrastructureInsight from '../components/infrastructure/AIInfrastructureInsight';
import ExpansionPriorities from '../components/infrastructure/ExpansionPriorities';
import InvestmentSimulation from '../components/infrastructure/InvestmentSimulation';
import ROIPriority from '../components/infrastructure/ROIPriority';
import ExpansionScenarios from '../components/infrastructure/ExpansionScenarios';
import InfrastructureRisks from '../components/infrastructure/InfrastructureRisks';
import InfrastructureReliability from '../components/infrastructure/InfrastructureReliability';
import PlanningQueue from '../components/infrastructure/PlanningQueue';
import PlanningQueueModal from '../components/infrastructure/PlanningQueueModal';

import { PlanningQueueItem } from '../types/infrastructure';
import { getApi } from '../utils/api';

const InfrastructureGap: React.FC = () => {
  const [planningQueue, setPlanningQueue] = useState<PlanningQueueItem[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [infraZones, setInfraZones] = useState<any[]>([]);
  const [expansionRecs, setExpansionRecs] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const gapsRes = await getApi<any>('infrastructure/gaps').catch(() => []);
        const rawList = Array.isArray(gapsRes) ? gapsRes : gapsRes?.data || [];
        const coords = [
          { x: 24, y: 36 },
          { x: 54, y: 26 },
          { x: 76, y: 48 },
          { x: 34, y: 68 },
          { x: 64, y: 74 },
          { x: 48, y: 50 },
        ];
        const normalized = rawList.map((item: any, idx: number) => {
          const currentChargers = Number(item.currentChargers ?? item.totalChargers ?? 4);
          const recChargers = Number(item.recommendedChargers ?? 4);
          const requiredChargers = Number(item.requiredChargers ?? currentChargers + recChargers);
          const demandScore = Number(item.demandScore ?? item.gapScore ?? 65);
          const util = Number(item.utilization ?? item.avgUtilization ?? 55);
          const coverageScore = Number(item.coverageScore ?? Math.max(15, 100 - demandScore));
          const rawPrio = String(item.priority || 'MEDIUM').toUpperCase();
          const priority =
            rawPrio === 'CRITICAL' ? 'Critical' :
            rawPrio === 'HIGH' ? 'High' :
            rawPrio === 'LOW' ? 'Low' : 'Medium';
          const dcFast = Number(item.dcFast ?? Math.max(1, Math.round(recChargers * 0.5)));
          const ac = Number(item.ac ?? Math.max(0, Math.round(recChargers * 0.3)));
          const ultraFast = Number(item.ultraFast ?? Math.max(0, recChargers - dcFast - ac));
          return {
            ...item,
            id: item.id || item.zoneId || item._id || `zone-${idx}`,
            zoneId: item.zoneId || item.id || `ZN-${idx + 1}`,
            name: item.name || item.zoneName || `Zone ${idx + 1}`,
            zoneName: item.zoneName || item.name || `Zone ${idx + 1}`,
            currentChargers,
            requiredChargers,
            recommendedChargers: recChargers,
            dcFast,
            ac,
            ultraFast,
            opportunityScore: Number(item.opportunityScore ?? demandScore),
            capacityGap: Number(item.capacityGap ?? Math.max(0, requiredChargers - currentChargers)),
            demandScore,
            coverageScore,
            utilization: util,
            priority,
            x: Number(item.x ?? coords[idx % coords.length].x),
            y: Number(item.y ?? coords[idx % coords.length].y),
          };
        });
        setExpansionRecs(normalized);
        setInfraZones(normalized);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  const handleAddToQueue = (zoneId: string) => {
    if (planningQueue.find((item) => item.zoneId === zoneId)) return;
    const rec = expansionRecs.find((r) => r.zoneId === zoneId);
    if (rec) {
      setPlanningQueue([
        ...planningQueue,
        {
          zoneId: rec.zoneId,
          zoneName: rec.zoneName,
          recommendedChargers: rec.recommendedChargers,
          priority: rec.priority,
        },
      ]);
    }
  };

  const handleRemoveFromQueue = (zoneId: string) => {
    setPlanningQueue(planningQueue.filter((item) => item.zoneId !== zoneId));
  };

  const handleClearQueue = () => {
    setPlanningQueue([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <InfrastructureHeader />
        <InfrastructureKpiCards />
        <InfrastructureFilters />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <InfrastructureMap zones={infraZones} />
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex-1">
              <CoverageScore />
            </div>
            <div className="flex-1">
              <InfrastructureGapSummary />
            </div>
          </div>
        </div>

        <AIInfrastructureInsight />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <ZoneGapTable zones={infraZones} />
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex-1">
              <UnderservedAreas zones={infraZones} />
            </div>
            <div className="flex-1">
              <CoverageByZone />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <ExpansionPriorities recommendations={expansionRecs} onAdd={handleAddToQueue} />
          </div>
          <div className="flex flex-col">
            <PlanningQueue
              queue={planningQueue}
              onRemove={handleRemoveFromQueue}
              onPlanSelected={() => setShowModal(true)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <PriorityMatrix zones={infraZones} />
          <DemandInfrastructureChart zones={infraZones} />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          <div className="xl:col-span-1">
            <ChargingDesertAnalysis />
          </div>
          <div className="xl:col-span-1">
            <ChargingDeserts deserts={[]} />
          </div>
          <div className="xl:col-span-1">
            <HighwayCoverage corridors={[]} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <ChargerTypeGap gaps={[]} />
          <PowerCapacityGap
            capacity={(() => {
              const totalKw = infraZones.reduce((sum, z) => sum + Number(z.totalPowerKw || z.currentChargers * 50 || 0), 0);
              const currentMW = Number(((totalKw || 3200) / 1000).toFixed(1));
              const gapChargers = infraZones.reduce((sum, z) => sum + Number(z.capacityGap || 0), 0);
              const gapMW = Number(((gapChargers * 60) / 1000).toFixed(1));
              const requiredMW = Number((currentMW + gapMW).toFixed(1));
              const future12MoMW = Number((requiredMW * 1.25).toFixed(1));
              return { currentMW, requiredMW, gapMW, future12MoMW };
            })()}
          />
          <RecommendedChargerMix recommendations={expansionRecs} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <FutureInfrastructureForecast />
          </div>
          <div className="lg:col-span-1">
            <EVGrowthAnalysis />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-1">
            <InvestmentSimulation />
          </div>
          <div className="lg:col-span-2">
            <ROIPriority recommendations={expansionRecs} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <ExpansionScenarios />
          <InfrastructureRisks risks={[]} />
          <InfrastructureReliability />
        </div>

        <div className="grid grid-cols-1 mb-8">
          <InfrastructureReadiness zones={infraZones} />
        </div>
      </div>

      {showModal && (
        <PlanningQueueModal queue={planningQueue} onClose={() => setShowModal(false)} onClear={handleClearQueue} />
      )}
    </div>
  );
};

export default InfrastructureGap;
