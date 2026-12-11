import React, { FormEvent, useState } from 'react';
import { Eye, EyeOff, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';

type UsernameLoginResponse = {
  access_token: string;
  refresh_token: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const loginIdentifier = identifier.trim();
      let userId: string;

      if (emailPattern.test(loginIdentifier)) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: loginIdentifier,
          password,
        });

        if (error) {
          setErrorMessage(`Login gagal: ${error.message}`);
          return;
        }

        userId = data.user.id;
      } else {
        const { data, error } = await supabase.functions.invoke<UsernameLoginResponse>(
          'login-with-username',
          { body: { identifier: loginIdentifier.toLowerCase(), password } }
        );

        if (error) {
          let message = error.message;
          if (error.context instanceof Response) {
            const body = await error.context.clone().json().catch(() => null) as { message?: unknown } | null;
            if (typeof body?.message === 'string') message = body.message;
          }
          setErrorMessage(`Login gagal: ${message}`);
          return;
        }

        if (!data?.access_token || !data.refresh_token) {
          setErrorMessage('Login gagal: respons sesi dari Supabase tidak valid.');
          return;
        }

        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
        });
        if (sessionError) {
          setErrorMessage(`Login gagal: ${sessionError.message}`);
          return;
        }
        if (!sessionData.user) {
          setErrorMessage('Login gagal: sesi Supabase tidak memiliki pengguna.');
          return;
        }

        userId = sessionData.user.id;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, username, phone')
        .eq('id', userId)
        .maybeSingle();

      if (profileError) {
        setErrorMessage(
          [
            `Gagal memeriksa profil: ${profileError.message}`,
            `Kode: ${profileError.code}`,
            profileError.hint ? `Petunjuk: ${profileError.hint}` : '',
          ]
            .filter(Boolean)
            .join(' — ')
        );
        return;
      }

      if (!profile || !profile.full_name?.trim() || !profile.username?.trim() || !profile.phone?.trim()) {
        navigate('/complete-profile', { replace: true, state: { profile } });
        return;
      }

      setSuccessMessage('Login berhasil.');
    } catch (loginError) {
      setErrorMessage(
        loginError instanceof Error ? loginError.message : 'Tidak dapat terhubung ke Supabase.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen w-full bg-white font-sans text-[#1b2f52]">
      <section className="flex min-h-screen w-full flex-col justify-between px-8 py-10 lg:w-[42.7%] lg:px-[clamp(3.25rem,6.65vw,6rem)]">
        <header className="ui-scale-90 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <TrendingUp aria-hidden="true" size={20} strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-sm font-bold leading-tight text-slate-800">Personal Finance</div>
            <div className="mt-1 text-[10px] leading-tight text-slate-500">&amp; Market Dashboard</div>
          </div>
        </header>

        <div className="ui-scale-90 mx-auto w-full max-w-[600px] py-10 lg:mx-0 lg:py-0">
          <div className="mb-8">
            <span className="text-xs font-bold tracking-[0.16em] text-blue-600">AKSES AKUN</span>
            <h1 className="mt-4 text-[clamp(2.25rem,3vw,3rem)] font-bold leading-tight text-[#1b2f52]">
              Masuk ke dashboard
            </h1>
            <p className="mt-4 text-base leading-6 text-slate-500">
              Masuk untuk mengelola keuangan dan memantau pasar.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label htmlFor="identifier" className="mb-2 block text-sm font-semibold text-slate-700">
                Email atau username
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                placeholder="nama@example.com atau username"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
                className="h-[clamp(3rem,4vw,3.5rem)] w-full rounded-lg border border-slate-200 px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="h-[clamp(3rem,4vw,3.5rem)] w-full rounded-lg border border-slate-200 px-4 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                </button>
              </div>
            </div>
            <div className="flex justify-end pt-1 text-sm">
              <a href="#" className="font-medium text-blue-600 hover:text-blue-700">
                Lupa kata sandi?
              </a>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? 'Memproses...' : 'Masuk'}
            </button>
            {errorMessage && <p role="alert" className="text-sm text-red-600">{errorMessage}</p>}
            {successMessage && <p role="status" className="text-sm text-green-700">{successMessage}</p>}
          </form>

          <p className="mt-4 text-xs text-slate-500">Akses hanya untuk akun yang sudah terdaftar.</p>
        </div>

        <footer className="ui-scale-90 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2">
            <span className="text-blue-600">ID</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-400">EN</span>
          </div>
          <span className="text-slate-500">Asia/Jakarta · WIB</span>
        </footer>
      </section>

      <aside className="hidden flex-1 items-center justify-center bg-[#1a2e51] px-16 py-16 text-white lg:flex">
        <div className="ui-scale-90 w-full max-w-[900px]">
          <div className="mb-7 w-fit rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200">
            KEUANGAN PRIBADI&nbsp; / &nbsp;DATA PASAR
          </div>
          <h2 className="mb-6 text-[clamp(3rem,3.6vw,4rem)] font-bold leading-[1.25] tracking-[-0.025em]">
            Keuangan Anda.
            <br />
            Dalam satu pandangan.
          </h2>
          <p className="mb-8 text-base leading-7 text-slate-300">
            Pantau arus kas, pengeluaran harian, dan harga pasar tanpa berpindah dashboard.
          </p>

          <div className="rounded-2xl border border-white/5 bg-[#243d63] p-6 shadow-lg shadow-slate-950/10">
            <div className="flex items-start justify-between">
              <p className="text-sm font-semibold text-slate-200">Arus kas Anda</p>
              <span className="pt-1 text-[10px] font-semibold text-slate-300">DESEMBER 2026</span>
            </div>
            <h3 className="mt-2 text-[clamp(1.875rem,2.4vw,2.75rem)] font-bold tracking-tight">Rp18.450.000</h3>
            <svg
              className="mt-5 h-[clamp(9rem,14vw,13rem)] w-full overflow-visible"
              viewBox="0 0 480 96"
              preserveAspectRatio="none"
              role="img"
              aria-label="Grafik arus kas yang menunjukkan tren meningkat"
            >
              <defs>
                <linearGradient id="cashflow-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#6294ed" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#6294ed" stopOpacity="0.12" />
                </linearGradient>
              </defs>
              <path d="M0 78 C28 73 46 69 70 72 S101 77 126 55 S156 37 180 53 S213 76 241 51 S274 20 300 36 S332 52 354 39 S394 43 415 26 S443 14 460 19 S474 14 480 10 V92 H0 Z" fill="url(#cashflow-fill)" />
              <path d="M0 24 H480 M0 50 H480 M0 76 H480" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1" />
              <path d="M0 78 C28 73 46 69 70 72 S101 77 126 55 S156 37 180 53 S213 76 241 51 S274 20 300 36 S332 52 354 39 S394 43 415 26 S443 14 460 19 S474 14 480 10" fill="none" stroke="#82aaf4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
              <circle cx="480" cy="10" r="3" fill="#dbeafe" />
            </svg>
          </div>
        </div>
      </aside>
    </main>
  );
};

export default LoginPage;
