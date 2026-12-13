import React, { useState, useEffect } from 'react';
import { Zap, Clock, IndianRupee, StopCircle, Car, Activity, Loader2, BarChart2, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { chargingApi } from '../services/chargingApi';
import { stationApi } from '../services/stationApi';
import { useSocket } from '../utils/socket';
import { useAuth } from '../context/AuthContext';
import { getApi } from '../utils/api';

const BatteryStatus: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socket = useSocket();
  const [session, setSession] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [vehicleInfo, setVehicleInfo] = useState<any>(null);
  const [stations, setStations] = useState<any[]>([]);
  const [selectedStationId, setSelectedStationId] = useState('CBE001');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  const loadSessionAndStations = async () => {
    try {
      const [sessionRes, historyRes, vehiclesRes, stRes] = await Promise.all([
        chargingApi.getActiveSession().catch(() => null),
        chargingApi.getHistory().catch(() => ({ data: [] })),
        getApi<any>('vehicles').catch(() => []),
        stationApi.getNearby(11.0168, 76.9558, 25).catch(() => ({ data: [] })),
      ]);
      if (sessionRes?.success) {
        setSession(sessionRes.data || null);
      } else {
        setSession(null);
      }
      setHistory(Array.isArray(historyRes?.data) ? historyRes.data : []);
      const vehs = Array.isArray(vehiclesRes) ? vehiclesRes : vehiclesRes?.data || [];
      setVehicleInfo(vehs[0] || null);
      const list = stRes?.data || [];
      setStations(list);
      if (list.length > 0) {
        setSelectedStationId(list[0].id || list[0].stationId);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSession(null);
    setHistory([]);
    loadSessionAndStations();
  }, [user?._id]);

  useEffect(() => {
    const active = session && ['CHARGING', 'ACTIVE', 'IN_PROGRESS'].includes(session.status);
    if (!active) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [session?.status, session?.sessionId]);

  useEffect(() => {
    if (!socket || !session?.stationId) return;
    socket.emit('subscribe:station', session.stationId);
    const onEnded = (ended: any) => {
      if (ended.sessionId === session.sessionId) {
        setSession(ended);
        loadSessionAndStations();
      }
    };
    socket.on('session:ended', onEnded);
    return () => {
      socket.off('session:ended', onEnded);
      socket.emit('unsubscribe:station', session.stationId);
    };
  }, [socket, session?.stationId, session?.sessionId]);

  const handleStartSession = async () => {
    setErrorMsg(null);
    setActionLoading(true);
    try {
      const res = await chargingApi.startSession({
        stationId: selectedStationId,
        chargerId: `CHG-${selectedStationId}-01`,
        vehicleId: vehicleInfo?.vehicleId,
      });
      if (res?.success) {
        setSession(res.data);
        loadSessionAndStations();
      }
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || 'Failed to start charging session');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStop = async () => {
    if (!session) return;
    setErrorMsg(null);
    setActionLoading(true);
    try {
      const res = await chargingApi.stopSession(session.sessionId || session._id);
      if (res?.success) {
        setSession(res.data);
        loadSessionAndStations();
      }
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || 'Failed to stop session');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-green-600" />
      </div>
    );
  }

  const isCharging = session && ['CHARGING', 'ACTIVE', 'IN_PROGRESS'].includes(session.status);
  const selectedStationObj = stations.find((s) => (s.id || s.stationId) === (session?.stationId || selectedStationId));
  const stationPowerKw = Number(selectedStationObj?.maxPowerKw || selectedStationObj?.powerCapacityKw || 50);
  const stationRate = Number(selectedStationObj?.pricePerKwh || 18);
  const elapsedSec = isCharging && session?.startTime ? Math.max(0, Math.floor((nowMs - new Date(session.startTime).getTime()) / 1000)) : 0;
  const liveKwh = isCharging
    ? Math.max(session?.energyKwh || 0, Math.round((stationPowerKw * (elapsedSec / 3600)) * 100) / 100)
    : session?.energyKwh ?? 0;
  const liveCost = isCharging
    ? Math.max(session?.cost || 0, Math.round(liveKwh * stationRate * 100) / 100)
    : session?.cost ?? 0;
  const baseBattery = vehicleInfo?.batteryPercentage ?? 60;
  const batteryCap = vehicleInfo?.batteryCapacityKwh ?? 60;
  const progress = isCharging ? Math.min(100, Math.round(baseBattery + (liveKwh / batteryCap) * 100)) : 100;

  return (
    <div className="max-w-4xl mx-auto min-h-full flex flex-col relative pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Activity className="w-8 h-8 text-green-600" />
            Live Charging Status
          </h1>
          <p className="text-slate-500 font-medium">
            {session ? `Session ${session.sessionId} • Station ${session.stationId}` : 'Start or monitor your EV charging session'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white shadow-sm border border-green-200/50 px-4 py-2 rounded-xl flex items-center gap-3">
            <Car className="w-5 h-5 text-slate-500" />
            <span className="font-bold text-slate-900 border-r border-slate-200 pr-3">
              {session?.vehicleId || 'Your EV'}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-green-600 bg-green-500/10 px-2 py-0.5 rounded">
              {session?.status || 'IDLE'}
            </span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-xl">
          {errorMsg}
        </div>
      )}

      {!session || !isCharging ? (
        <div className="bg-white shadow-sm border border-slate-200 rounded-3xl p-8 mb-8">
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            {session ? 'Last Completed Session' : 'No Active Charging Session'}
          </h2>
          {session && (
            <div className="grid grid-cols-3 gap-4 my-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Energy</p>
                <p className="text-lg font-black text-slate-900">{session.energyKwh} kWh</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Duration</p>
                <p className="text-lg font-black text-slate-900">{session.durationMinutes} min</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Cost</p>
                <p className="text-lg font-black text-green-600">₹{session.cost ?? 0}</p>
              </div>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <select
              value={selectedStationId}
              onChange={(e) => setSelectedStationId(e.target.value)}
              className="flex-1 px-4 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 bg-slate-50"
            >
              {stations.map((s, idx) => (
                <option key={s.id || s.stationId || idx} value={s.id || s.stationId}>
                  {s.name} ({s.maxPowerKw} kW)
                </option>
              ))}
            </select>
            <button
              onClick={handleStartSession}
              disabled={actionLoading}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition-colors shadow-md disabled:opacity-50"
            >
              <Play className="w-4 h-4" /> {actionLoading ? 'Starting...' : 'Start Charging Session'}
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full bg-white shadow-sm border border-green-200/50 rounded-3xl p-8 mb-8 relative overflow-hidden">
          <div className="text-center relative z-10 mb-8">
            <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-green-50 border border-green-200 mb-6">
              <Zap className="w-4 h-4 text-green-600 animate-pulse" />
              <span className="text-xs font-bold text-green-600 uppercase tracking-widest">Charging in Progress</span>
            </div>

            <h2 className="text-7xl font-black text-slate-900 tracking-tighter mb-2">
              {progress}
              <span className="text-4xl text-slate-500">%</span>
            </h2>
            <p className="text-blue-600 font-bold text-lg">{liveKwh.toFixed(2)} kWh delivered ({elapsedSec}s elapsed)</p>
          </div>

          <div className="relative w-full h-4 bg-slate-100 rounded-full mb-10 overflow-hidden border border-slate-200 z-10">
            <div className="h-full bg-green-500 rounded-full transition-all duration-1000" style={{ width: `${progress}%` }} />
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8 relative z-10">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center">
              <Zap className="w-6 h-6 text-green-600 mb-2" />
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Charger</p>
              <p className="text-sm font-black text-slate-900">{session.chargerId || 'DC Fast'}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center">
              <Clock className="w-6 h-6 text-amber-500 mb-2" />
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Started</p>
              <p className="text-sm font-black text-slate-900">
                {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center">
              <IndianRupee className="w-6 h-6 text-blue-600 mb-2" />
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Current Cost</p>
              <p className="text-sm font-black text-slate-900">₹{liveCost.toFixed(2)}</p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 flex justify-between items-center relative z-10">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm"
            >
              Back to Dashboard
            </button>
            <button
              onClick={handleStop}
              disabled={actionLoading}
              className="flex items-center gap-2 px-6 py-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-bold transition-colors border border-red-200 disabled:opacity-50"
            >
              <StopCircle className="w-5 h-5" /> {actionLoading ? 'Stopping...' : 'Stop Charging'}
            </button>
          </div>
        </div>
      )}

      <div className="w-full bg-white shadow-sm border border-slate-200 rounded-3xl p-6 mb-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-green-600" /> Typical DC Fast Charging Curve
          </h3>
        </div>
        <div className="h-40 flex items-end justify-between gap-1 mt-4">
          {[20, 45, 75, 90, 110, 120, 115, 100, 92, 85, 70, 60, 40].map((val, i) => (
            <div key={i} className="w-full flex flex-col justify-end h-full">
              <div
                className={`w-full rounded-t-sm ${i === 8 ? 'bg-green-500' : 'bg-green-500/30'}`}
                style={{ height: `${(val / 120) * 100}%` }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* User's Own Charging Session History */}
      <div className="w-full bg-white shadow-sm border border-slate-200 rounded-3xl p-6">
        <h3 className="font-bold text-slate-900 mb-4">Your Recent Charging Sessions</h3>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No completed charging sessions for your account yet.</p>
        ) : (
          <div className="space-y-3">
            {history.slice(0, 10).map((item, idx) => (
              <div
                key={item.sessionId || item._id || idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 bg-slate-50 rounded-2xl border border-slate-100"
              >
                <div>
                  <p className="font-bold text-sm text-slate-900">
                    {item.sessionId} • Station {item.stationId}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(item.startTime).toLocaleString()} • {item.durationMinutes ?? 0} min • {item.energyKwh ?? 0} kWh
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-black text-sm text-slate-900">₹{item.cost ?? 0}</span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BatteryStatus;
