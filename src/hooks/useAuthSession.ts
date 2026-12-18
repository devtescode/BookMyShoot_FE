import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { fetchCurrentUser } from '@/lib/authService';
import { getToken } from '@/lib/api';

export function useAuthSession() {
  const { customer, setAuth, logout } = useAuthStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const token = getToken();
      if (!token) {
        if (mounted) {
          logout();
          setReady(true);
        }
        return;
      }

      const me = await fetchCurrentUser();
      if (!mounted) return;

      if (me) {
        setAuth(me, token);
      } else {
        logout();
      }
      setReady(true);
    };

    load();

    return () => {
      mounted = false;
    };
  }, [setAuth, logout]);

  return { customer, isAuthenticated: Boolean(customer), ready };
}
