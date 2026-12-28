import { io, type Socket } from 'socket.io-client';
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL, getAdminToken, getToken } from '@/lib/api';
import type { SpecialRequestMessage } from '@/lib/types';

function socketOrigin(): string {
  return API_BASE_URL.replace(/\/api\/?$/, '') || 'http://localhost:5000';
}

type Listener = (payload: any) => void;

class ManagedSocket {
  private socket: Socket | null = null;
  private tokenKey: 'admin' | 'customer';
  private listeners = new Map<string, Set<Listener>>();
  private rooms = new Map<string, number>();

  constructor(tokenKey: 'admin' | 'customer') {
    this.tokenKey = tokenKey;
  }

  private getToken() {
    return this.tokenKey === 'admin' ? getAdminToken() : getToken();
  }

  private joinTrackedRooms() {
    if (!this.socket) return;
    for (const room of this.rooms.keys()) {
      if (room.startsWith('request:')) {
        this.socket.emit('special-request:join', room.slice('request:'.length), () => {});
      }
    }
  }

  private ensure() {
    const token = this.getToken();
    if (!token) {
      this.disconnect();
      return null;
    }
    if (!this.socket) {
      const socket = io(socketOrigin(), {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });
      socket.on('connect', () => {
        this.joinTrackedRooms();
      });
      for (const [event, set] of this.listeners.entries()) {
        socket.on(event, (payload: unknown) => {
          set.forEach((fn) => fn(payload));
        });
      }
      this.socket = socket;
    } else {
      const currentAuth = (this.socket.auth || {}) as { token?: string };
      if (currentAuth.token !== token) {
        this.socket.auth = { token };
        this.socket.disconnect();
        this.socket.connect();
      } else if (!this.socket.connected) {
        this.socket.connect();
      }
    }
    return this.socket;
  }

  private disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on<T = unknown>(event: string, handler: (payload: T) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
      this.socket?.on(event, (payload: unknown) => {
        this.listeners.get(event)?.forEach((fn) => fn(payload));
      });
    }
    const set = this.listeners.get(event)!;
    const wrapped = handler as Listener;
    set.add(wrapped);
    this.ensure();

    return () => {
      set.delete(wrapped);
      if (set.size === 0) this.listeners.delete(event);
      if (this.listeners.size === 0 && this.rooms.size === 0) this.disconnect();
    };
  }

  joinRequest(requestId: string) {
    if (!requestId) return;
    const key = `request:${requestId}`;
    this.rooms.set(key, (this.rooms.get(key) ?? 0) + 1);
    const sock = this.ensure();
    sock?.emit('special-request:join', requestId, () => {});
  }

  leaveRequest(requestId: string) {
    if (!requestId) return;
    const key = `request:${requestId}`;
    const next = (this.rooms.get(key) ?? 0) - 1;
    if (next <= 0) {
      this.rooms.delete(key);
      this.socket?.emit('special-request:leave', requestId);
      if (this.listeners.size === 0 && this.rooms.size === 0) this.disconnect();
    } else {
      this.rooms.set(key, next);
    }
  }
}

const adminBus = new ManagedSocket('admin');
const customerBus = new ManagedSocket('customer');

export function getAdminSocketBus() {
  return adminBus;
}

export function getCustomerSocketBus() {
  return customerBus;
}

function upsertMessageInCaches(qc: ReturnType<typeof useQueryClient>, msg: SpecialRequestMessage, requestId: string) {
  const keys = [
    ['special-request-messages', requestId],
    ['admin-special-request-messages', requestId],
  ];
  for (const queryKey of keys) {
    qc.setQueryData<SpecialRequestMessage[]>(queryKey, (old) => {
      if (!old) return [msg];
      if (old.some((m) => m.id === msg.id)) return old;
      const filtered = old.filter((m) => !(m.id.startsWith('temp-') && m.message === msg.message));
      return [...filtered, msg].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    });
  }
}

export function useAdminRealtime() {
  const qc = useQueryClient();
  useEffect(() => {
    const bus = getAdminSocketBus();
    const unsubscribers = [
      bus.on<{ requestId: string; message: SpecialRequestMessage }>('special-request:message:new', (data) => {
        if (!data?.requestId || !data?.message) return;
        upsertMessageInCaches(qc, data.message, data.requestId);
        void qc.invalidateQueries({ queryKey: ['admin-special-request-unread-summary'] });
        void qc.invalidateQueries({ queryKey: ['admin-special-request-messages', data.requestId] });
      }),
      bus.on<{ requestId: string }>('special-request:message:read', (data) => {
        if (!data?.requestId) return;
        void qc.invalidateQueries({ queryKey: ['admin-special-request-messages', data.requestId] });
      }),
      bus.on('admin:notifications:changed', () => {
        void qc.invalidateQueries({ queryKey: ['admin-inbox-notifications'] });
        void qc.invalidateQueries({ queryKey: ['admin-inbox-unread'] });
      }),
    ];
    return () => unsubscribers.forEach((fn) => fn());
  }, [qc]);
}

export function useCustomerRealtime(customerId?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!customerId) return;
    const bus = getCustomerSocketBus();
    const unsubscribers = [
      bus.on<{ requestId: string; message: SpecialRequestMessage }>('special-request:message:new', (data) => {
        if (!data?.requestId || !data?.message) return;
        upsertMessageInCaches(qc, data.message, data.requestId);
        void qc.invalidateQueries({ queryKey: ['special-request-unread-summary', customerId] });
        void qc.invalidateQueries({ queryKey: ['special-request-messages', data.requestId] });
      }),
      bus.on<{ requestId: string }>('special-request:message:read', (data) => {
        if (!data?.requestId) return;
        void qc.invalidateQueries({ queryKey: ['special-request-messages', data.requestId] });
      }),
      bus.on('customer:notifications:changed', () => {
        void qc.invalidateQueries({ queryKey: ['customer-notifications', customerId] });
      }),
      bus.on('customer:notification', () => {
        void qc.invalidateQueries({ queryKey: ['customer-notifications', customerId] });
      }),
    ];
    return () => unsubscribers.forEach((fn) => fn());
  }, [qc, customerId]);
}
