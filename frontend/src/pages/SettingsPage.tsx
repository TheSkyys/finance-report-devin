import React, { FormEvent, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  LayoutDashboard,
  Receipt,
  Settings as SettingsIcon,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProfileUsername } from '../hooks/useProfileUsername';
import { supabase } from '../config/supabase';
import { DeferredSection, PageSkeleton, SkeletonBlock } from '../components/LoadingStates';
import MobileNavigation from '../components/LazyMobileNavigation';
import DesktopSidebarToggle from '../components/DesktopSidebarToggle';
import NotificationBell from '../components/NotificationBell';
import UnreadNotificationBadge from '../components/UnreadNotificationBadge';
import ProfileDropdown from '../components/ProfileDropdown';
import { getPreferences, timeZones } from '../services/appLanguage';

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses' },
  { label: 'Notifikasi', icon: Bell, to: '/notifications' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp, to: '/market' },
  { label: 'Pengaturan', icon: SettingsIcon, to: '/settings', active: true },
];

function SettingsForm({ save, children }: {
  save: (form: HTMLFormElement) => Promise<string>;
  children: React.ReactNode;
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const clear = () => { setMessage(''); setError(''); };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    clear();
    setSaving(true);
    try {
      setMessage(await save(event.currentTarget));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Perubahan gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="mt-4" onSubmit={submit} onChange={clear}>
      <fieldset disabled={saving} className="min-w-0 space-y-4 disabled:opacity-60">
        {children}
      </fieldset>
      {saving && <p role="status" className="mt-2 text-[13px]">Menyimpan...</p>}
      {message && <p role="status" className="mt-2 text-[13px] text-blue-700">{message}</p>}
      {error && <p role="alert" className="mt-2 text-[13px] text-red-600">{error}</p>}
    </form>
  );
}

const SettingsPage: React.FC = () => {
  const {
    displayName, userId, preferences, savePreferences, localTime,
    errorMessage,
    isLoading,
    fullName: accountFullName,
    email: accountEmail,
    monthlyLimit: profileMonthlyLimit,
  } = useProfileUsername();
  const [savedName, setSavedName] = useState<string>();
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [limitMessage, setLimitMessage] = useState('');
  const [limitError, setLimitError] = useState('');
  const [isSavingLimit, setIsSavingLimit] = useState(false);

  const settingsCardSkeleton = (
    <div aria-hidden="true" className="min-h-[220px] rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <SkeletonBlock className="h-4 w-32" />
      <SkeletonBlock className="mt-2 h-3 w-48 max-w-full" />
      <SkeletonBlock className="mt-5 h-8 w-full" />
      <SkeletonBlock className="mt-3 h-8 w-3/4" />
    </div>
  );

  useEffect(() => {
    if (profileMonthlyLimit !== null) setMonthlyLimit(String(profileMonthlyLimit));
  }, [profileMonthlyLimit]);

  const currentUser = async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user || user.id !== userId) throw new Error('Sesi login berubah. Muat ulang halaman.');
    return user;
  };

  const saveProfile = async (form: HTMLFormElement) => {
    const fields = new FormData(form);
    const fullName = String(fields.get('fullName')).trim();
    const email = String(fields.get('email')).trim().toLowerCase();
    if (!fullName) throw new Error('Nama lengkap wajib diisi.');
    const user = await currentUser();
    const changedName = fullName !== (savedName ?? accountFullName);
    if (changedName) {
      const { error } = await supabase.from('profiles')
        .update({ full_name: fullName }).eq('id', user.id).select('id').single();
      if (error) throw new Error('Nama lengkap gagal disimpan. ' + error.message);
      setSavedName(fullName);
    }
    if (email !== user.email && email !== user.new_email) {
      const { data, error } = await supabase.auth.updateUser({ email });
      if (error) throw new Error((changedName ? 'Nama tersimpan. ' : '') + 'Email gagal diubah. ' + error.message);
      if (data.user.email === email) return 'Profil berhasil disimpan.';
    }
    if (email !== user.email) {
      return (changedName ? 'Nama tersimpan. ' : '') + 'Periksa email lama dan baru untuk konfirmasi perubahan email.';
    }
    return 'Profil berhasil disimpan.';
  };

  const savePassword = async (form: HTMLFormElement) => {
    const fields = new FormData(form);
    const currentPassword = String(fields.get('currentPassword'));
    const password = String(fields.get('newPassword'));
    if (password !== fields.get('confirmPassword')) throw new Error('Konfirmasi kata sandi baru tidak cocok.');
    if (password === currentPassword) throw new Error('Kata sandi baru harus berbeda.');
    const user = await currentUser();
    if (!user.email) throw new Error('Email akun tidak ditemukan.');
    // Supabase only checks current_password when the project requires it.
    const { data, error } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (error) throw new Error(error.code === 'invalid_credentials' ? 'Kata sandi saat ini salah.' : error.message);
    if (data.user.id !== user.id) throw new Error('Sesi login berubah. Muat ulang halaman.');
    const result = await supabase.auth.updateUser({ password, current_password: currentPassword });
    if (result.error) throw result.error;
    form.reset();
    return 'Kata sandi berhasil diubah.';
  };

  const submitPreferences = async (form: HTMLFormElement) => {
    const next = getPreferences(Object.fromEntries(new FormData(form)));
    await currentUser();
    await savePreferences(next);
    return 'Preferensi berhasil disimpan.';
  };

  const handleMonthlyLimitSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLimitMessage('');
    setLimitError('');
    setIsSavingLimit(true);

    try {
      const user = await currentUser();

      const { data, error } = await supabase
        .from('profiles')
        .update({ monthly_limit: Number(monthlyLimit) })
        .eq('id', user.id)
        .select('monthly_limit')
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error('Profil pengguna tidak ditemukan.');

      setMonthlyLimit(String(data.monthly_limit));
      setLimitMessage('Batas pengeluaran berhasil disimpan.');
    } catch (error) {
      setLimitError(error instanceof Error ? error.message : 'Gagal menyimpan batas pengeluaran.');
    } finally {
      setIsSavingLimit(false);
    }
  };

  if (isLoading) return <PageSkeleton label="pengaturan" />;

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#213453]">
      <aside className="desktop-sidebar fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-100 bg-white px-5 py-6 lg:flex">
        <DesktopSidebarToggle />
        <Link to="/dashboard" className="desktop-sidebar-brand flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
            <TrendingUp size={21} />
          </span>
          <span className="desktop-sidebar-brand-label">
            <span className="block text-sm font-bold tracking-wide text-[#142847]">FINANCE</span>
            <span className="block text-[10px] leading-tight text-slate-500">&amp; Market Dashboard</span>
          </span>
        </Link>
        <p className="desktop-sidebar-heading mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Menu utama</p>
        <nav aria-label="Navigasi utama" className="space-y-1">
          {navigation.map(({ label, icon: Icon, to, active }) => {
            const className = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] ${
              active
                ? 'bg-blue-50 font-semibold text-blue-700'
                : 'font-medium text-slate-500'
            }`;
            const content = (
              <>
                <Icon size={17} strokeWidth={1.8} />
                <span className="desktop-sidebar-label flex-1">{label}</span>
                {label === 'Notifikasi' && <UnreadNotificationBadge />}
              </>
            );
            return to ? (
              <Link key={label} to={to} aria-current={active ? 'page' : undefined} className={className}>
                {content}
              </Link>
            ) : (
              <div key={label} className={className}>{content}</div>
            );
          })}
        </nav>
        <div className="desktop-sidebar-footer mt-auto rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] font-semibold text-slate-500">Waktu lokal</p>
          <p className="mt-1 text-sm font-bold text-[#213453]">{localTime.city}, {localTime.zone}</p>
          <p className="mt-1 text-[11px] text-slate-400">UTC +{localTime.offset}</p>
        </div>
      </aside>

      <div className="desktop-content min-h-screen lg:pl-64">
        <header className="flex min-h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <MobileNavigation />
            <div className="hidden text-xs text-slate-400 sm:block">Dashboard <span className="px-2">/</span><span className="font-semibold text-slate-700">Pengaturan</span></div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <NotificationBell />
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={displayName} />
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">07 / AKUN &amp; PREFERENSI</p>
            <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight text-[#172d4d]">Pengaturan</h1>
            <p className="mt-1.5 text-sm text-slate-500">Kelola profil, keamanan, bahasa, dan preferensi akun.</p>
            {errorMessage && <p role="alert" className="mt-2 text-[13px] text-red-600">Gagal memuat username: {errorMessage}</p>}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <DeferredSection className="min-w-0" fallback={settingsCardSkeleton}>
            <section aria-labelledby="profile-title" className="h-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="profile-title" className="text-base font-bold text-[#1d3155]">Profil</h2>
              <p className="mt-1 text-[13px] text-slate-500">Informasi yang ditampilkan pada akun Anda.</p>
              <SettingsForm save={saveProfile}>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Nama lengkap
                  <input required name="fullName" defaultValue={accountFullName} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal text-slate-600 outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Email
                  <input required type="email" name="email" defaultValue={accountEmail} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal text-slate-600 outline-none focus:border-blue-400" />
                </label>
                <button type="submit" className="rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700">Simpan profil</button>
              </SettingsForm>
            </section>
            </DeferredSection>

            <DeferredSection className="min-w-0" fallback={settingsCardSkeleton}>
            <section aria-labelledby="password-title" className="h-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="password-title" className="text-base font-bold text-[#1d3155]">Kata sandi</h2>
              <p className="mt-1 text-[13px] text-slate-500">Gunakan kata sandi baru yang kuat dan unik.</p>
              <SettingsForm save={savePassword}>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Kata sandi saat ini
                  <input required type="password" autoComplete="current-password" name="currentPassword" placeholder="••••••••••" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Kata sandi baru
                  <input required type="password" minLength={8} autoComplete="new-password" name="newPassword" placeholder="Masukkan kata sandi baru" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Konfirmasi kata sandi
                  <input required type="password" minLength={8} autoComplete="new-password" name="confirmPassword" placeholder="Ulangi kata sandi baru" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <button type="submit" className="rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700">Ubah kata sandi</button>
              </SettingsForm>
            </section>
            </DeferredSection>

            <DeferredSection className="min-w-0" fallback={settingsCardSkeleton}>
            <section aria-labelledby="preferences-title" className="h-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="preferences-title" className="text-base font-bold text-[#1d3155]">Preferensi</h2>
              <p className="mt-1 text-[13px] text-slate-500">Bahasa dan format tampilan dashboard.</p>
              <SettingsForm save={submitPreferences}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Bahasa
                    <select name="language" defaultValue={preferences.language} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                      <option value="id">Bahasa Indonesia (ID)</option>
                      <option value="en">English (EN)</option>
                    </select>
                  </label>
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Tema
                    <select name="theme" defaultValue={preferences.theme} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                      <option value="light">Terang (Light)</option>
                      <option value="dark">Gelap (Dark)</option>
                    </select>
                  </label>
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Mata uang
                    <select name="currency" defaultValue={preferences.currency} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                      <option value="IDR">IDR - Rupiah</option>
                      <option value="USD">USD - Dollar AS</option>
                    </select>
                  </label>
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Zona waktu
                    <select name="timezone" defaultValue={preferences.timezone} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                      {Object.entries(timeZones).map(([name, { zone }]) => (
                        <option key={name} value={name}>{name} · {zone}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <button type="submit" className="rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700">Simpan preferensi</button>
              </SettingsForm>
            </section>
            </DeferredSection>

            <DeferredSection className="min-w-0 space-y-3" fallback={settingsCardSkeleton}>
            <div className="h-full">
              <section aria-labelledby="monthly-limit-title" className="h-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 id="monthly-limit-title" className="text-base font-bold text-[#1d3155]">Batas pengeluaran</h2>
                <p className="mt-1 text-[13px] text-slate-500">Notifikasi muncul saat pengeluaran mencapai batas bulanan.</p>
                <form className="mt-4" onSubmit={handleMonthlyLimitSubmit}>
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Batas bulanan
                    <span className="mt-1.5 flex h-10 items-center rounded-md border border-slate-200 px-3 focus-within:border-blue-400">
                      <span className="mr-2 font-normal text-slate-500">Rp</span>
                      <input
                        required
                        inputMode="numeric"
                        aria-label="Batas pengeluaran bulanan"
                        disabled={isLoading || isSavingLimit}
                        value={monthlyLimit ? new Intl.NumberFormat('id-ID').format(Number(monthlyLimit)) : ''}
                        onChange={(event) => { setMonthlyLimit(event.target.value.replace(/\D/g, '')); setLimitMessage(''); setLimitError(''); }}
                        className="min-w-0 w-full bg-transparent text-[13px] font-normal text-slate-600 outline-none"
                      />
                    </span>
                  </label>
                  <button type="submit" disabled={isLoading || isSavingLimit || !monthlyLimit} className="mt-4 rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                    {isSavingLimit ? 'Menyimpan...' : 'Simpan batas'}
                  </button>
                  {limitMessage && <p role="status" className="mt-2 text-[13px] text-blue-700">{limitMessage}</p>}
                  {limitError && <p role="alert" className="mt-2 text-[13px] text-red-600">{limitError}</p>}
                </form>
              </section>
            </div>
            </DeferredSection>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SettingsPage;
