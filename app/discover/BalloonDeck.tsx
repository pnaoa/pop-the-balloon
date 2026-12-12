'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export type Profile = {
  id: string;
  full_name: string;
  birth_date: string;
  gender: string;
  major: string | null;
  graduation_year: number | null;
  bio: string | null;
  prompts: { q: string; a: string }[];
  photos: string[];
  balloon_color: string;
};

function getAge(birthDate: string) {
  const today = new Date();
  const dob = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

export default function BalloonDeck({
  currentUserId,
  initialProfiles,
}: {
  currentUserId: string;
  initialProfiles: Profile[];
}) {
  const supabase = createClient();
  const router = useRouter();

  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [animState, setAnimState] = useState<'idle' | 'popping' | 'keeping'>('idle');
  const [matchedProfile, setMatchedProfile] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);

  const current = profiles[0];

  async function handleAction(action: 'pop' | 'keep') {
    if (!current || busy) return;
    setBusy(true);
    setAnimState(action === 'pop' ? 'popping' : 'keeping');

    const target = current;

    const { error } = await supabase.from('balloon_actions').insert({
      actor_id: currentUserId,
      target_id: target.id,
      action,
    });

    if (error) {
      console.error('Balloon action failed:', error.message);
      setAnimState('idle');
      setBusy(false);
      return;
    }

    // Check if the mutual-keep trigger just created a match
    if (action === 'keep') {
      const [user1, user2] =
        currentUserId < target.id
          ? [currentUserId, target.id]
          : [target.id, currentUserId];

      const { data: match } = await supabase
        .from('matches')
        .select('id')
        .eq('user1_id', user1)
        .eq('user2_id', user2)
        .maybeSingle();

      if (match) {
        setMatchedProfile(target);
      }
    }

    // Wait briefly for the animation, then advance to the next balloon
    setTimeout(() => {
      setProfiles((prev) => prev.slice(1));
      setAnimState('idle');
      setBusy(false);
    }, 300);
  }

  async function handleRefresh() {
    const { data } = await supabase.rpc('get_campus_balloons', { p_limit: 20 });
    setProfiles((data as Profile[]) || []);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-6">
      {/* Top Bar */}
      <header className="mb-5 flex items-center justify-between">
        <span className="text-xl font-bold tracking-tight">Pop or Keep</span>
        <div className="flex items-center gap-4 text-sm font-medium">
          <Link href="/matches" className="text-rose-500 hover:underline">
            Matches
          </Link>
          <button onClick={handleSignOut} className="text-neutral-500 hover:text-neutral-800">
            Sign out
          </button>
        </div>
      </header>

      {/* Main Card Area */}
      {!current ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-dashed p-8 text-center">
          <p className="text-lg font-semibold">No more balloons on campus right now</p>
          <p className="mt-1 text-sm text-neutral-500">
            Check back soon as more students join your campus.
          </p>
          <button
            onClick={handleRefresh}
            className="mt-5 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600"
          >
            Refresh Feed
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col">
          <div
            className={`relative overflow-hidden rounded-3xl border bg-white shadow-lg transition-all duration-300 ${
              animState === 'popping'
                ? 'scale-90 opacity-0'
                : animState === 'keeping'
                  ? '-translate-y-6 scale-105 opacity-0'
                  : 'scale-100 opacity-100'
            }`}
          >
            {/* Photo */}
            <div className="relative aspect-[3/4] w-full bg-neutral-100">
              {current.photos?.[0] ? (
                <img
                  src={current.photos[0]}
                  alt={current.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-neutral-400">
                  No photo
                </div>
              )}

              {/* Floating Balloon Badge */}
              <div
                className={`absolute right-4 top-4 transition-transform duration-300 ${
                  animState === 'popping'
                    ? 'scale-150 opacity-0'
                    : animState === 'keeping'
                      ? '-translate-y-8 scale-110'
                      : 'animate-bounce'
                }`}
              >
                <svg width="46" height="58" viewBox="0 0 46 58" fill="none">
                  <ellipse cx="23" cy="21" rx="18" ry="21" fill={current.balloon_color || '#FF4D6D'} />
                  <ellipse cx="17" cy="14" rx="4" ry="7" fill="white" fillOpacity="0.3" />
                  <polygon points="20,42 26,42 23,46" fill={current.balloon_color || '#FF4D6D'} />
                  <path d="M23 46 Q20 52 24 58" stroke="#666" strokeWidth="1.5" fill="none" />
                </svg>
              </div>

              {/* Gradient Info Overlay */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 text-white">
                <h2 className="text-2xl font-bold">
                  {current.full_name}, {getAge(current.birth_date)}
                </h2>
                {(current.major || current.graduation_year) && (
                  <p className="text-sm text-white/85">
                    {[current.major, current.graduation_year ? `Class of ${current.graduation_year}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>

            {/* Bio & Prompt */}
            <div className="space-y-3 p-5">
              {current.bio && <p className="text-sm text-neutral-700">{current.bio}</p>}
              {current.prompts?.[0] && (
                <div className="rounded-2xl bg-neutral-50 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                    {current.prompts[0].q}
                  </p>
                  <p className="mt-1 text-sm font-medium text-neutral-800">
                    {current.prompts[0].a}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Pop / Keep Controls */}
          <div className="mt-5 grid grid-cols-2 gap-4">
            <button
              disabled={busy}
              onClick={() => handleAction('pop')}
              className="rounded-2xl border-2 border-neutral-200 bg-white py-4 text-base font-bold text-neutral-800 shadow-sm transition hover:border-red-400 hover:bg-red-50 hover:text-red-600 active:scale-95 disabled:opacity-50"
            >
              Pop Balloon
            </button>
            <button
              disabled={busy}
              onClick={() => handleAction('keep')}
              style={{ backgroundColor: current.balloon_color || '#FF4D6D' }}
              className="rounded-2xl py-4 text-base font-bold text-white shadow-sm transition hover:opacity-90 active:scale-95 disabled:opacity-50"
            >
              Keep Balloon
            </button>
          </div>
        </div>
      )}

      {/* Mutual Keep Match Modal */}
      {matchedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-rose-500">
              Mutual Keep
            </p>
            <h3 className="mt-1 text-2xl font-extrabold">You kept each other&apos;s balloon!</h3>
            <p className="mt-2 text-sm text-neutral-600">
              You and <span className="font-semibold">{matchedProfile.full_name}</span> matched.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/matches"
                className="w-full rounded-xl bg-rose-500 py-3 font-semibold text-white hover:bg-rose-600"
              >
                Say Hi Now
              </Link>
              <button
                onClick={() => setMatchedProfile(null)}
                className="w-full rounded-xl border py-3 text-sm font-medium text-neutral-600 hover:bg-neutral-50"
              >
                Keep Browsing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}