import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { Shield } from 'lucide-react';
import { Input, Button } from '@/components/ui/Button';
import { adminSignIn } from '@/lib/adminAuthService';
import { useAdminAuthStore } from '@/stores/adminAuthStore';
import { AuthVisual, PasswordInput } from '@/pages/auth/SignInPage';

export function AdminSignInPage() {
  const navigate = useNavigate();
  const setAuth = useAdminAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setLoading(true);
    try {
      const { admin, token } = await adminSignIn(email.trim(), password);
      setAuth(admin, token);
      navigate({ to: '/admin/dashboard' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual
        title="Studio admin access."
        subtitle="Manage bookings, clients, gallery, and studio settings from one secure dashboard."
      />
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="w-full max-w-md">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-champagne-200 bg-champagne-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-champagne-700">
            <Shield className="h-3.5 w-3.5" />
            Admin Portal
          </div>
          <h1 className="font-display text-3xl font-semibold text-charcoal">Admin sign in</h1>
          <p className="mt-2 text-sm text-muted">Sign in to manage BookMyShoot.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <Input label="Admin email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@bookmyshoot.com" autoComplete="email" />
            <PasswordInput label="Password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
            {error && <p className="rounded-xl border border-error/20 bg-error-light px-4 py-3 text-sm text-error-dark" role="alert">{error}</p>}
            <Button type="submit" loading={loading} className="w-full">Sign in to admin</Button>
          </form>

          <div className="mt-6 space-y-3 text-center text-sm text-muted">
            <p>
              Need to set up the admin account?{' '}
              <Link to="/admin/register" className="font-medium text-champagne-700 hover:underline">Admin registration</Link>
            </p>
            <p className="text-xs text-muted">Customer account? <Link to="/signin" className="font-medium text-champagne-700 hover:underline">Sign in here</Link></p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
