import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 animate-bounce">
        <svg width="64" height="80" viewBox="0 0 46 58" fill="none">
          <ellipse cx="23" cy="21" rx="18" ry="21" fill="#FF4D6D" />
          <ellipse cx="17" cy="14" rx="4" ry="7" fill="white" fillOpacity="0.3" />
          <polygon points="20,42 26,42 23,46" fill="#FF4D6D" />
          <path d="M23 46 Q20 52 24 58" stroke="#666" strokeWidth="1.5" fill="none" />
        </svg>
      </div>

      <span className="rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold text-rose-600">
        Campus Dating
      </span>

      <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-neutral-900">
        Pop or Keep
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-neutral-500">
        Meet verified students on your campus. Pop the balloon to pass, keep it to like—mutual
        keeps unlock live chat.
      </p>

      <div className="mt-8 flex w-full flex-col gap-3">
        {user ? (
          <Link
            href="/discover"
            className="w-full rounded-2xl bg-rose-500 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600"
          >
            Jump Back Into Balloons
          </Link>
        ) : (
          <Link
            href="/login"
            className="w-full rounded-2xl bg-rose-500 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600"
          >
            Sign Up with Campus Email
          </Link>
        )}
      </div>
    </main>
  );
}