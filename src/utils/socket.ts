import { io, Socket } from 'socket.io-client';
import { useEffect, useState } from 'react';

const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || RAW_API_URL.replace(/\/api\/?$/, '') || 'http://localhost:5000';

class SocketService {
  private socket: Socket | null = null;
  private currentStationId: string | null = null;

  connect() {
    if (!this.socket) {
      this.socket = io(SOCKET_URL, {
        withCredentials: true,
        transports: ['websocket', 'polling'],
      });

      this.socket.on('connect', () => {
        if (this.currentStationId) {
          this.subscribeToStation(this.currentStationId);
        }
      });

      this.socket.on('connect_error', (err) => {
        console.warn('Socket connection error:', err.message);
      });
    }
    return this.socket;
  }

  getSocket(): Socket {
    if (!this.socket) {
      return this.connect();
    }
    return this.socket;
  }

  subscribeToStation(stationId: string) {
    if (this.currentStationId && this.currentStationId !== stationId) {
      this.unsubscribeFromStation(this.currentStationId);
    }
    this.currentStationId = stationId;
    this.getSocket().emit('subscribe:station', stationId);
  }

  unsubscribeFromStation(stationId: string) {
    if (this.currentStationId === stationId) {
      this.currentStationId = null;
    }
    this.getSocket().emit('unsubscribe:station', stationId);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketService = new SocketService();

export const useSocket = () => {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const s = socketService.connect();
    setSocket(s);
    return () => {};
  }, []);

  return socket;
};
