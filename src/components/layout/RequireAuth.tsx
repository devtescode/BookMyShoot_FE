import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useAdminAuthStore } from '@/stores/adminAuthStore';
import { getToken, getAdminToken } from '@/lib/api';
import { fetchCurrentUser } from '@/lib/authService';
import { fetchCurrentAdmin } from '@/lib/adminAuthService';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { ButtonLink } from '@/components/ui/Button';
import { Link } from '@tanstack/react-router';
import { Lock } from 'lucide-react';

/**
 * Gates content to signed-in customers only.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const customer = useAuthStore((s) => s.customer);
  const setAuth = useAuthStore((s) => s.setAuth);
  const logout = useAuthStore((s) => s.logout);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token = getToken();
      if (!token) {
        if (mounted) {
          logout();
          setReady(true);
        }
        return;
      }
      if (!customer) {
        const me = await fetchCurrentUser();
        if (!mounted) return;
        if (me) setAuth(me, token);
        else logout();
      }
      if (mounted) setReady(true);
    };
    init();
    return () => {
      mounted = false;
    };
  }, [customer, setAuth, logout]);

  if (!ready) return <Spinner />;
  if (!customer) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Please sign in"
          description="You need an account to view this page."
          action={<ButtonLink to="/signin">Sign In</ButtonLink>}
        />
      </div>
    );
  }
  return <>{children}</>;
}

export function RequireAdminAuth({ children }: { children: React.ReactNode }) {
  const admin = useAdminAuthStore((s) => s.admin);
  const setAuth = useAdminAuthStore((s) => s.setAuth);
  const logout = useAdminAuthStore((s) => s.logout);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token = getAdminToken();
      if (!token) {
        if (mounted) {
          logout();
          setReady(true);
        }
        return;
      }
      if (!admin) {
        const me = await fetchCurrentAdmin();
        if (!mounted) return;
        if (me) setAuth(me, token);
        else logout();
      }
      if (mounted) setReady(true);
    };
    init();
    return () => {
      mounted = false;
    };
  }, [admin, setAuth, logout]);

  if (!ready) return <Spinner />;
  if (!admin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Admin sign in required"
          description="This area is for the studio administrator only."
          action={
            <div className="flex gap-3">
              <ButtonLink to="/admin/signin">Admin Sign In</ButtonLink>
              <Link to="/admin/register" className="inline-flex items-center justify-center rounded-full border border-line bg-white px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-charcoal transition-colors hover:border-champagne-400">
                Admin Setup
              </Link>
            </div>
          }
        />
      </div>
    );
  }
  return <>{children}</>;
}

export function RequireGuest({ children }: { children: React.ReactNode }) {
  const customer = useAuthStore((s) => s.customer);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) return <Spinner />;
  if (customer) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <EmptyState
          title={`Welcome back, ${customer.first_name}`}
          description="You are already signed in."
          action={<ButtonLink to="/dashboard">Go to Dashboard</ButtonLink>}
        />
      </div>
    );
  }
  return <>{children}</>;
}

export function SignInPrompt({ message }: { message?: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6">
      <EmptyState
        icon={<Lock className="h-6 w-6" />}
        title="Sign in to continue"
        description={message ?? 'Create an account or sign in to complete your booking.'}
        action={
          <div className="flex gap-3">
            <ButtonLink to="/signin">Sign In</ButtonLink>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center rounded-full border border-line bg-white px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-charcoal transition-colors hover:border-champagne-400"
            >
              Create Account
            </Link>
          </div>
        }
      />
    </div>
  );
}
