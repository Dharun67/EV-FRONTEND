import React, { useEffect, useState } from 'react';
import { AlertTriangle, MapPin, Loader2 } from 'lucide-react';
import { getApi, postApi } from '../../utils/api';
import { socketService } from '../../utils/socket';

interface ActiveBookingMonitorProps {
  bookingId: string;
}

const ActiveBookingMonitor: React.FC<ActiveBookingMonitorProps> = ({ bookingId }) => {
  const [booking, setBooking] = useState<any>(null);
  const [liveQueue, setLiveQueue] = useState<number>(0);
  const [alternative, setAlternative] = useState<any>(null);
  const [rebooking, setRebooking] = useState(false);
  const [incidentData, setIncidentData] = useState<any>(null);

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const bookings = await getApi<any[]>('bookings');
        const list = Array.isArray(bookings) ? bookings : (bookings as any)?.data || [];
        const active = list.find((b: any) => b.bookingId === bookingId);
        if (active) setBooking(active);
      } catch {}
    };
    fetchBooking();
  }, [bookingId]);

  useEffect(() => {
    if (booking?.stationId && booking?.status === 'CONFIRMED') {
      const socket = socketService.getSocket();
      socket.emit('subscribe:station', booking.stationId);

      const handleUpdate = (data: any) => {
        if (data.stationId === booking.stationId) {
          setLiveQueue(data.queueLength);
          if (data.queueLength >= 5 && !alternative) {
            findAlternative();
          }
        }
      };

      socket.on('queue:updated', handleUpdate);
      socket.on('incident:user-reroute', (data: any) => {
        if (data.affectedChargerId === booking.chargerId || data.affectedStationId === booking.stationId) {
          setIncidentData(data);
        }
      });

      return () => {
        socket.off('queue:updated', handleUpdate);
        socket.off('incident:user-reroute');
        socket.emit('unsubscribe:station', booking.stationId);
      };
    }
  }, [booking, alternative]);

  const findAlternative = async () => {
    if (!booking?.stationId) return;
    try {
      const alts = await getApi<any[]>(`bookings/${booking.stationId}/alternatives`);
      const list = Array.isArray(alts) ? alts : (alts as any)?.data || [];
      if (list.length > 0) setAlternative(list[0]);
    } catch {}
  };

  const handleRebook = async () => {
    setRebooking(true);
    try {
      await postApi<any>(`/bookings/${booking.bookingId}/rebook`, {});
      setBooking({ ...booking, status: 'CANCELLED' });
    } catch (e) {
      console.error('Auto-rebooking failed.', e);
    } finally {
      setRebooking(false);
    }
  };

  if (!booking || booking.status !== 'CONFIRMED') {
    return null;
  }

  if (incidentData) {
    return (
      <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-xl mb-8">
        <div className="flex flex-col md:flex-row gap-6 items-center">
          <div className="flex-1 flex items-center gap-3">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-red-700 tracking-tight">Critical Incident Detected</h3>
              <p className="text-red-600 font-medium text-sm">{incidentData.issue}. Your booked charger is OFFLINE.</p>
            </div>
          </div>

          <div className="flex-1 bg-white rounded-xl p-4 border border-red-100 w-full">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Recommended Alternative</p>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span className="font-bold text-slate-900">{incidentData.alternativeStation?.name || 'Nearby Hub'}</span>
            </div>
          </div>

          <button
            onClick={handleRebook}
            disabled={rebooking}
            className="w-full md:w-auto px-6 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
          >
            {rebooking ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Auto-Rebook Now'}
          </button>
        </div>
      </div>
    );
  }

  if (liveQueue < 5 || !alternative) {
    return null;
  }

  return (
    <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-xl mb-8">
      <div className="flex flex-col md:flex-row gap-6 items-center">
        <div className="flex-1 flex items-center gap-3">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-red-700 tracking-tight">High Congestion Alert</h3>
            <p className="text-red-600 font-medium text-sm">
              The live queue at your booked station just spiked to <span className="font-bold">{liveQueue} vehicles</span>.
            </p>
          </div>
        </div>
        <button
          onClick={handleRebook}
          disabled={rebooking}
          className="w-full md:w-auto px-6 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
        >
          {rebooking ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Auto-Rebook Now'}
        </button>
      </div>
    </div>
  );
};

export default ActiveBookingMonitor;
