'use client';

import { useState } from 'react';
import { signInWithEmail, signUpWithCampusEmail } from './actions';

export default function LoginPage() {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setMessage(null);
    const res =
      mode === 'signup'
        ? await signUpWithCampusEmail(formData)
        : await signInWithEmail(formData);

   if (res && 'error' in res && res.error) {
      setMessage({ type: 'error', text: res.error });
    } else if (res && 'success' in res && res.success) {
      setMessage({ type: 'success', text: res.success });
    }
    setLoading(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-3xl font-bold tracking-tight">Pop or Keep</h1>
      <p className="mt-1 text-sm text-neutral-500">
        {mode === 'signup'
          ? 'Sign up with your official university email.'
          : 'Welcome back to campus.'}
      </p>

      <form action={handleSubmit} className="mt-6 space-y-4">
        <input
          name="email"
          type="email"
          required
          placeholder="you@st.knust.edu.gh"
          className="w-full rounded-xl border px-4 py-3 text-sm"
        />
        <input
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="Password (6+ characters)"
          className="w-full rounded-xl border px-4 py-3 text-sm"
        />

        {message && (
          <p
            className={`rounded-lg p-3 text-sm ${
              message.type === 'error'
                ? 'bg-red-50 text-red-600'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {message.text}
          </p>
        )}

        <button
          disabled={loading}
          className="w-full rounded-xl bg-rose-500 py-3 font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
        >
          {loading ? 'Please wait...' : mode === 'signup' ? 'Create Campus Account' : 'Sign In'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
        className="mt-4 text-sm text-neutral-600 underline"
      >
        {mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Sign up'}
      </button>
    </main>
  );
}