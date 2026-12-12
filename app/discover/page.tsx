import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import BalloonDeck, { type Profile } from './BalloonDeck';

export default async function DiscoverPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: balloons, error } = await supabase.rpc('get_campus_balloons', {
    p_limit: 20,
  });

  if (error) {
    console.error('Failed to load balloons:', error.message);
  }

  return (
    <BalloonDeck
      currentUserId={user.id}
      initialProfiles={(balloons as Profile[]) || []}
    />
  );
}