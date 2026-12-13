import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import { stationApi } from '../../services/stationApi';
import { api } from '../../services/api';

interface ListChargerModalProps {
  onClose: () => void;
}

const ListChargerModal: React.FC<ListChargerModalProps> = ({ onClose }) => {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'Home',
    powerKw: '',
    address: '',
    connectorType: 'Type 2',
    pricePerKwh: '',
    amenities: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      let coords: [number, number] = [76.9558, 11.0168];
      try {
        const geoRes = await api.get('/geocoding/search', { params: { q: formData.address } });
        if (geoRes.data?.success && geoRes.data.data?.length > 0) {
          coords = [geoRes.data.data[0].lng, geoRes.data.data[0].lat];
        }
      } catch {}

      await stationApi.createStation({
        name: formData.name,
        type: formData.type,
        powerKw: Number(formData.powerKw),
        address: formData.address,
        location: {
          type: 'Point',
          coordinates: coords,
        },
        zone: 'Coimbatore',
        zoneType: 'Urban',
        connectorType: formData.connectorType,
        pricePerKwh: Number(formData.pricePerKwh),
      });
      setSubmitted(true);
    } catch (error: any) {
      console.error('Failed to create station:', error);
      setErrorMsg(error.response?.data?.message || 'Failed to list charger. Please check your inputs and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
        <div className="bg-white rounded-3xl shadow-xl w-full max-w-sm p-8 text-center animate-in fade-in zoom-in duration-200">
          <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-100">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Charger Listed!</h3>
          <p className="text-slate-500 mb-8 text-sm">
            Your charger is now published and discoverable on the Community Chargers map.
          </p>
          <button
            onClick={onClose}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200">
        <div className="sticky top-0 bg-white border-b border-slate-100 p-4 flex justify-between items-center z-10">
          <h2 className="text-xl font-bold text-slate-900">List Your Charger</h2>
          <button onClick={onClose} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs font-bold text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Charger Name</label>
            <input
              required
              name="name"
              value={formData.name}
              onChange={handleChange}
              type="text"
              placeholder="e.g. My Home EV Charger"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Charger Type</label>
              <select
                required
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="Home">Home</option>
                <option value="Apartment">Apartment</option>
                <option value="Workplace">Workplace</option>
                <option value="Business">Business</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Charging Power (kW)</label>
              <input
                required
                name="powerKw"
                value={formData.powerKw}
                onChange={handleChange}
                type="number"
                min="1"
                step="0.1"
                placeholder="e.g. 7.4"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Location / Address</label>
            <input
              required
              name="address"
              value={formData.address}
              onChange={handleChange}
              type="text"
              placeholder="Street, City, Postal Code"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Connector Type</label>
              <select
                required
                name="connectorType"
                value={formData.connectorType}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="Type 2">Type 2</option>
                <option value="CCS2">CCS2</option>
                <option value="CHAdeMO">CHAdeMO</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Price per kWh (₹)</label>
              <input
                required
                name="pricePerKwh"
                value={formData.pricePerKwh}
                onChange={handleChange}
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g. 12"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Amenities (comma separated)</label>
            <input
              name="amenities"
              value={formData.amenities}
              onChange={handleChange}
              type="text"
              placeholder="e.g. Parking, Wi-Fi, Restroom"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 mt-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md disabled:opacity-70"
          >
            {loading ? 'Submitting...' : 'Submit Charger'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ListChargerModal;
