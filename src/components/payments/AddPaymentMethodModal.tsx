import React, { useState } from 'react';
import { X, Smartphone, CreditCard, Landmark, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';

interface AddPaymentMethodModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const AddPaymentMethodModal: React.FC<AddPaymentMethodModalProps> = ({ onClose, onSuccess }) => {
  const [selectedType, setSelectedType] = useState<'UPI' | 'Card' | 'Net Banking' | null>(null);
  const [label, setLabel] = useState('');
  const [details, setDetails] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType || !details.trim()) return;
    setSaving(true);
    try {
      await api.post('/wallet/methods', {
        type: selectedType,
        label: label.trim() || selectedType,
        maskedDetails: details.trim(),
      });
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-slate-50 border-b border-slate-100 p-4 flex justify-between items-center">
          <h2 className="font-bold text-slate-900">Add Payment Method</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="bg-blue-50 border border-blue-200 p-3 rounded-xl mb-6 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-blue-800 leading-snug">
              Use masked/test details only. No raw card numbers or PINs are stored.
            </p>
          </div>

          {!selectedType ? (
            <div className="space-y-3">
              <button
                onClick={() => {
                  setSelectedType('UPI');
                  setLabel('UPI ID');
                }}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-purple-600" />
                  <span className="font-bold text-slate-900">UPI</span>
                </div>
              </button>
              <button
                onClick={() => {
                  setSelectedType('Card');
                  setLabel('Debit / Credit Card');
                }}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <span className="font-bold text-slate-900">Debit / Credit Card</span>
                </div>
              </button>
              <button
                onClick={() => {
                  setSelectedType('Net Banking');
                  setLabel('Net Banking');
                }}
                className="w-full flex items-center justify-between p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Landmark className="w-5 h-5 text-slate-600" />
                  <span className="font-bold text-slate-900">Net Banking</span>
                </div>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Method Label</label>
                <input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-medium"
                  placeholder="e.g. HDFC Visa or GPay"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  {selectedType === 'UPI' ? 'UPI Handle' : selectedType === 'Card' ? 'Last 4 Digits' : 'Bank Name'}
                </label>
                <input
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-medium"
                  placeholder={selectedType === 'UPI' ? 'name@okaxis' : selectedType === 'Card' ? '•••• 4242' : 'HDFC Bank'}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedType(null)}
                  className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
                >
                  {saving ? 'Saving...' : 'Save Method'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddPaymentMethodModal;
