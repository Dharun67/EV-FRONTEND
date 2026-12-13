import React, { useState, useEffect } from 'react';
import PageHeader from '../components/shared/PageHeader';
import FleetKpis from '../components/fleet/FleetKpis';
import FleetTable from '../components/fleet/FleetTable';
import FleetDetailsModal from '../components/fleet/FleetDetailsModal';
import { FleetAnalytics, FleetAlertsWidget, AIFleetInsight } from '../components/fleet/FleetAnalytics';
import { getApi } from '../utils/api';
import { Download } from 'lucide-react';

const FleetManagement: React.FC = () => {
  const [selectedVehicle, setSelectedVehicle] = useState<any | null>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [fleetAlerts, setFleetAlerts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vehiclesRes, incidentsRes] = await Promise.all([
          getApi<any>('fleet?limit=50').catch(() => []),
          getApi<any>('incidents?limit=10').catch(() => []),
        ]);
        const list = Array.isArray(vehiclesRes) ? vehiclesRes : vehiclesRes?.data || [];
        const mapped = list.map((v: any, i: number) => ({
          id: v.vehicleId || v._id || `FLT-${1000 + i}`,
          licensePlate: v.vehicleId || `EV-${1000 + i}`,
          make: v.brand || 'EV',
          model: v.vehicleModel || v.model || 'Standard',
          batteryCapacity: v.batteryCapacityKwh || 60,
          currentBattery: v.batteryPercentage ?? 75,
          status: v.status || 'Active',
          driverName: v.driverName || `Operator ${i + 1}`,
          assignedRoute: v.assignedRoute || 'Coimbatore Metro',
          lastCharged: v.updatedAt || v.createdAt || new Date().toISOString(),
        }));
        setVehicles(mapped);
        const incList = Array.isArray(incidentsRes) ? incidentsRes : incidentsRes?.data || [];
        setFleetAlerts(incList);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleExport = () => {
    const csv = [
      ['ID', 'Make', 'Model', 'Capacity (kWh)', 'Battery (%)', 'Status'].join(','),
      ...vehicles.map((v) => [v.id, v.make, `"${v.model}"`, v.batteryCapacity, v.currentBattery, v.status].join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gridwise-fleet-vehicles.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center font-semibold text-slate-500">Loading Fleet Data...</div>;
  }

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="Fleet Charging Management"
        subtitle="Monitor fleet vehicles, charging demand and energy consumption."
        actions={
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-bold text-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Fleet Data
          </button>
        }
      />

      <FleetKpis />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-1">
          <FleetAnalytics />
        </div>
        <div className="lg:col-span-1">
          <FleetAlertsWidget alerts={fleetAlerts} />
        </div>
        <div className="lg:col-span-1">
          <AIFleetInsight />
        </div>
      </div>

      <div className="grid grid-cols-1 mb-6">
        <FleetTable vehicles={vehicles} onViewDetails={setSelectedVehicle} />
      </div>

      <FleetDetailsModal
        isOpen={!!selectedVehicle}
        onClose={() => setSelectedVehicle(null)}
        vehicle={selectedVehicle}
      />
    </div>
  );
};

export default FleetManagement;
