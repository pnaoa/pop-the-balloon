'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function signUpWithCampusEmail(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');
  const domain = email.split('@')[1];

  if (!domain) {
    return { error: 'Enter a valid student email address.' };
  }

  const supabase = await createClient();

  const { data: campus } = await supabase
    .from('campuses')
    .select('id, name')
    .eq('email_domain', domain)
    .maybeSingle();

  if (!campus) {
    return {
      error: `We don't support "@${domain}" yet. Use your official university email.`,
    };
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3002'}/auth/callback`,
      data: { campus_id: campus.id, campus_name: campus.name },
    },
  });

  if (error) return { error: error.message };

  return { success: `Check your ${campus.name} inbox to verify your email.` };
}

export async function signInWithEmail(formData: FormData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: error.message };

  redirect('/discover');
}