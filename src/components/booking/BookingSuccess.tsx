import React, { useState, useEffect } from 'react';
import { Booking, BookingStation, ChargerConnector } from '../../types/booking';
import { CheckCircle, LayoutDashboard, Clock, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { queueApi } from '../../services/queueApi';

interface BookingSuccessProps {
  bookingId: string;
  booking: Booking;
  station: BookingStation;
  connector: ChargerConnector;
  dateLabel: string;
}

const BookingSuccess: React.FC<BookingSuccessProps> = ({ bookingId, booking, station }) => {
  const navigate = useNavigate();
  const [queueData, setQueueData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQueue = async () => {
      try {
        const res = await queueApi.getQueue(booking.stationId || 'CBE001');
        if (res.success) {
          setQueueData(res.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchQueue();
  }, [booking.stationId]);

  const waitMins = queueData?.estimatedWaitingTime ?? queueData?.estimated_wait_minutes ?? 0;

  return (
    <div className="max-w-md mx-auto flex flex-col items-center">
      <div className="mb-6 mt-4 relative">
        <div className="absolute inset-0 bg-green-500/20 blur-xl rounded-full"></div>
        <div className="w-16 h-16 bg-white shadow-sm rounded-full flex items-center justify-center border border-green-200/50 relative z-10">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
      </div>

      <h2 className="text-2xl font-black text-slate-900 mb-1">Booking Confirmed!</h2>
      <p className="text-slate-500 font-medium mb-6 text-center text-sm">
        Reference <strong className="text-slate-900">{bookingId}</strong> at {station?.name || booking.stationId}
      </p>

      <div className="w-full bg-white shadow-sm rounded-3xl p-6 border border-slate-200 mb-6">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 text-center">Live Station Queue</h3>

        {loading ? (
          <div className="flex justify-center p-6">
            <Loader2 className="w-6 h-6 animate-spin text-green-600" />
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <p className="text-sm font-bold text-slate-700 mb-2">
              Vehicles currently in queue: <span className="text-blue-600">{queueData?.queueLength ?? 0}</span>
            </p>
            <p className="text-xs text-slate-500 uppercase font-bold tracking-wider mt-2 mb-1">Estimated waiting time</p>
            <p className="text-3xl font-black text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-6 h-6 text-green-600" /> {waitMins} min
            </p>
            <div className="flex items-center gap-2 text-xs font-bold bg-green-50 text-green-700 px-3 py-1.5 rounded-full">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              Ready for arrival
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 w-full">
        <button
          onClick={() => navigate('/battery')}
          className="w-full flex items-center justify-center gap-2 py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-all shadow-md"
        >
          Go to Live Charging
        </button>
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full flex items-center justify-center gap-2 py-4 bg-white shadow-sm hover:bg-slate-50 text-slate-900 rounded-xl font-bold transition-colors border border-slate-200"
        >
          <LayoutDashboard className="w-5 h-5" /> Dashboard
        </button>
      </div>
    </div>
  );
};

export default BookingSuccess;
