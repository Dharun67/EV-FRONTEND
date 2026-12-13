import React, { useState, useEffect } from 'react';
import {
  Wallet,
  IndianRupee,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  History,
  Plus,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';
import AddMoneyModal from '../components/payments/AddMoneyModal';
import AddPaymentMethodModal from '../components/payments/AddPaymentMethodModal';
import Toast from '../components/shared/Toast';
import { PaymentMethod } from '../types/payment';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../utils/socket';

const Payments: React.FC = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const [balance, setBalance] = useState(0);
  const [rewardCredits, setRewardCredits] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [showAddMethod, setShowAddMethod] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchWallet = async () => {
    try {
      const [balRes, txnRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/transactions'),
      ]);
      if (balRes.data.success) {
        setBalance(balRes.data.data.balance ?? 0);
        setRewardCredits(balRes.data.data.reward_credits ?? 0);
        const methods = (balRes.data.data.paymentMethods || []).map((m: any) => ({
          id: m.methodId || m.id,
          type: m.type,
          label: m.label,
          maskedDetails: m.maskedDetails,
          isDefault: m.isDefault,
        }));
        setPaymentMethods(methods);
      }
      if (txnRes.data.success) {
        setTransactions(txnRes.data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchWallet();
  }, [user?._id]);

  useEffect(() => {
    if (!socket) return;
    const onWalletUpdated = () => fetchWallet();
    socket.on('wallet:updated', onWalletUpdated);
    return () => {
      socket.off('wallet:updated', onWalletUpdated);
    };
  }, [socket]);

  const handleTopupSuccess = async (amount: number, methodId: string) => {
    try {
      const chosen = paymentMethods.find((m) => m.id === methodId);
      const methodType = chosen?.type === 'Card' ? 'CARD' : 'UPI';
      await api.post('/wallet/topup', {
        amount,
        method: methodType,
        idempotencyKey: crypto.randomUUID(),
      });
      await fetchWallet();
      setToast({ message: `₹${amount.toLocaleString()} added to your GridWise Wallet!`, type: 'success' });
    } catch (e: any) {
      setToast({ message: e.response?.data?.message || 'Top-up failed', type: 'error' });
    }
  };

  const handleMethodAdded = async () => {
    await fetchWallet();
    setToast({ message: 'Payment method saved successfully.', type: 'success' });
  };

  return (
    <div className="max-w-4xl mx-auto min-h-[calc(100vh-64px)] pb-20">
      {showAddMoney && (
        <AddMoneyModal
          onClose={() => setShowAddMoney(false)}
          onSuccess={handleTopupSuccess}
          savedMethods={
            paymentMethods.length > 0
              ? paymentMethods
              : [{ id: 'default-upi', type: 'UPI', label: 'Google Pay / UPI', maskedDetails: 'user@okaxis', isDefault: true }]
          }
        />
      )}

      {showAddMethod && (
        <AddPaymentMethodModal onClose={() => setShowAddMethod(false)} onSuccess={handleMethodAdded} />
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Wallet className="w-8 h-8 text-green-600" />
            Wallet & Payments
          </h1>
          <p className="text-slate-500 font-medium mt-1">Manage your EV charging balance and transaction history.</p>
        </div>
      </div>

      {/* Hero Card */}
      <div className="bg-white shadow-sm rounded-3xl p-8 border border-green-200 relative overflow-hidden mb-8">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">Available Balance</p>
            <h2 className="text-5xl font-black text-slate-900 flex items-center">
              <IndianRupee className="w-9 h-9 mr-1" />
              {balance.toFixed(2)}
            </h2>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-blue-700">Auto-Pay Enabled</span>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                {rewardCredits} Reward Credits
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full md:w-auto">
            <button
              onClick={() => setShowAddMoney(true)}
              className="flex items-center justify-center gap-2 px-8 py-4 bg-green-600 text-white font-black uppercase tracking-widest rounded-xl hover:bg-green-700 transition-colors shadow-md"
            >
              <Plus className="w-5 h-5" /> Add Money
            </button>
            <button
              onClick={() => setShowAddMethod(true)}
              className="flex items-center justify-center gap-2 px-8 py-4 bg-white border border-slate-200 text-slate-900 font-bold uppercase tracking-widest rounded-xl hover:bg-slate-50 transition-colors"
            >
              <CreditCard className="w-5 h-5 text-slate-500" /> Payment Methods ({paymentMethods.length})
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6">
        <History className="w-5 h-5 text-slate-500" />
        <h3 className="text-xl font-bold text-slate-900">Recent Transactions</h3>
      </div>

      {loading ? (
        <div className="flex justify-center p-8">
          <Zap className="w-8 h-8 animate-pulse text-green-600" />
        </div>
      ) : (
        <div className="space-y-4">
          {transactions.length === 0 ? (
            <div className="bg-white shadow-sm p-8 text-center border border-slate-200 rounded-2xl">
              <p className="text-slate-500 font-medium">No transactions yet. Top up your wallet to get started.</p>
            </div>
          ) : (
            transactions.map((txn, idx) => (
              <div
                key={txn.id || idx}
                className="bg-white shadow-sm p-5 rounded-2xl border border-slate-200 flex items-center justify-between hover:border-green-300 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      txn.amount < 0 ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'
                    }`}
                  >
                    {txn.amount < 0 ? (
                      <ArrowUpRight className="w-6 h-6 text-red-500" />
                    ) : (
                      <ArrowDownLeft className="w-6 h-6 text-green-600" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{txn.description}</h4>
                    <p className="text-xs font-medium text-slate-500 mt-1">
                      {new Date(txn.date).toLocaleString()} • {txn.id}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-black text-lg ${txn.amount < 0 ? 'text-slate-900' : 'text-green-600'}`}>
                    {txn.amount > 0 ? '+' : '-'}₹{Math.abs(txn.amount).toFixed(2)}
                  </p>
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mt-1">{txn.status}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default Payments;
