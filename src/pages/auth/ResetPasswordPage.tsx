import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { updatePassword } from '@/lib/authService';
import { AuthVisual, PasswordInput, PasswordStrength } from './SignInPage';
import { Button } from '@/components/ui/Button';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await updatePassword(password);
      navigate({ to: '/dashboard' });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'This reset link may have expired. Request a new one from the forgot password page.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual title="Choose a new password." subtitle="Make it strong and unique." />
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <h1 className="font-display text-3xl font-semibold text-charcoal">Reset password</h1>
          <p className="mt-2 text-sm text-muted">
            Open the reset link from your email first — it signs you in securely so you can set a
            new password here.
          </p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <PasswordInput label="New password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
              <PasswordStrength password={password} />
            </div>
            <PasswordInput label="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat new password" />
            {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
            <Button type="submit" size="lg" loading={loading} className="w-full">
              Update password
            </Button>
          </form>
          <p className="mt-8 text-center text-sm text-muted">
            Need a fresh link?{' '}
            <Link to="/forgot-password" className="font-medium text-champagne-700 hover:underline">
              Forgot password
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
