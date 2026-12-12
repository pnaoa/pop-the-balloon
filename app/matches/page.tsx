import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

type MatchRow = {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
};

type MiniProfile = {
  id: string;
  full_name: string;
  major: string | null;
  photos: string[];
  balloon_color: string;
};

export default async function MatchesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: matches } = await supabase
    .from('matches')
    .select('id, user1_id, user2_id, created_at')
    .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  const matchList = (matches as MatchRow[]) || [];
  const otherIds = matchList.map((m) => (m.user1_id === user.id ? m.user2_id : m.user1_id));

  let profileMap = new Map<string, MiniProfile>();
  if (otherIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, major, photos, balloon_color')
      .in('id', otherIds);

    profileMap = new Map(((profiles as MiniProfile[]) || []).map((p) => [p.id, p]));
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 py-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Your Matches</h1>
        <Link href="/discover" className="text-sm font-medium text-rose-500 hover:underline">
          Back to Balloons
        </Link>
      </header>

      {matchList.length === 0 ? (
        <div className="rounded-3xl border border-dashed p-8 text-center">
          <p className="font-semibold">No matches yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            Keep balloons on campus—when someone keeps yours too, they&apos;ll show up here.
          </p>
          <Link
            href="/discover"
            className="mt-5 inline-block rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600"
          >
            Browse Balloons
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {matchList.map((match) => {
            const otherId = match.user1_id === user.id ? match.user2_id : match.user1_id;
            const person = profileMap.get(otherId);
            if (!person) return null;

            return (
              <li key={match.id}>
                <Link
                  href={`/matches/${match.id}`}
                  className="flex items-center gap-3.5 rounded-2xl border bg-white p-3.5 shadow-sm transition hover:border-rose-300"
                >
                  <div className="relative h-14 w-14 shrink-0">
                    {person.photos?.[0] ? (
                      <img
                        src={person.photos[0]}
                        alt={person.full_name}
                        className="h-14 w-14 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-200 text-sm font-bold text-neutral-500">
                        {person.full_name[0]}
                      </div>
                    )}
                    <span
                      style={{ backgroundColor: person.balloon_color || '#FF4D6D' }}
                      className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-white"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-neutral-900">{person.full_name}</p>
                    <p className="truncate text-xs text-neutral-500">
                      {person.major || 'Campus Match'} · Tap to chat
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}