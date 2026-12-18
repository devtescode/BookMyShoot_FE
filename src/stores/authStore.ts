import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Customer } from '@/lib/types';
import { setToken as persistToken } from '@/lib/api';

interface AuthState {
  customer: Customer | null;
  token: string | null;
  setAuth: (customer: Customer | null, token?: string | null) => void;
  setCustomer: (c: Customer | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      customer: null,
      token: null,
      setAuth: (customer, token) => {
        if (token !== undefined) {
          persistToken(token);
          set({ customer, token });
        } else {
          set({ customer });
        }
      },
      setCustomer: (customer) => set({ customer }),
      logout: () => {
        persistToken(null);
        set({ customer: null, token: null });
      },
    }),
    { name: 'bms-auth' }
  )
);
