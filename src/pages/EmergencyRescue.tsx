import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  BatteryWarning,
  Phone,
  Clock,
  IndianRupee,
  MapPin,
  Truck,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { rescueApi } from '../services/rescueApi';
import { getApi } from '../utils/api';

const EmergencyRescue: React.FC = () => {
  const [requestStatus, setRequestStatus] = useState<'idle' | 'searching' | 'found'>('idle');
  const [rescueData, setRescueData] = useState<any>(null);
  const [batteryLevel, setBatteryLevel] = useState<number>(8);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 11.0168, lng: 76.9558 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    checkStatus();
    getApi<any>('vehicles')
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        if (list.length > 0 && typeof list[0].batteryPercentage === 'number') {
          setBatteryLevel(list[0].batteryPercentage);
        }
      })
      .catch(() => {});

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {}
      );
    }
  }, []);

  const checkStatus = async () => {
    try {
      const res = await rescueApi.getStatus();
      if (res.success && res.data) {
        setRescueData(res.data);
        setRequestStatus('found');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequest = async () => {
    setErrorMsg(null);
    setRequestStatus('searching');
    try {
      const res = await rescueApi.request({
        lat: coords.lat,
        lng: coords.lng,
        batteryLevel,
      });
      if (res.success && res.data) {
        setRescueData(res.data);
        setRequestStatus('found');
      } else {
        setRequestStatus('idle');
        setErrorMsg('Unable to dispatch rescue unit.');
      }
    } catch (e: any) {
      console.error(e);
      setRequestStatus('idle');
      setErrorMsg(e.response?.data?.message || 'Failed to request rescue. Please try again.');
    }
  };

  const handleCancelRescue = async () => {
    setCancelling(true);
    setErrorMsg(null);
    try {
      await rescueApi.cancel();
      setRescueData(null);
      setRequestStatus('idle');
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || 'Failed to cancel rescue request.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto min-h-full flex flex-col relative pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2 mb-1">
            <ShieldAlert className="w-8 h-8 text-gridwise-danger" />
            Emergency Rescue
          </h1>
          <p className="text-slate-500 font-medium">Stranded with low battery? Dispatch a mobile charging unit to your GPS location.</p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 flex flex-col gap-6">
          <div className="w-full bg-white shadow-sm rounded-3xl p-8 border border-gridwise-danger/50 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-gridwise-danger/10 to-transparent pointer-events-none"></div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="w-20 h-20 rounded-full bg-gridwise-danger/20 flex items-center justify-center mb-4 border border-gridwise-danger/30">
                <BatteryWarning className="w-10 h-10 text-gridwise-danger" />
              </div>

              <h2 className="text-6xl font-black text-slate-900 mb-2">{batteryLevel}%</h2>
              <p className="text-gridwise-danger font-bold text-lg mb-6 tracking-wide uppercase">
                {batteryLevel <= 15 ? 'Critical Battery Level' : 'Emergency Support Ready'}
              </p>

              <div className="flex items-center justify-center gap-6 w-full mb-6">
                <div className="text-center">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Estimated Range</p>
                  <p className="text-2xl font-black text-slate-900">
                    {Math.round(batteryLevel * 3.2)} <span className="text-sm font-medium text-slate-500">km</span>
                  </p>
                </div>
                <div className="w-px h-10 bg-slate-200"></div>
                <div className="text-center">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">GPS Coordinates</p>
                  <p className="text-sm font-bold text-slate-900">
                    {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </p>
                </div>
              </div>

              <div className="w-full bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-left">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <p className="text-sm font-bold text-slate-900 leading-relaxed">
                  Mobile DC fast-charge vans carry 60 kW portable packs to get you back on the road within minutes.
                </p>
              </div>
            </div>
          </div>

          {requestStatus === 'idle' && (
            <button
              onClick={handleRequest}
              className="w-full py-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-black text-xl transition-all shadow-lg flex items-center justify-center gap-3 uppercase tracking-widest"
            >
              <Truck className="w-6 h-6" /> Request Rescue
            </button>
          )}

          {requestStatus === 'searching' && (
            <div className="w-full bg-white shadow-sm rounded-2xl p-6 border border-slate-200 flex flex-col items-center justify-center gap-4">
              <div className="w-12 h-12 rounded-full border-4 border-red-600 border-t-transparent animate-spin"></div>
              <p className="font-bold text-slate-900">Dispatching nearest rescue van...</p>
            </div>
          )}

          {requestStatus === 'found' && rescueData && (
            <div className="w-full bg-white shadow-sm rounded-3xl p-6 border border-green-300 bg-green-50/40">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-ping"></div>
                    <span className="text-xs font-bold text-green-700 uppercase tracking-wider">
                      {rescueData.status || 'DISPATCHED'} • {rescueData.rescueId}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{rescueData.unitId}</h3>
                  {rescueData.nearestStationName && (
                    <p className="text-xs text-slate-500 mt-0.5">Dispatched from {rescueData.nearestStationName}</p>
                  )}
                </div>
                <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                  <p className="text-xs font-bold text-slate-900">{rescueData.chargerType}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Distance
                  </p>
                  <p className="font-black text-slate-900 text-lg">{rescueData.distanceKm} km</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> ETA
                  </p>
                  <p className="font-black text-green-600 text-lg">{rescueData.etaMinutes} min</p>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-200 mb-6">
                <span className="text-sm font-bold text-slate-500 uppercase">Estimated Service Cost</span>
                <span className="text-xl font-black text-slate-900 flex items-center">
                  <IndianRupee className="w-5 h-5 mr-0.5" /> {rescueData.cost}
                </span>
              </div>

              <div className="flex gap-3">
                <a
                  href="tel:1800474394"
                  className="flex-1 bg-white shadow-sm hover:bg-slate-50 text-slate-900 font-bold py-3.5 rounded-xl border border-slate-200 transition-colors flex items-center justify-center gap-2"
                >
                  <Phone className="w-5 h-5" /> Call Driver
                </a>
                <button
                  onClick={handleCancelRescue}
                  disabled={cancelling}
                  className="flex-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <XCircle className="w-5 h-5" /> {cancelling ? 'Cancelling...' : 'Cancel Rescue'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="md:col-span-5 flex flex-col gap-6">
          <div className="w-full h-[300px] bg-slate-900 shadow-sm rounded-3xl border border-slate-800 relative overflow-hidden flex items-center justify-center">
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(#7CFFB2 1px, transparent 1px), linear-gradient(90deg, #7CFFB2 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            {requestStatus === 'found' ? (
              <>
                <div className="absolute top-1/2 left-1/4 w-3 h-3 bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.8)] z-10"></div>
                <div className="absolute top-1/3 left-2/3 w-4 h-4 bg-green-400 rounded-full shadow-[0_0_15px_rgba(0,230,118,0.8)] z-10 animate-pulse"></div>
                <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path
                    d="M 25 50 Q 50 30 66 33"
                    stroke="rgba(0, 230, 118, 0.7)"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="5,5"
                    fill="none"
                  />
                </svg>
              </>
            ) : (
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">GPS Standby • Ready to Dispatch</p>
            )}
            <div className="absolute bottom-4 right-4 bg-slate-800/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="text-[10px] font-bold text-emerald-400">LIVE TRACKING</span>
            </div>
          </div>

          <div className="bg-white shadow-sm rounded-3xl p-6 border border-slate-200">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Phone className="w-5 h-5 text-slate-500" /> Important Contacts
            </h3>
            <div className="space-y-3">
              <a
                href="tel:1800474394"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-200"
              >
                <span className="font-bold text-slate-900 text-sm">GridWise 24/7 Support</span>
                <Phone className="w-4 h-4 text-slate-500" />
              </a>
              <a
                href="tel:1033"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-red-50 hover:bg-red-100 transition-colors border border-red-200"
              >
                <span className="font-bold text-red-700 text-sm">Highway Patrol (1033)</span>
                <Phone className="w-4 h-4 text-red-600" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyRescue;
