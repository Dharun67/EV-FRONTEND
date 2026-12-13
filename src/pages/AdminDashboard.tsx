import React, { useState, useEffect } from 'react';
import {
  Activity,
  DollarSign,
  AlertTriangle,
  TrendingUp,
  Zap,
  Server,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { rescueApi } from '../services/rescueApi';
import { getApi } from '../utils/api';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [rescues, setRescues] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [networkFilter, setNetworkFilter] = useState('All Network');
  const [loading, setLoading] = useState(true);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      const [dashRes, maintRes, rescueRes, demandTrend] = await Promise.all([
        adminApi.getDashboardData(),
        adminApi.getMaintenanceData(),
        rescueApi.getAllAdmin().catch(() => ({ data: [] })),
        getApi<any[]>('demand/trend').catch(() => []),
      ]);
      if (dashRes.success) setData(dashRes.data);
      if (maintRes.success) setMaintenance(maintRes.data);
      if (rescueRes?.data) setRescues(rescueRes.data);

      const trends = Array.isArray(demandTrend) ? demandTrend : (demandTrend as any)?.data || [];
      if (trends.length > 0) {
        setChartData(
          trends.slice(-10).map((t: any) => ({
            time: `${t._id?.month || 1}/${t._id?.day || 1}`,
            sessions: Math.round(t.avgDemand || 0),
            predicted: Math.round((t.peakDemand || t.avgDemand || 0) * 0.9),
          }))
        );
      } else {
        setChartData([
          { time: '00:00', sessions: 12, predicted: 14 },
          { time: '06:00', sessions: 22, predicted: 24 },
          { time: '12:00', sessions: 58, predicted: 62 },
          { time: '18:00', sessions: 74, predicted: 78 },
          { time: '22:00', sessions: 32, predicted: 35 },
        ]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleDownloadReport = () => {
    const csvRows = [
      ['Metric', 'Value', 'Trend'],
      ...(data?.kpis || []).map((k: any) => [k.label, k.value, k.trend]),
    ];
    const csvContent = csvRows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gridwise-cpo-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusToast('CPO report exported.');
    setTimeout(() => setStatusToast(null), 2500);
  };

  const handleUpdateRescue = async (rescueId: string, status: string) => {
    try {
      await rescueApi.updateStatusAdmin(rescueId, status);
      await fetchDashboard();
      setStatusToast(`Rescue ${rescueId} marked ${status}`);
      setTimeout(() => setStatusToast(null), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const kpis = data?.kpis || [
    { label: 'Total Stations', value: '0', trend: 'N/A' },
    { label: 'Online Chargers', value: '0', trend: 'N/A' },
    { label: 'Active Sessions', value: '0', trend: 'N/A' },
    { label: 'Total Revenue', value: '₹0', trend: 'N/A' },
  ];

  if (loading) {
    return <div className="flex justify-center items-center h-full text-slate-500 font-bold">Loading CPO Intelligence...</div>;
  }

  return (
    <div className="max-w-[1600px] mx-auto min-h-full flex flex-col relative pb-8">
      {statusToast && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl font-bold text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {statusToast}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2 mb-1">
            <Server className="w-8 h-8 text-blue-600" />
            CPO Intelligence
          </h1>
          <p className="text-slate-500 font-medium">Real-time network analytics, rescue monitoring, and AI operations dashboard.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDownloadReport}
            className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl font-bold transition-colors hover:bg-slate-50"
          >
            Download Report
          </button>
          <button
            onClick={fetchDashboard}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold transition-colors shadow-sm hover:bg-blue-700"
          >
            Refresh Telemetry
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {kpis.map((kpi: any, i: number) => {
          const icons = [
            <Server key={1} className="w-6 h-6 text-blue-600" />,
            <Zap key={2} className="w-6 h-6 text-green-600" />,
            <Activity key={3} className="w-6 h-6 text-orange-500" />,
            <DollarSign key={4} className="w-6 h-6 text-blue-600" />,
          ];

          return (
            <div
              key={i}
              className="bg-white shadow-sm border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">{icons[i % 4]}</div>
                <span className="text-xs font-bold px-2 py-1 rounded border bg-slate-50 text-slate-700 border-slate-200">
                  {kpi.trend}
                </span>
              </div>
              <div>
                <p className="text-3xl font-black text-slate-900">{kpi.value}</p>
                <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mt-1">{kpi.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white shadow-sm border border-slate-200 rounded-xl p-6 flex flex-col min-h-[400px]">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                AI Demand Forecast
              </h2>
              <p className="text-xs text-slate-500 mt-1">Historical vs peak demand trend from MongoDB</p>
            </div>
            <select
              value={networkFilter}
              onChange={(e) => setNetworkFilter(e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-sm font-bold rounded-lg px-3 py-1.5"
            >
              <option>All Network</option>
              <option>Highway Stations</option>
              <option>City Hubs</option>
            </select>
          </div>

          <div className="flex-1 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="sessions" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorSessions)" name="Avg Demand" />
                <Area type="monotone" dataKey="predicted" stroke="#16a34a" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorPredicted)" name="Peak Demand" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="bg-white shadow-sm border border-slate-200 rounded-xl p-6 h-full overflow-hidden flex flex-col">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Predictive Maintenance
            </h2>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2 max-h-[340px]">
              {maintenance.length === 0 ? (
                <p className="text-sm text-slate-500 text-center mt-10">All chargers operating nominally.</p>
              ) : (
                maintenance.map((alert, idx) => (
                  <div
                    key={idx}
                    className={`border rounded-xl p-4 ${
                      alert.failure_probability > 30 ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold tracking-wider ${
                          alert.failure_probability > 30 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {alert.maintenance_recommendation}
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold">{alert.charger_id}</span>
                    </div>
                    <h3 className="text-slate-900 font-bold mb-1">{alert.station_id}</h3>
                    <p className="text-slate-600 text-xs mb-2">
                      Failure Probability: <span className="font-bold text-slate-900">{alert.failure_probability}%</span> (Health:{' '}
                      {alert.health_score}%)
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Rescue Monitoring Panel */}
      <div className="bg-white shadow-sm border border-slate-200 rounded-xl p-6">
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-600" /> Emergency Rescue Dispatch Monitor ({rescues.length})
        </h2>
        {rescues.length === 0 ? (
          <p className="text-sm text-slate-500">No active or historical rescue dispatches recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Rescue ID</th>
                  <th className="py-2 pr-4">Unit</th>
                  <th className="py-2 pr-4">Battery</th>
                  <th className="py-2 pr-4">Distance / ETA</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rescues.map((r) => (
                  <tr key={r.rescueId}>
                    <td className="py-3 pr-4 font-bold text-slate-900">{r.rescueId}</td>
                    <td className="py-3 pr-4">{r.unitId}</td>
                    <td className="py-3 pr-4 font-bold text-red-600">{r.batteryLevel}%</td>
                    <td className="py-3 pr-4">
                      {r.distanceKm} km • {r.etaMinutes}m
                    </td>
                    <td className="py-3 pr-4">
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800">{r.status}</span>
                    </td>
                    <td className="py-3 text-right">
                      {r.status !== 'COMPLETED' && r.status !== 'CANCELLED' && (
                        <button
                          onClick={() => handleUpdateRescue(r.rescueId, 'COMPLETED')}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
                        >
                          Mark Completed
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
