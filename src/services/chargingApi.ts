import { api } from './api';

export const chargingApi = {
  getHistory: async () => {
    const response = await api.get('/charging-sessions');
    return response.data;
  },
  getActiveSession: async () => {
    const response = await api.get('/charging-sessions/active');
    return response.data;
  },
  startSession: async (payload: { stationId: string; chargerId?: string; vehicleId?: string }) => {
    const response = await api.post('/charging-sessions/start', payload);
    return response.data;
  },
  getSessionStatus: async (sessionId: string) => {
    const response = await api.get(`/charging-sessions/${sessionId}`);
    return response.data;
  },
  stopSession: async (sessionId: string) => {
    const response = await api.post(`/charging-sessions/${sessionId}/stop`);
    return response.data;
  },
};
