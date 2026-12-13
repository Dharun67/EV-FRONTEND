import React, { useState, useEffect } from 'react';
import {
  Battery,
  ShieldAlert,
  Zap,
  Sparkles,
  ChevronRight,
  Clock,
  IndianRupee,
  MapPin,
  CalendarCheck,
  X,
  Plus,
} from 'lucide-react';
import ActiveBookingMonitor from '../components/booking/ActiveBookingMonitor';
import { getApi, postApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { aiApi } from '../services/aiApi';
import { useSocket } from '../utils/socket';

const USER_LAT = 11.0168;
const USER_LNG = 76.9558;

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const socket = useSocket();
  const [vehicle, setVehicle] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [userMetrics, setUserMetrics] = useState({
    walletBalance: 0,
    bookingsCount: 0,
    tripsCount: 0,
    sessionsCount: 0,
    totalEnergyKwh: 0,
    activeSession: null as any,
  });
  const [recommendation, setRecommendation] = useState<any>(null);
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicleForm, setNewVehicleForm] = useState({
    brand: 'Tata',
    vehicleModel: 'Nexon EV Max',
    batteryCapacityKwh: 40.5,
    batteryPercentage: 78,
  });
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [vehicleError, setVehicleError] = useState('');

  const fetchData = async () => {
    try {
      let currentPct = 45;
      const summary = await getApi<any>('dashboard/me').catch(() => null);
      const vehicles = summary?.vehicles || [];
      const mainVehicle = vehicles.length > 0 ? vehicles[0] : null;

      if (mainVehicle) {
        currentPct = mainVehicle.batteryPercentage ?? 78;
        setVehicle({
          id: mainVehicle.vehicleId || mainVehicle._id,
          name: `${mainVehicle.brand || ''} ${mainVehicle.vehicleModel || ''}`.trim() || 'Your EV',
          currentPercentage: currentPct,
          estimatedRangeKm: mainVehicle.rangeKm ?? 320,
        });
      } else {
        setVehicle(null);
      }

      setActiveBooking(summary?.activeBooking || null);
      setUserMetrics({
        walletBalance: summary?.walletBalance ?? 0,
        bookingsCount: summary?.bookingsCount ?? 0,
        tripsCount: summary?.tripsCount ?? 0,
        sessionsCount: summary?.sessionsCount ?? 0,
        totalEnergyKwh: summary?.totalEnergyKwh ?? 0,
        activeSession: summary?.activeSession || null,
      });

      try {
        const aiRes = await aiApi.getRecommendation({
          lat: USER_LAT,
          lng: USER_LNG,
          battery_percentage: currentPct,
        });
        if (aiRes?.success) {
          setRecommendation(aiRes.data);
        }
      } catch (e) {
        console.error('Failed to load AI recommendation', e);
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setVehicle(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setVehicle(null);
    setActiveBooking(null);
    fetchData();
  }, [user?._id]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchData();
    socket.on('wallet:updated', refresh);
    socket.on('session:started', refresh);
    socket.on('session:ended', refresh);
    socket.on('trip:planned', refresh);
    socket.on('rescue:requested', refresh);
    socket.on('rescue:cancelled', refresh);
    socket.on('rescue:updated', refresh);
    return () => {
      socket.off('wallet:updated', refresh);
      socket.off('session:started', refresh);
      socket.off('session:ended', refresh);
      socket.off('trip:planned', refresh);
      socket.off('rescue:requested', refresh);
      socket.off('rescue:cancelled', refresh);
      socket.off('rescue:updated', refresh);
    };
  }, [socket]);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setVehicleError('');
    setAddingVehicle(true);
    try {
      await postApi('vehicles', {
        brand: newVehicleForm.brand,
        vehicleModel: newVehicleForm.vehicleModel,
        batteryCapacityKwh: Number(newVehicleForm.batteryCapacityKwh),
        batteryPercentage: Number(newVehicleForm.batteryPercentage),
      });
      setShowAddVehicle(false);
      await fetchData();
    } catch (err: any) {
      setVehicleError(err.message || 'Failed to add vehicle');
    } finally {
      setAddingVehicle(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center font-semibold text-gridwise-text-muted bg-gridwise-bg">
        Loading AI Dashboard...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {activeBooking?.bookingId && <ActiveBookingMonitor bookingId={activeBooking.bookingId} />}

      {/* Header */}
      <div className="pt-2 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-1 text-gridwise-text">
            Welcome back, {user?.name?.split(' ')[0] || 'Driver'}
          </h1>
          <p className="text-gridwise-text-muted">Here's your mobility overview for today.</p>
        </div>
        <button
          onClick={() => setShowAddVehicle(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-blue-500 text-slate-700 font-bold text-sm rounded-xl transition-colors shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" /> Add EV
        </button>
      </div>

      {/* EV Status Card */}
      {vehicle ? (
        <div>
          <h2 className="text-sm font-bold text-gridwise-text-muted uppercase tracking-wider mb-3">Your EV</h2>
          <div className="glass-card premium-shadow-hover p-6 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-gridwise-primary/10 rounded-full blur-3xl pointer-events-none transform translate-x-1/2 -translate-y-1/2 animate-pulse-soft"></div>

            <div className="flex justify-between items-start mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gridwise-bg rounded-lg border border-gridwise-border">
                  <Zap className="w-5 h-5 text-gridwise-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gridwise-text">{vehicle.name}</h3>
                  <p className="text-gridwise-primary text-sm font-semibold">{vehicle.estimatedRangeKm} km estimated range</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-gridwise-text">{vehicle.currentPercentage}%</div>
                <p className="text-gridwise-text-muted text-xs">Battery Level</p>
              </div>
            </div>

            <div className="w-full h-3 bg-gridwise-bg rounded-full overflow-hidden border border-gridwise-border relative z-10 mt-4">
              <div className="h-full bg-gridwise-primary transition-all" style={{ width: `${vehicle.currentPercentage}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card premium-shadow-hover p-6 text-center transition-all">
          <Battery className="w-12 h-12 text-gridwise-text-muted mx-auto mb-3" />
          <h3 className="font-bold text-lg text-gridwise-text">No Vehicle Linked</h3>
          <p className="text-gridwise-text-muted text-sm mb-4">Add your EV to see battery status and range.</p>
          <button
            onClick={() => setShowAddVehicle(true)}
            className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-sm"
          >
            Add Vehicle
          </button>
        </div>
      )}

      {/* User Personal Real-Time Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => navigate('/payments')}
          className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left transition-all shadow-sm"
        >
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Wallet Balance</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{userMetrics.walletBalance.toLocaleString()}</p>
        </button>
        <button
          onClick={() => navigate('/booking')}
          className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left transition-all shadow-sm"
        >
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Your Bookings</p>
          <p className="text-xl font-black text-blue-600 mt-1">{userMetrics.bookingsCount}</p>
        </button>
        <button
          onClick={() => navigate('/trips')}
          className="bg-white border border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-left transition-all shadow-sm"
        >
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Planned Trips</p>
          <p className="text-xl font-black text-slate-900 mt-1">{userMetrics.tripsCount}</p>
        </button>
        <button
          onClick={() => navigate('/battery')}
          className="bg-white border border-slate-200 hover:border-green-400 rounded-2xl p-4 text-left transition-all shadow-sm"
        >
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            {userMetrics.activeSession ? 'Charging Live' : 'Your Energy'}
          </p>
          <p className="text-xl font-black text-green-600 mt-1">
            {userMetrics.activeSession ? 'ACTIVE' : `${userMetrics.totalEnergyKwh} kWh`}
          </p>
        </button>
      </div>

      {/* Active Booking Card */}
      {activeBooking && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">Upcoming Slot • {activeBooking.bookingId}</p>
              <p className="font-bold text-slate-900">
                Station {activeBooking.stationId} • {activeBooking.date} at {activeBooking.startTime}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/booking')}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl transition-colors"
          >
            Manage Booking
          </button>
        </div>
      )}

      {/* AI Recommendation Card */}
      {recommendation && (
        <div>
          <h2 className="text-sm font-bold text-gridwise-text-muted uppercase tracking-wider mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-gridwise-action animate-pulse" /> AI Recommendation
          </h2>

          <div className="glass-card premium-shadow-hover p-1 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-gridwise-action/30 via-transparent to-gridwise-action/10 pointer-events-none"></div>

            <div className="bg-white/60 backdrop-blur-2xl rounded-xl p-5 relative z-10 border border-white/40">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-gridwise-action" />
                <span className="font-bold text-gridwise-action tracking-wide">GRIDWISE AI</span>
              </div>

              <p className="text-gridwise-text text-lg font-medium leading-snug mb-5">
                {vehicle && vehicle.currentPercentage < 40
                  ? 'Your battery is getting low.'
                  : 'Smartest nearby charging option ready.'}
                <br />
                <span className="text-gridwise-text-muted">We found the optimal charger for your current location.</span>
              </p>

              <div className="bg-gridwise-bg border border-gridwise-border rounded-xl p-4 mb-5">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-gridwise-primary" />
                    <span className="font-bold text-gridwise-text truncate max-w-[240px]">{recommendation.station_name}</span>
                  </div>
                  <div className="bg-gridwise-primary/20 text-gridwise-primary text-xs font-bold px-2 py-1 rounded-md">
                    {recommendation.ai_match_score}% Match
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                  <div className="flex items-center gap-2 text-gridwise-text-muted">
                    <MapPin className="w-4 h-4 flex-shrink-0" />{' '}
                    <span className="truncate text-gridwise-text">{recommendation.distance_km} km away</span>
                  </div>
                  <div className="flex items-center gap-2 text-gridwise-text-muted">
                    <Clock className="w-4 h-4 flex-shrink-0" />{' '}
                    <span className="truncate text-gridwise-text">{recommendation.eta_minutes} min arrival</span>
                  </div>
                  <div className="flex items-center gap-2 text-gridwise-text-muted">
                    <Battery className="w-4 h-4 flex-shrink-0" />{' '}
                    <span className="truncate text-gridwise-text">Wait: {recommendation.predicted_wait_minutes} min</span>
                  </div>
                  <div className="flex items-center gap-2 text-gridwise-text-muted">
                    <IndianRupee className="w-4 h-4 flex-shrink-0" />{' '}
                    <span className="truncate text-gridwise-text">₹{recommendation.estimated_cost_per_kwh} / kWh</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate('/recommendations')}
                className="w-full py-3.5 bg-gridwise-action/10 hover:bg-gridwise-action/20 text-gridwise-action font-bold rounded-xl border border-gridwise-action/30 transition-all flex justify-center items-center gap-2"
              >
                View Recommendation <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Rescue CTA */}
      <div
        onClick={() => navigate('/rescue')}
        className="glass-card premium-shadow-hover border-2 border-gridwise-danger/30 p-4 cursor-pointer hover:bg-gridwise-danger/5 transition-all flex items-center justify-between group"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gridwise-danger/10 text-gridwise-danger rounded-lg">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-gridwise-danger group-hover:text-red-500 transition-colors">Battery Emergency?</h3>
            <p className="text-xs text-gridwise-text-muted">Request mobile rescue van</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-gridwise-text-muted group-hover:text-gridwise-danger transition-colors" />
      </div>

      {/* Add Vehicle Modal */}
      {showAddVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Link New Electric Vehicle</h3>
              <button onClick={() => setShowAddVehicle(false)} className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            {vehicleError && <p className="text-sm text-red-600 font-medium mb-3">{vehicleError}</p>}
            <form onSubmit={handleAddVehicle} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Brand</label>
                <input
                  required
                  value={newVehicleForm.brand}
                  onChange={(e) => setNewVehicleForm({ ...newVehicleForm, brand: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Model</label>
                <input
                  required
                  value={newVehicleForm.vehicleModel}
                  onChange={(e) => setNewVehicleForm({ ...newVehicleForm, vehicleModel: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Battery (kWh)</label>
                  <input
                    required
                    type="number"
                    step="0.5"
                    min="5"
                    value={newVehicleForm.batteryCapacityKwh}
                    onChange={(e) => setNewVehicleForm({ ...newVehicleForm, batteryCapacityKwh: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Current Charge (%)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    value={newVehicleForm.batteryPercentage}
                    onChange={(e) => setNewVehicleForm({ ...newVehicleForm, batteryPercentage: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={addingVehicle}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors"
              >
                {addingVehicle ? 'Saving...' : 'Save Vehicle'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
