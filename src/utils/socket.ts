import { io, Socket } from 'socket.io-client';
import { useEffect, useState } from 'react';
import { resolveSocketOrigin } from './envUrl';

const SOCKET_URL = resolveSocketOrigin();

class SocketService {
  private socket: Socket | null = null;
  private currentStationId: string | null = null;
  private activeToken: string | null = null;

  connect() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('gridwise_token') : null;
    if (this.socket && this.activeToken !== token) {
      this.socket.disconnect();
      this.socket = null;
    }

    if (!this.socket) {
      this.activeToken = token;
      this.socket = io(SOCKET_URL, {
        withCredentials: true,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
        auth: token ? { token } : undefined,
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
      this.activeToken = null;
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
