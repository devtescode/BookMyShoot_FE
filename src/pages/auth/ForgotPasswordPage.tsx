import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { MailCheck } from 'lucide-react';
import { sendPasswordReset } from '@/lib/authService';
import { AuthVisual } from './SignInPage';
import { Input, Button } from '@/components/ui/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual title="Reset your password." subtitle="We'll email you a secure reset link." />
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <h1 className="font-display text-3xl font-semibold text-charcoal">Forgot password</h1>
          {sent ? (
            <div className="mt-8 rounded-2xl border border-line bg-white p-8 text-center shadow-card">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-light text-success">
                <MailCheck className="h-7 w-7" />
              </span>
              <h2 className="mt-5 font-display text-xl font-semibold text-charcoal">Check your inbox</h2>
              <p className="mt-2 text-sm text-muted">
                If an account exists for {email}, a password reset link is on its way.
              </p>
              <Link to="/signin" className="mt-6 inline-block text-sm font-medium text-champagne-700 hover:underline">
                Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted">
                Enter the email linked to your account and we'll send a reset link.
              </p>
              <form onSubmit={submit} className="mt-8 space-y-5">
                <Input label="Email address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                {error && <p className="rounded-xl bg-error-light px-4 py-3 text-sm text-error-dark">{error}</p>}
                <Button type="submit" size="lg" loading={loading} className="w-full">
                  Send reset link
                </Button>
              </form>
              <p className="mt-8 text-center text-sm text-muted">
                Remembered it?{' '}
                <Link to="/signin" className="font-medium text-champagne-700 hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
