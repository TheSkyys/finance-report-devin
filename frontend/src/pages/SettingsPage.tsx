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
import { AppLanguage, getAppLanguage, setAppLanguage } from '../services/appLanguage';

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses' },
  { label: 'Notifikasi', icon: Bell, to: '/notifications' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp, to: '/market' },
  { label: 'Pengaturan', icon: SettingsIcon, to: '/settings', active: true },
];

const SettingsPage: React.FC = () => {
  const {
    displayName,
    errorMessage,
    isLoading,
    fullName: accountFullName,
    email: accountEmail,
    monthlyLimit: profileMonthlyLimit,
  } = useProfileUsername();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [language, setLanguage] = useState<AppLanguage>(getAppLanguage);
  const [currency, setCurrency] = useState('IDR');
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [preferencesMessage, setPreferencesMessage] = useState('');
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

  useEffect(() => {
    setFullName(accountFullName);
    setEmail(accountEmail);
  }, [accountFullName, accountEmail]);

  const showLocalPreview = (
    event: FormEvent<HTMLFormElement>,
    setMessage: (message: string) => void,
    message: string
  ) => {
    event.preventDefault();
    setMessage(message);
  };

  const handlePasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordMessage('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setPasswordMessage('Formulir valid. Kata sandi belum diubah karena halaman ini belum terhubung ke backend.');
  };

  const handleMonthlyLimitSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLimitMessage('');
    setLimitError('');
    setIsSavingLimit(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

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
          <p className="mt-1 text-sm font-bold text-[#213453]">Jakarta, WIB</p>
          <p className="mt-1 text-[11px] text-slate-400">UTC +7</p>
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
              <form className="mt-4 space-y-4" onSubmit={(event) => showLocalPreview(event, setProfileMessage, 'Pratinjau profil diperbarui. Perubahan belum disimpan.')}>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Nama lengkap
                  <input required value={fullName} onChange={(event) => { setFullName(event.target.value); setProfileMessage(''); }} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal text-slate-600 outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Email
                  <input required type="email" value={email} onChange={(event) => { setEmail(event.target.value); setProfileMessage(''); }} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal text-slate-600 outline-none focus:border-blue-400" />
                </label>
                <button type="submit" className="rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700">Simpan profil</button>
                {profileMessage && <p role="status" className="text-[13px] text-blue-700">{profileMessage}</p>}
              </form>
            </section>
            </DeferredSection>

            <DeferredSection className="min-w-0" fallback={settingsCardSkeleton}>
            <section aria-labelledby="password-title" className="h-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="password-title" className="text-base font-bold text-[#1d3155]">Kata sandi</h2>
              <p className="mt-1 text-[13px] text-slate-500">Gunakan kata sandi baru yang kuat dan unik.</p>
              <form className="mt-4 space-y-4" onSubmit={handlePasswordSubmit}>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Kata sandi saat ini
                  <input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => { setCurrentPassword(event.target.value); setPasswordMessage(''); }} placeholder="••••••••••" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Kata sandi baru
                  <input required type="password" minLength={8} autoComplete="new-password" value={newPassword} onChange={(event) => { setNewPassword(event.target.value); setPasswordMessage(''); }} placeholder="Masukkan kata sandi baru" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Konfirmasi kata sandi
                  <input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setPasswordMessage(''); }} placeholder="Ulangi kata sandi baru" className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <button type="submit" className="rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700">Ubah kata sandi</button>
                {passwordMessage && <p role={passwordMessage.startsWith('Konfirmasi') ? 'alert' : 'status'} className={`text-[13px] ${passwordMessage.startsWith('Konfirmasi') ? 'text-red-600' : 'text-blue-700'}`}>{passwordMessage}</p>}
              </form>
            </section>
            </DeferredSection>

            <DeferredSection className="min-w-0" fallback={settingsCardSkeleton}>
            <section aria-labelledby="preferences-title" className="h-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="preferences-title" className="text-base font-bold text-[#1d3155]">Preferensi</h2>
              <p className="mt-1 text-[13px] text-slate-500">Bahasa dan format tampilan dashboard.</p>
              <form className="mt-4" onSubmit={(event) => showLocalPreview(event, setPreferencesMessage, 'Pratinjau preferensi diperbarui. Perubahan belum disimpan.')}>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Bahasa
                  <select value={language} onChange={(event) => { const selectedLanguage = event.target.value === 'en' ? 'en' : 'id'; setLanguage(selectedLanguage); setAppLanguage(selectedLanguage); setPreferencesMessage(''); }} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                    <option value="id">Bahasa Indonesia (ID)</option>
                    <option value="en">English (EN)</option>
                  </select>
                </label>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Mata uang
                    <select value={currency} onChange={(event) => { setCurrency(event.target.value); setPreferencesMessage(''); }} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                      <option value="IDR">IDR - Rupiah</option>
                      <option value="USD">USD - Dollar AS</option>
                    </select>
                  </label>
                  <label className="block text-[13px] font-semibold text-slate-800">
                    Zona waktu
                    <select value={timezone} onChange={(event) => { setTimezone(event.target.value); setPreferencesMessage(''); }} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal text-slate-600">
                      <option value="Asia/Jakarta">Asia/Jakarta · WIB</option>
                      <option value="Asia/Makassar">Asia/Makassar · WITA</option>
                      <option value="Asia/Jayapura">Asia/Jayapura · WIT</option>
                    </select>
                  </label>
                </div>
                <button type="submit" className="mt-4 rounded-md bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-blue-700">Simpan preferensi</button>
                {preferencesMessage && <p role="status" className="mt-2 text-[13px] text-blue-700">{preferencesMessage}</p>}
              </form>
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
