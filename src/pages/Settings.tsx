import React, { useState, useEffect } from 'react';
import { User, Bell, Shield, Save, CheckCircle2, Sliders, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import { api } from '../services/api';

const Settings: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    location: user?.location || '',
    evModel: user?.evModel || '',
  });

  const [prefs, setPrefs] = useState({
    bookingNotifications: true,
    queueNotifications: true,
    chargingNotifications: true,
    incidentNotifications: true,
    maintenanceNotifications: true,
  });

  useEffect(() => {
    const loadProfileAndPrefs = async () => {
      try {
        const meRes = await authApi.getMe();
        const u = meRes?.user || user;
        if (u) {
          setProfileForm({
            name: u.name || '',
            email: u.email || '',
            phone: u.phone || '',
            location: u.location || '',
            evModel: u.evModel || '',
          });
        }
      } catch {}

      try {
        const prefRes = await api.get('/notifications/preferences');
        if (prefRes.data?.success && prefRes.data.preferences) {
          setPrefs((prev) => ({ ...prev, ...prefRes.data.preferences }));
        }
      } catch {}
    };
    loadProfileAndPrefs();
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const payload: Record<string, string> = {
        phone: profileForm.phone,
        location: profileForm.location,
        evModel: profileForm.evModel,
      };
      if (profileForm.name.trim().length >= 2) {
        payload.name = profileForm.name.trim();
      }
      await authApi.updateProfile(payload);
      await api.put('/notifications/preferences', { preferences: prefs });
      await refreshProfile();
      setToastMsg('Settings saved to your account.');
      setTimeout(() => setToastMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  return (
    <div className="max-w-5xl mx-auto min-h-[calc(100vh-64px)] pb-20 relative">
      {toastMsg && (
        <div className="fixed top-8 left-1/2 transform -translate-x-1/2 bg-white border border-green-300 text-slate-900 text-sm font-bold px-6 py-4 rounded-xl shadow-lg z-50 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-green-600" /> {toastMsg}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sliders className="w-8 h-8 text-green-600" />
            Settings
          </h1>
          <p className="text-slate-500 font-medium mt-1">Manage your GridWise account profile and preferences.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center justify-center gap-2 px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold uppercase tracking-wider transition-all shadow-md disabled:opacity-50"
        >
          <Save className="h-5 w-5" />
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm font-bold text-red-700">
          <AlertCircle className="w-4 h-4" /> {errorMsg}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-64 flex-shrink-0">
          <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-2 flex lg:flex-col gap-1 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all text-sm whitespace-nowrap ${
                    isActive
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-green-600' : 'text-slate-500'}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1">
          <div className="bg-white shadow-sm border border-slate-200 rounded-3xl p-8">
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" /> Profile Information
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-green-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                    <input
                      type="email"
                      disabled
                      value={profileForm.email}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-slate-500 font-medium cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Phone Number</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-green-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Primary City</label>
                    <input
                      type="text"
                      value={profileForm.location}
                      onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                      placeholder="Coimbatore"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-green-500 font-medium"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Primary EV Model</label>
                    <input
                      type="text"
                      value={profileForm.evModel}
                      onChange={(e) => setProfileForm({ ...profileForm, evModel: e.target.value })}
                      placeholder="e.g. Tata Nexon EV"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-green-500 font-medium"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-500" /> Notification Preferences
                </h2>
                <div className="space-y-4">
                  {[
                    { key: 'bookingNotifications', title: 'Booking Confirmations & Reminders', desc: 'Receive alerts for upcoming slot reservations and cancellations.' },
                    { key: 'queueNotifications', title: 'Queue Position Updates', desc: 'Get notified when your turn is next at busy hubs.' },
                    { key: 'chargingNotifications', title: 'Charging Complete Alerts', desc: 'Get notified when your vehicle reaches target charge.' },
                    { key: 'incidentNotifications', title: 'Station Incident Reroutes', desc: 'Automatic alerts if your reserved charger goes offline.' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl bg-slate-50/50">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{item.title}</p>
                        <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={(prefs as any)[item.key]}
                        onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                        className="h-5 w-5 accent-green-600 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <h2 className="text-xl font-black text-slate-900 mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-600" /> Account Security
                </h2>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <p className="text-sm font-bold text-slate-900">Role: {user?.role}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Your session is secured with bcrypt password hashing and signed JWT authentication.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
