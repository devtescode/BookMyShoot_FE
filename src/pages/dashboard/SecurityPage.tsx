import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ShieldCheck, KeyRound, History } from 'lucide-react';
import { updatePassword } from '@/lib/authService';
import { PasswordInput, PasswordStrength } from '@/pages/auth/SignInPage';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Feedback';

export function SecurityPage() {
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await updatePassword(newPassword);
      setMessage('Your password has been updated.');
      setNewPassword('');
      setConfirm('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success-light text-success">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="font-medium text-charcoal">Your account is protected</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Your session is authenticated securely. For your safety, avoid sharing your password and sign out on shared devices.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={changePassword} className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
        <div className="border-b border-line pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory-100 text-champagne-700 ring-1 ring-line">
              <KeyRound className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-charcoal">Change password</h2>
              <p className="mt-0.5 text-[13px] text-muted">Choose a strong password you don’t use elsewhere.</p>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <PasswordInput label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter a new password" />
            <PasswordStrength password={newPassword} />
          </div>
          <PasswordInput label="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat your new password" />
        </div>

        <div className="mt-5 space-y-3">
          {message && <Notice tone="success" message={message} />}
          {error && <Notice tone="error" message={error} />}
        </div>

        <div className="mt-6 flex justify-end border-t border-line pt-5">
          <Button type="submit" loading={saving} className="w-full sm:w-auto">
            Update password
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ivory-100 text-champagne-700 ring-1 ring-line">
            <History className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-medium text-charcoal">Active session</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              You’re currently signed in on this device. If you suspect unusual activity, update your password and sign in again.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
