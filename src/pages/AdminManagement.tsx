import React, { useState, useEffect, useMemo } from 'react';
import { Users, MapPin, Search, Trash2, User, Shield, X } from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { getApi, postApi, deleteApi } from '../utils/api';
import PageHeader from '../components/shared/PageHeader';

const AdminManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'stations'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newUserForm, setNewUserForm] = useState({ name: '', email: '', password: '', role: 'USER' });
  const [newStationForm, setNewStationForm] = useState({
    name: '',
    address: '',
    city: 'Coimbatore',
    powerCapacityKw: 60,
    pricePerKwh: 18,
    lat: 11.0168,
    lng: 76.9558,
  });

  const fetchData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (activeTab === 'users') {
        const res = await adminApi.getUsers();
        if (res.success) setUsers(res.users || []);
      } else {
        const res = await getApi<any>('stations?limit=100');
        const list = Array.isArray(res) ? res : res?.data || [];
        setStations(list);
      }
    } catch (error: any) {
      setErrorMsg(error.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await adminApi.changeUserRole(userId, newRole.toUpperCase());
      await fetchData();
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || 'Failed to update role');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await adminApi.deleteUser(userId);
      await fetchData();
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleDeleteStation = async (stationId: string) => {
    try {
      await deleteApi(`/stations/${stationId}`);
      await fetchData();
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to delete station');
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      if (activeTab === 'users') {
        await adminApi.createUser(newUserForm);
        setNewUserForm({ name: '', email: '', password: '', role: 'USER' });
      } else {
        await postApi('/stations', {
          name: newStationForm.name,
          address: newStationForm.address,
          city: newStationForm.city,
          zone: newStationForm.city,
          powerCapacityKw: Number(newStationForm.powerCapacityKw),
          pricePerKwh: Number(newStationForm.pricePerKwh),
          location: {
            type: 'Point',
            coordinates: [Number(newStationForm.lng), Number(newStationForm.lat)],
          },
        });
        setNewStationForm({
          name: '',
          address: '',
          city: 'Coimbatore',
          powerCapacityKw: 60,
          pricePerKwh: 18,
          lat: 11.0168,
          lng: 76.9558,
        });
      }
      setShowCreateModal(false);
      await fetchData();
    } catch (e: any) {
      setErrorMsg(e.response?.data?.message || e.message || 'Failed to create record');
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return users.filter(
      (u) => !q || (u.name && u.name.toLowerCase().includes(q)) || (u.email && u.email.toLowerCase().includes(q))
    );
  }, [users, searchTerm]);

  const filteredStations = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return stations.filter(
      (s) =>
        !q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.stationId && s.stationId.toLowerCase().includes(q)) ||
        (s.address && s.address.toLowerCase().includes(q))
    );
  }, [stations, searchTerm]);

  return (
    <div className="max-w-[1600px] mx-auto min-h-full flex flex-col pb-12 animate-in fade-in duration-500">
      <PageHeader title="Admin Management" subtitle="Manage users, roles, and CPO station infrastructure." />

      {errorMsg && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-bold rounded-xl">
          {errorMsg}
        </div>
      )}

      <div className="flex bg-white rounded-xl border border-slate-200 p-1 mb-8 w-fit shadow-sm">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
            activeTab === 'users' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" /> User Management
        </button>
        <button
          onClick={() => setActiveTab('stations')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm transition-all ${
            activeTab === 'stations' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <MapPin className="w-4 h-4" /> Station Management
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between items-center bg-slate-50">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="w-full bg-white border border-slate-300 text-slate-700 text-sm rounded-xl pl-9 pr-4 py-2 font-medium focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold text-sm transition-colors shadow-sm"
          >
            + Add New {activeTab === 'users' ? 'User' : 'Station'}
          </button>
        </div>

        <div className="flex-1 overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center h-64 text-slate-500 font-bold">Loading...</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider font-bold">
                  {activeTab === 'users' ? (
                    <>
                      <th className="p-4 pl-6">User</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Role</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Joined</th>
                      <th className="p-4 text-right pr-6">Actions</th>
                    </>
                  ) : (
                    <>
                      <th className="p-4 pl-6">Station ID</th>
                      <th className="p-4">Name</th>
                      <th className="p-4">Location</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Power</th>
                      <th className="p-4 text-right pr-6">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeTab === 'users' &&
                  filteredUsers.map((user) => (
                    <tr key={user._id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              user.role?.toUpperCase() === 'ADMIN'
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {user.role?.toUpperCase() === 'ADMIN' ? <Shield className="w-4 h-4" /> : <User className="w-4 h-4" />}
                          </div>
                          <span className="font-bold text-slate-900">{user.name || 'Unknown User'}</span>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-slate-600 font-medium">{user.email}</td>
                      <td className="p-4">
                        <select
                          value={user.role?.toUpperCase() || 'USER'}
                          onChange={(e) => handleRoleChange(user._id, e.target.value)}
                          className={`text-xs font-bold px-2 py-1 rounded-md border ${
                            user.role?.toUpperCase() === 'ADMIN'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <span className="bg-green-50 text-green-700 border border-green-200 text-xs px-2 py-1 rounded font-bold uppercase tracking-wider">
                          {user.status || 'ACTIVE'}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-500 font-medium">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <button
                          onClick={() => handleDeleteUser(user._id)}
                          title="Delete User"
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}

                {activeTab === 'stations' &&
                  filteredStations.map((station) => (
                    <tr key={station._id || station.stationId} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 pl-6 font-bold text-slate-900 text-sm">{station.stationId}</td>
                      <td className="p-4 text-sm text-slate-700 font-bold">{station.name}</td>
                      <td className="p-4 text-sm text-slate-500 font-medium">{station.address}</td>
                      <td className="p-4">
                        <span
                          className={`text-xs px-2 py-1 rounded font-bold uppercase tracking-wider border ${
                            station.status === 'Operational'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {station.status}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-700 font-bold">{station.powerCapacityKw} kW</td>
                      <td className="p-4 pr-6 text-right">
                        <button
                          onClick={() => handleDeleteStation(station.stationId)}
                          title="Delete Station"
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900">Add New {activeTab === 'users' ? 'User' : 'Station'}</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {activeTab === 'users' ? (
                <>
                  <input
                    required
                    placeholder="Full Name"
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    required
                    type="password"
                    minLength={6}
                    placeholder="Password (min 6 chars)"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </>
              ) : (
                <>
                  <input
                    required
                    placeholder="Station Name"
                    value={newStationForm.name}
                    onChange={(e) => setNewStationForm({ ...newStationForm, name: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    required
                    placeholder="Address"
                    value={newStationForm.address}
                    onChange={(e) => setNewStationForm({ ...newStationForm, address: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      type="number"
                      placeholder="Power (kW)"
                      value={newStationForm.powerCapacityKw}
                      onChange={(e) => setNewStationForm({ ...newStationForm, powerCapacityKw: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                    />
                    <input
                      required
                      type="number"
                      placeholder="Price (₹/kWh)"
                      value={newStationForm.pricePerKwh}
                      onChange={(e) => setNewStationForm({ ...newStationForm, pricePerKwh: Number(e.target.value) })}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </>
              )}
              <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl">
                Create {activeTab === 'users' ? 'User' : 'Station'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminManagement;
