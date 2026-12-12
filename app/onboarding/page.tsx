'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const BALLOON_COLORS = ['#FF4D6D', '#FF8C42', '#FFD166', '#06D6A0', '#3A86FF', '#8338EC'];
const GENDERS = ['woman', 'man', 'non-binary'];

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('woman');
  const [interestedIn, setInterestedIn] = useState<string[]>(['man']);
  const [major, setMajor] = useState('');
  const [gradYear, setGradYear] = useState('2028');
  const [bio, setBio] = useState('');
  const [popPrompt, setPopPrompt] = useState('');
  const [balloonColor, setBalloonColor] = useState(BALLOON_COLORS[0]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleInterest(value: string) {
    setInterestedIn((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!photoFile) return setError('Upload at least one profile photo.');
    if (interestedIn.length === 0) return setError('Select at least one preference.');

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Session expired. Please sign in again.');

      // 1. Upload photo to profile-photos/<user_id>/...
      const ext = photoFile.name.split('.').pop() || 'jpg';
      const filePath = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, photoFile);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('profile-photos').getPublicUrl(filePath);

      // 2. Resolve campus_id from signup metadata or email domain fallback
      let campusId = user.user_metadata?.campus_id as string | undefined;
      if (!campusId && user.email) {
        const domain = user.email.split('@')[1]?.toLowerCase();
        const { data: campus } = await supabase
          .from('campuses')
          .select('id')
          .eq('email_domain', domain)
          .maybeSingle();
        campusId = campus?.id;
      }

      // 3. Upsert profile and mark onboarded
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: user.id,
        campus_id: campusId,
        full_name: fullName.trim(),
        birth_date: birthDate,
        gender,
        interested_in: interestedIn,
        major: major.trim() || null,
        graduation_year: Number(gradYear) || null,
        bio: bio.trim() || null,
        prompts: popPrompt.trim()
          ? [{ q: 'Instant reason I would pop your balloon', a: popPrompt.trim() }]
          : [],
        photos: [publicUrl],
        balloon_color: balloonColor,
        is_verified: true,
        is_onboarded: true,
      });

      if (profileError) throw profileError;

      router.push('/discover');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-10">
      <h1 className="text-2xl font-bold">Inflate your profile</h1>
      <p className="mt-1 text-sm text-neutral-500">Pick your balloon color and set up your card.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="block text-sm font-medium">Profile photo</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
            className="mt-1 block w-full text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input
            required
            placeholder="First name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-xl border px-3 py-2.5 text-sm"
          />
          <input
            required
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="rounded-xl border px-3 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <input
            placeholder="Major (e.g. Computer Science)"
            value={major}
            onChange={(e) => setMajor(e.target.value)}
            className="rounded-xl border px-3 py-2.5 text-sm"
          />
          <input
            type="number"
            placeholder="Grad year"
            value={gradYear}
            onChange={(e) => setGradYear(e.target.value)}
            className="rounded-xl border px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium">I am a</label>
          <div className="mt-2 flex gap-2">
            {GENDERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`rounded-full border px-4 py-1.5 text-sm capitalize ${
                  gender === g ? 'border-rose-500 bg-rose-50 text-rose-600' : ''
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Interested in</label>
          <div className="mt-2 flex gap-2">
            {GENDERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => toggleInterest(g)}
                className={`rounded-full border px-4 py-1.5 text-sm capitalize ${
                  interestedIn.includes(g) ? 'border-rose-500 bg-rose-50 text-rose-600' : ''
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Your balloon color</label>
          <div className="mt-2 flex gap-3">
            {BALLOON_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setBalloonColor(color)}
                style={{ backgroundColor: color }}
                className={`h-8 w-8 rounded-full transition ${
                  balloonColor === color ? 'ring-2 ring-black ring-offset-2' : ''
                }`}
                aria-label={`Select color ${color}`}
              />
            ))}
          </div>
        </div>

        <textarea
          rows={2}
          placeholder="Short bio..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-xl border px-3 py-2.5 text-sm"
        />

        <input
          placeholder="Instant reason I would pop your balloon..."
          value={popPrompt}
          onChange={(e) => setPopPrompt(e.target.value)}
          className="w-full rounded-xl border px-3 py-2.5 text-sm"
        />

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <button
          disabled={saving}
          className="w-full rounded-xl bg-rose-500 py-3 font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Start Popping Balloons'}
        </button>
      </form>
    </main>
  );
}