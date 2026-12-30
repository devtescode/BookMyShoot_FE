import { useState, type ChangeEvent, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Circle } from 'lucide-react';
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

  const longEnough = newPassword.length >= 8;
  const matches = confirm.length > 0 && newPassword === confirm;
  const ready = longEnough && matches;

  // Typing again clears the last result.
  const edit = (set: (value: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setMessage('');
    setError('');
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setMessage('');
    setError('');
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
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="mx-auto w-full max-w-md space-y-6"
    >
      <header>
        <h1 className="text-xl font-semibold text-charcoal">Password</h1>
        <p className="text-sm text-muted">Change the password you use to sign in.</p>
      </header>

      <form onSubmit={changePassword} aria-label="Change password" className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-card">
        <div>
          <PasswordInput label="New password" value={newPassword} onChange={edit(setNewPassword)} placeholder="Enter new password" />
          <PasswordStrength password={newPassword} />
        </div>
        <PasswordInput label="Confirm password" value={confirm} onChange={edit(setConfirm)} placeholder="Enter it again" />

        <ul className="space-y-1" aria-live="polite">
          {[
            { ok: longEnough, label: 'At least 8 characters' },
            { ok: matches, label: 'Passwords match' },
          ].map(({ ok, label }) => (
            <li key={label} className={`flex items-center gap-2 text-sm transition-colors duration-300 ${ok ? 'text-success-dark' : 'text-muted'}`}>
              {ok ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
              {label}
              <span className="sr-only">{ok ? ', done' : ', not yet'}</span>
            </li>
          ))}
        </ul>

        {message && <Notice tone="success" message={message} />}
        {error && <Notice tone="error" message={error} />}

        <Button type="submit" size="sm" loading={saving} disabled={!ready || saving} className="w-full">
          Save password
        </Button>
      </form>

      <p className="text-xs text-muted">Keep your password private. Sign out on shared devices.</p>
    </motion.div>
  );
}