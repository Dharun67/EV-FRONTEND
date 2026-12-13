import React, { useState, useEffect } from 'react';
import PageHeader from '../components/shared/PageHeader';
import RevenueKpis from '../components/revenue/RevenueKpis';
import { RevenueTrendChart } from '../components/revenue/RevenueTrendChart';
import RevenueByStationTable from '../components/revenue/RevenueByStationTable';
import { RevenueInsights } from '../components/revenue/RevenueInsights';
import { getApi } from '../utils/api';
import { FileText, CalendarDays } from 'lucide-react';

const RevenueAnalytics: React.FC = () => {
  const [trends, setTrends] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchRevenueData = async () => {
      try {
        const [trendRes, stationRes] = await Promise.all([
          getApi<any>('revenue/trend').catch(() => []),
          getApi<any>('revenue/by-station').catch(() => []),
        ]);

        const trendList = Array.isArray(trendRes) ? trendRes : trendRes?.data || [];
        const stationList = Array.isArray(stationRes) ? stationRes : stationRes?.data || [];

        const mappedTrends = trendList.slice(-12).map((t: any) => ({
          month: `${t._id?.day ?? 1}/${t._id?.month ?? 1}`,
          revenueInr: Math.round(t.revenue || 0),
          energyKwh: Math.round(t.energyKwh || 0),
          sessions: t.sessions || 0,
        }));

        const mappedStations = stationList.slice(0, 10).map((s: any, i: number) => ({
          id: s.stationId || `st-${i}`,
          name: s.name || s.stationId || `Station ${i + 1}`,
          revenueInr: Math.round(s.revenue || 0),
          sessions: s.sessions || 0,
          energyKWh: Math.round(s.energy || 0),
          growthPercentage: 0,
          utilizationPercentage: Math.round(s.utilization || 50),
        }));

        setTrends(mappedTrends);
        setStations(mappedStations);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchRevenueData();
  }, []);

  const handleDownloadReport = () => {
    const csv = [
      ['Station ID', 'Station Name', 'Revenue (INR)', 'Sessions', 'Energy (kWh)', 'Utilization (%)'].join(','),
      ...stations.map((s) =>
        [s.id, `"${s.name}"`, s.revenueInr, s.sessions, s.energyKWh, s.utilizationPercentage].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gridwise-revenue-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center font-semibold text-slate-500">Loading Revenue Data...</div>;
  }

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="Revenue & Financial Analytics"
        subtitle="Monitor business impact, revenue generation and network ROI."
        actions={
          <>
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-bold text-sm transition-colors">
              <CalendarDays className="w-4 h-4" />
              All Recorded Sessions
            </button>
            <button
              onClick={handleDownloadReport}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold text-sm transition-colors shadow-md shadow-blue-500/20"
            >
              <FileText className="w-4 h-4" />
              Download Financial Report
            </button>
          </>
        }
      />

      <RevenueKpis />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="h-[350px]">
            <RevenueTrendChart trends={trends} />
          </div>
          <div className="flex-1">
            <RevenueByStationTable stations={stations} />
          </div>
        </div>
        <div className="lg:col-span-1">
          <RevenueInsights />
        </div>
      </div>
    </div>
  );
};

export default RevenueAnalytics;
