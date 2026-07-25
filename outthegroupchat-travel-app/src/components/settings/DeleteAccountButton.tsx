'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { AlertTriangle, Trash2 } from 'lucide-react';

interface DeleteAccountButtonProps {
  className?: string;
}

/**
 * DeleteAccountButton — permanently delete the signed-in user's account via
 * DELETE /api/users/me/delete (GDPR right-to-erasure).
 *
 * This is irreversible, so it uses a two-step confirm and requires the user to
 * type the word DELETE (matching the route's `{ confirm: 'DELETE' }` body). On
 * success it signs the user out and returns them to the marketing home page.
 * Handles 429 / error responses inline, mirroring BlockButton's house style.
 */
export default function DeleteAccountButton({ className = '' }: DeleteAccountButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canDelete = typed.trim().toUpperCase() === 'DELETE';

  const remove = async () => {
    if (!canDelete) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/users/me/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      });
      const body = await res.json();
      if (!res.ok || !body.success) {
        throw new Error(
          res.status === 429
            ? 'Too many requests — please wait a moment and try again.'
            : body.error || 'Failed to delete account'
        );
      }
      // Account is gone — end the session and leave the app.
      await signOut({ callbackUrl: '/' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setBusy(false);
    }
  };

  const baseClass =
    'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-60';

  if (!confirming) {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={`${baseClass} bg-white text-red-600 border border-red-200 hover:bg-red-50 dark:bg-slate-800 dark:text-red-400 dark:border-red-900/50 dark:hover:bg-red-900/20`}
          aria-label="Delete my account"
        >
          <Trash2 className="w-4 h-4" />
          Delete my account
        </button>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-900/20 ${className}`}
      role="group"
      aria-label="Confirm account deletion"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
        <div className="text-sm text-red-700 dark:text-red-200">
          <p className="font-semibold">This permanently deletes your account.</p>
          <p className="mt-1">
            Everything is erased and cannot be recovered — your Crew, meetups,
            check-ins, intents, comments, and <strong>all of your location and
            presence history</strong> (heatmap contributions). This cannot be
            undone.
          </p>
        </div>
      </div>

      <label className="text-sm text-red-700 dark:text-red-200">
        Type <span className="font-mono font-semibold">DELETE</span> to confirm:
        <input
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={busy}
          autoComplete="off"
          aria-label="Type DELETE to confirm"
          className="mt-1 block w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-slate-900 focus:border-red-500 focus:outline-none dark:border-red-900/50 dark:bg-slate-900 dark:text-slate-100"
        />
      </label>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={remove}
          disabled={busy || !canDelete}
          className={`${baseClass} bg-red-600 text-white hover:bg-red-700`}
          aria-label="Confirm delete my account"
        >
          <Trash2 className="w-4 h-4" />
          {busy ? 'Deleting…' : 'Delete forever'}
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            setTyped('');
            setError(null);
          }}
          disabled={busy}
          className={`${baseClass} bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700`}
        >
          Cancel
        </button>
      </div>

      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}
