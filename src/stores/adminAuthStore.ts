import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AdminUser } from '@/lib/types';
import { setAdminToken } from '@/lib/api';

interface AdminAuthState {
  admin: AdminUser | null;
  token: string | null;
  setAuth: (admin: AdminUser | null, token?: string | null) => void;
  logout: () => void;
}

export const useAdminAuthStore = create<AdminAuthState>()(
  persist(
    (set) => ({
      admin: null,
      token: null,
      setAuth: (admin, token) => {
        if (token !== undefined) {
          setAdminToken(token);
          set({ admin, token });
        } else {
          set({ admin });
        }
      },
      logout: () => {
        setAdminToken(null);
        set({ admin: null, token: null });
      },
    }),
    { name: 'bms-admin-auth' }
  )
);
