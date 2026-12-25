import React, { FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';
import { SkeletonBlock } from '../components/LoadingStates';

type ProfileData = {
  full_name: string | null;
  username: string | null;
  phone: string | null;
};

type ProfileLocationState = {
  profile?: ProfileData | null;
};

const CompleteProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const profile = (location.state as ProfileLocationState | null)?.profile;
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;

        if (!data.user) {
          navigate('/', { replace: true });
          return;
        }

        if (active) setUserId(data.user.id);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Tidak dapat memverifikasi sesi Supabase.'
          );
        }
      } finally {
        if (active) setIsCheckingSession(false);
      }
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userId) return;
    if (![fullName, username, phone].every((value) => value.trim())) {
      setErrorMessage('Nama lengkap, username, dan nomor telepon wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const { error } = await supabase.from('profiles').upsert(
        {
          id: userId,
          full_name: fullName.trim(),
          username: username.trim().toLowerCase(),
          phone: phone.trim(),
        },
        { onConflict: 'id' }
      );

      if (error) {
        setErrorMessage(
          [
            error.message,
            `Kode: ${error.code}`,
            error.details ? `Detail: ${error.details}` : '',
            error.hint ? `Petunjuk: ${error.hint}` : '',
          ]
            .filter(Boolean)
            .join(' — ')
        );
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Gagal menyimpan data profil.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingSession) {
    return (
      <main aria-label="Memeriksa sesi" aria-busy="true" className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <section className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-lg sm:p-10 lg:p-12">
          <SkeletonBlock className="h-7 w-56" />
          <SkeletonBlock className="mt-3 h-4 w-full" />
          <SkeletonBlock className="mt-2 h-4 w-3/4" />
          <div className="mt-6 space-y-5">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index}>
                <SkeletonBlock className="h-4 w-28" />
                <SkeletonBlock className="mt-2 h-10 w-full" />
              </div>
            ))}
          </div>
          <SkeletonBlock className="mt-6 h-10 w-32" />
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-lg sm:p-10 lg:p-12">
        <h1 className="text-2xl font-bold text-[#1b2f52] sm:text-3xl">Lengkapi profil Anda</h1>
        <p className="mt-2 text-sm text-slate-500 sm:text-base">
          Isi nama lengkap, username, dan nomor telepon untuk melanjutkan.
        </p>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="full_name" className="mb-2 block text-sm font-semibold text-slate-700">
              Nama lengkap
            </label>
            <input
              id="full_name"
              name="full_name"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
              className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label htmlFor="username" className="mb-2 block text-sm font-semibold text-slate-700">
              Username
            </label>
            <input
              id="username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              required
              className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <label htmlFor="phone" className="mb-2 block text-sm font-semibold text-slate-700">
              Nomor telepon
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
              className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting || !userId}
            className="h-12 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan profil'}
          </button>
          {errorMessage && <p role="alert" className="text-sm text-red-600">{errorMessage}</p>}
        </form>
      </section>
    </main>
  );
};

export default CompleteProfilePage;
