'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export type Message = {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

type OtherUser = {
  id: string;
  full_name: string;
  photos: string[];
  balloon_color: string;
  major: string | null;
};

export default function ChatRoom({
  matchId,
  currentUserId,
  otherUser,
  initialMessages,
}: {
  matchId: string;
  currentUserId: string;
  otherUser: OtherUser;
  initialMessages: Message[];
}) {
  const supabase = createClient();
  const router = useRouter();

  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Subscribe to real-time messages for this match
  useEffect(() => {
    const channel = supabase
      .channel(`match-chat-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, supabase]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content || sending) return;

    setSending(true);
    setText('');

    const { data, error } = await supabase
      .from('messages')
      .insert({
        match_id: matchId,
        sender_id: currentUserId,
        content,
      })
      .select('id, match_id, sender_id, content, created_at')
      .single();

    if (error) {
      console.error('Send failed:', error.message);
      setText(content);
    } else if (data) {
      const sent = data as Message;
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    }

    setSending(false);
  }

  async function handleUnmatch() {
    if (!confirm(`Unmatch with ${otherUser.full_name}? This deletes the chat.`)) return;
    await supabase.from('matches').delete().eq('id', matchId);
    router.push('/matches');
    router.refresh();
  }

  return (
    <div className="mx-auto flex h-screen max-w-md flex-col bg-neutral-50">
      {/* Chat Header */}
      <header className="flex items-center justify-between border-b bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/matches" className="text-sm font-medium text-neutral-500 hover:text-black">
            ← Back
          </Link>
          {otherUser.photos?.[0] && (
            <img
              src={otherUser.photos[0]}
              alt={otherUser.full_name}
              className="h-9 w-9 rounded-full object-cover"
            />
          )}
          <div>
            <p className="text-sm font-bold leading-tight">{otherUser.full_name}</p>
            {otherUser.major && <p className="text-xs text-neutral-500">{otherUser.major}</p>}
          </div>
        </div>

        <button
          onClick={handleUnmatch}
          className="text-xs font-medium text-neutral-400 hover:text-red-500"
        >
          Unmatch
        </button>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="mt-10 text-center text-sm text-neutral-400">
            You both kept the balloon. Break the ice!
          </p>
        )}

        {messages.map((msg) => {
          const isMe = msg.sender_id === currentUserId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                style={isMe ? { backgroundColor: otherUser.balloon_color || '#FF4D6D' } : undefined}
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                  isMe ? 'rounded-br-sm text-white' : 'rounded-bl-sm bg-white text-neutral-800'
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSend} className="flex gap-2 border-t bg-white p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Message ${otherUser.full_name}...`}
          className="flex-1 rounded-full border px-4 py-2.5 text-sm focus:border-rose-400 focus:outline-none"
        />
        <button
          disabled={sending || !text.trim()}
          className="rounded-full bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}