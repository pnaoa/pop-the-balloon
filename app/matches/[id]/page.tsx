import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ChatRoom, { type Message } from './ChatRoom';

export default async function MatchChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: matchId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: match } = await supabase
    .from('matches')
    .select('id, user1_id, user2_id')
    .eq('id', matchId)
    .maybeSingle();

  if (!match) redirect('/matches');

  const otherId = match.user1_id === user.id ? match.user2_id : match.user1_id;

  const [{ data: otherProfile }, { data: messages }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, photos, balloon_color, major')
      .eq('id', otherId)
      .single(),
    supabase
      .from('messages')
      .select('id, match_id, sender_id, content, created_at')
      .eq('match_id', matchId)
      .order('created_at', { ascending: true }),
  ]);

  if (!otherProfile) redirect('/matches');

  return (
    <ChatRoom
      matchId={matchId}
      currentUserId={user.id}
      otherUser={otherProfile}
      initialMessages={(messages as Message[]) || []}
    />
  );
}