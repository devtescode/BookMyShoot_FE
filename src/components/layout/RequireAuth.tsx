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

function AuthLoadingState({ label = 'Preparing your studio' }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-cream px-6 py-16 text-espresso">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-terracotta">BookMyShoot</p>
        <div className="mt-5 h-px w-10 bg-terracotta/60" aria-hidden="true" />
        <p className="mt-6 font-display text-3xl font-semibold tracking-tight text-espresso">{label}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">Just a moment while we confirm your account.</p>
        <div className="mt-8">
          <Spinner className="py-0" />
        </div>
      </div>
    </div>
  );
}

function AuthPromptShell({
  eyebrow,
  title,
  description,
  icon,
  action,
  footnote,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  footnote?: string;
}) {
  return (
    <div className="relative flex min-h-[68vh] items-center justify-center overflow-hidden bg-cream px-4 py-16 text-espresso sm:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(168,72,44,0.08),transparent_55%)]" aria-hidden="true" />
      <div className="relative w-full max-w-lg">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-terracotta">{eyebrow}</p>
          <div className="mx-auto mt-4 h-px w-10 bg-terracotta/60" aria-hidden="true" />
        </div>
        <EmptyState icon={icon} title={title} description={description} action={action} />
        {footnote ? (
          <p className="mt-6 text-center text-xs tracking-wide text-muted/80">{footnote}</p>
        ) : null}
      </div>
    </div>
  );
}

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

  if (!ready) return <AuthLoadingState />;
  if (!customer) {
    return (
      <AuthPromptShell
        eyebrow="Client access"
        icon={<Lock className="h-6 w-6" />}
        title="Sign in to your studio"
        description="Your personal space for bookings, galleries, and memories is waiting."
        action={<ButtonLink to="/signin">Sign In</ButtonLink>}
        footnote="Your bookings, memories, and favourites are kept safely in one place."
      />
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

  if (!ready) return <AuthLoadingState label="Checking studio access" />;
  if (!admin) {
    return (
      <AuthPromptShell
        eyebrow="Studio administration"
        icon={<Lock className="h-6 w-6" />}
        title="Admin sign in required"
        description="This area is for the studio administrator only."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            <ButtonLink to="/admin/signin">Admin Sign In</ButtonLink>
            <Link
              to="/admin/register"
              className="inline-flex items-center justify-center rounded-full border border-line bg-white px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-espresso transition-colors hover:border-terracotta"
            >
              Admin Setup
            </Link>
          </div>
        }
      />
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

  if (!ready) return <AuthLoadingState label="Preparing your experience" />;
  if (customer) {
    return (
      <AuthPromptShell
        eyebrow="Welcome back"
        title={`Welcome back, ${customer.first_name}`}
        description="You are already signed in."
        action={<ButtonLink to="/dashboard">Go to Dashboard</ButtonLink>}
      />
    );
  }
  return <>{children}</>;
}

export function SignInPrompt({ message }: { message?: string }) {
  return (
    <AuthPromptShell
      eyebrow="A moment, before we continue"
      icon={<Lock className="h-6 w-6" />}
      title="Sign in to continue"
      description={message ?? 'Create an account or sign in to complete your booking.'}
      action={
        <div className="flex flex-wrap items-center justify-center gap-3">
          <ButtonLink to="/signin">Sign In</ButtonLink>
          <Link
            to="/signup"
            className="inline-flex items-center justify-center rounded-full border border-line bg-white px-6 py-3 text-sm font-medium uppercase tracking-wide2 text-espresso transition-colors hover:border-terracotta"
          >
            Create Account
          </Link>
        </div>
      }
      footnote="Your details are kept private and used only for your BookMyShoot experience."
    />
  );
}
