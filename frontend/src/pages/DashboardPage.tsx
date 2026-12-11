import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Plus,
  Receipt,
  Settings,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, active: true },
  { label: 'Transaksi', icon: Receipt },
  { label: 'Pemasukan', icon: ArrowDownRight },
  { label: 'Pengeluaran', icon: ArrowUpRight },
  { label: 'Notifikasi', icon: Bell, count: '2' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp },
  { label: 'Pengaturan', icon: Settings },
];

const cashflow = [
  { day: '03 Des', income: 8, expense: 4 },
  { day: '04 Des', income: 12, expense: 6 },
  { day: '05 Des', income: 16, expense: 5 },
  { day: '06 Des', income: 10, expense: 7 },
  { day: '07 Des', income: 13, expense: 6 },
  { day: '08 Des', income: 9, expense: 4 },
  { day: '09 Des', income: 12, expense: 5 },
];

const transactions = [
  { title: 'Gaji Bulanan', category: 'Pemasukan', date: '09 Des 2026', amount: '+ Rp8.500.000', income: true },
  { title: 'Belanja Bulanan', category: 'Kebutuhan', date: '08 Des 2026', amount: '- Rp1.250.000', income: false },
  { title: 'Freelance Project', category: 'Pemasukan', date: '07 Des 2026', amount: '+ Rp2.000.000', income: true },
];

const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div aria-hidden="true" className={`animate-pulse motion-reduce:animate-none rounded bg-slate-200 ${className}`} />
);

const DashboardPanelSkeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div aria-hidden="true" className={`min-h-[280px] rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6 ${className}`}>
    <SkeletonBlock className="h-4 w-32" />
    <SkeletonBlock className="mt-2 h-3 w-48 max-w-full" />
    <SkeletonBlock className="mt-7 h-36 w-full" />
  </div>
);

const DashboardSummarySkeleton: React.FC = () => (
  <div aria-hidden="true" className="min-h-[140px] rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
    <SkeletonBlock className="h-3 w-24" />
    <SkeletonBlock className="mt-5 h-7 w-36 max-w-full" />
    <SkeletonBlock className="mt-3 h-3 w-28" />
  </div>
);

const DashboardSkeleton: React.FC = () => (
  <div aria-label="Memuat dashboard" aria-busy="true" className="min-h-screen bg-[#f6f8fc]">
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-5 border-r border-slate-100 bg-white px-6 py-7 lg:flex">
      <SkeletonBlock className="h-10 w-40" />
      <div className="mt-8 space-y-4">
        {navigation.map(({ label }) => <SkeletonBlock key={label} className="h-9 w-full" />)}
      </div>
    </aside>
    <div className="lg:pl-64">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-9 w-36 rounded-full" />
      </header>
      <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
        <div className="mb-6 flex items-end justify-between">
          <div><SkeletonBlock className="h-7 w-40" /><SkeletonBlock className="mt-2 h-3 w-56" /></div>
          <SkeletonBlock className="h-10 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <DashboardSummarySkeleton key={index} />)}
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,1fr)]">
          <DashboardPanelSkeleton />
          <DashboardPanelSkeleton />
        </div>
      </main>
    </div>
  </div>
);

const DeferredSection: React.FC<{
  className: string;
  fallback: React.ReactNode;
  children: React.ReactNode;
}> = ({ className, fallback, children }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isVisible || !sectionRef.current) return;

    if (!('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '250px 0px' });

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <section ref={sectionRef} className={className} aria-busy={!isVisible}>
      {isVisible ? children : fallback}
    </section>
  );
};

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [displayName, setDisplayName] = useState('Pengguna');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    setIsSigningOut(true);
    setLogoutError('');

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate('/', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Tidak dapat logout.');
      setIsSigningOut(false);
    }
  };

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

        const { data: profile } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', data.user.id)
          .maybeSingle();

        if (active) {
          const username = profile?.username;
          setDisplayName(
            username ? username.charAt(0).toUpperCase() + username.slice(1) : 'Pengguna'
          );
        }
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

  if (isCheckingSession) {
    return <DashboardSkeleton />;
  }

  if (errorMessage) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p role="alert" className="text-sm text-red-600">{errorMessage}</p>
        <button
          type="button"
          onClick={() => navigate('/', { replace: true })}
          className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Kembali ke login
        </button>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#213453]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-100 bg-white px-5 py-6 lg:flex">
        <Link to="/dashboard" className="flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
            <TrendingUp size={21} />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-wide text-[#142847]">FINANCE</span>
            <span className="block text-[10px] leading-tight text-slate-500">&amp; Market Dashboard</span>
          </span>
        </Link>

        <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Menu utama
        </p>
        <nav aria-label="Navigasi utama" className="space-y-1">
          {navigation.map(({ label, icon: Icon, active, count }) => {
            const className = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] ${
              active ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-500'
            }`;
            const content = (
              <>
                <Icon size={17} strokeWidth={1.8} />
                <span className="flex-1">{label}</span>
                {count && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-100 px-1 text-[10px] font-bold text-blue-700">
                    {count}
                  </span>
                )}
              </>
            );

            return ['Transaksi', 'Pemasukan', 'Pengeluaran', 'Pengaturan'].includes(label) ? (
              <Link
                key={label}
                to={
                  label === 'Transaksi'
                    ? '/transactions'
                    : label === 'Pemasukan'
                      ? '/income'
                      : label === 'Pengeluaran'
                        ? '/expenses'
                        : '/settings'
                }
                className={className}
              >
                {content}
              </Link>
            ) : (
              <div key={label} aria-current={active ? 'page' : undefined} className={className}>
                {content}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] font-semibold text-slate-500">Waktu lokal</p>
          <p className="mt-1 text-sm font-bold text-[#213453]">Jakarta, WIB</p>
          <p className="mt-1 text-[11px] text-slate-400">UTC +7</p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="flex min-h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
          <div className="text-xs text-slate-400">
            Dashboard <span className="px-2">/</span>
            <span className="font-semibold text-slate-700">Ringkasan</span>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <button type="button" aria-label="Notifikasi" className="relative text-slate-500">
              <Bell size={19} />
              <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
            </button>
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <div className="relative">
              <button
                type="button"
                aria-expanded={isProfileMenuOpen}
                aria-controls="profile-menu"
                onClick={() => setIsProfileMenuOpen((isOpen) => !isOpen)}
                className="flex items-center gap-2.5 rounded-lg text-left focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                  {displayName.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:block">
                  <span className="block max-w-40 truncate text-xs font-semibold text-slate-700">{displayName}</span>
                  <span className="block text-[10px] text-slate-400">Akun personal</span>
                </span>
                <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
              </button>
              {isProfileMenuOpen && (
                <div id="profile-menu" className="absolute right-0 top-full z-30 mt-2 w-48 rounded-lg border border-slate-100 bg-white p-2 shadow-lg">
                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <LogOut size={16} />
                    {isSigningOut ? 'Logout...' : 'Logout'}
                  </button>
                  {logoutError && <p role="alert" className="px-3 py-2 text-xs text-red-600">{logoutError}</p>}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#172d4d] sm:text-[28px]">Ringkasan</h1>
              <p className="mt-1.5 text-xs text-slate-500">Pantau kondisi keuangan Anda hari ini.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 shadow-sm"
              >
                <CalendarDays size={15} />
                {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                <ChevronDown size={13} className="text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                className="flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Transaksi</span>
              </button>
            </div>
          </div>

          <section aria-label="Ringkasan keuangan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl bg-[#173b75] p-5 text-white shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-blue-100">Total Saldo</p>
                <span className="rounded-lg bg-white/10 p-2"><Wallet size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight">Rp18.450.000</p>
              <p className="mt-2 text-[11px] text-blue-100">Saldo dari seluruh akun</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Pemasukan</p>
                <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><ArrowDownRight size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-[#172d4d]">Rp24.500.000</p>
              <p className="mt-2 flex items-center gap-1 text-[11px] text-emerald-600">
                <ArrowUpRight size={13} /> 8,2% <span className="text-slate-400">dari bulan lalu</span>
              </p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Pengeluaran</p>
                <span className="rounded-lg bg-rose-50 p-2 text-rose-500"><ArrowUpRight size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-[#172d4d]">Rp6.050.000</p>
              <p className="mt-2 flex items-center gap-1 text-[11px] text-emerald-600">
                <ArrowDownRight size={13} /> 3,4% <span className="text-slate-400">lebih hemat</span>
              </p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Anggaran Bulanan</p>
                <span className="rounded-lg bg-amber-50 p-2 text-amber-600"><CircleDollarSign size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-[#172d4d]">Rp1.000.000</p>
              <p className="mt-2 text-[11px] text-slate-400">Sisa anggaran bulan ini</p>
            </article>
          </section>

          <DeferredSection
            className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,1fr)]"
            fallback={<><DashboardPanelSkeleton /><DashboardPanelSkeleton /></>}
          >
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#213453]">Arus Kas</h2>
                  <p className="mt-1 text-[11px] text-slate-400">Pemasukan dan pengeluaran mingguan</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-blue-600" />Pemasukan</span>
                  <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-blue-200" />Pengeluaran</span>
                </div>
              </div>
              <div className="mt-5 flex">
                <div className="flex h-[178px] flex-col justify-between pb-5 pr-3 text-[9px] text-slate-400">
                  <span>Rp16jt</span><span>Rp12jt</span><span>Rp8jt</span><span>Rp4jt</span><span>Rp0</span>
                </div>
                <div className="relative min-w-0 flex-1">
                  <div className="absolute inset-0 mb-5 flex flex-col justify-between">
                    {[0, 1, 2, 3, 4].map((line) => <div key={line} className="border-t border-dashed border-slate-100" />)}
                  </div>
                  <div className="relative flex h-[178px] items-end justify-around pb-5">
                    {cashflow.map(({ day, income, expense }) => (
                      <div key={day} className="flex h-full flex-1 flex-col items-center justify-end">
                        <div className="flex h-[142px] items-end gap-1">
                          <span
                            title={`${day}: pemasukan Rp${income} juta`}
                            className="w-3 rounded-t bg-blue-600 sm:w-5"
                            style={{ height: `${(income / 16) * 100}%` }}
                          />
                          <span
                            title={`${day}: pengeluaran Rp${expense} juta`}
                            className="w-3 rounded-t bg-blue-200 sm:w-5"
                            style={{ height: `${(expense / 16) * 100}%` }}
                          />
                        </div>
                        <span className="mt-2 text-[9px] text-slate-400">{day}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#213453]">Anggaran Bulanan</h2>
                  <p className="mt-1 text-[11px] text-slate-400">Penggunaan anggaran bulan ini</p>
                </div>
                <button type="button" aria-label="Opsi anggaran" className="text-lg leading-none text-slate-400">···</button>
              </div>
              <div className="mt-7 flex items-center gap-5">
                <div
                  role="img"
                  aria-label="Anggaran terpakai 65 persen"
                  className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
                  style={{ background: 'conic-gradient(#2563eb 0 65%, #e8eef8 65% 100%)' }}
                >
                  <div className="flex h-[82px] w-[82px] flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-xl font-bold text-[#172d4d]">65%</span>
                    <span className="text-[9px] text-slate-400">terpakai</span>
                  </div>
                </div>
                <div className="space-y-3 text-[11px]">
                  <div><p className="text-slate-400">Sudah digunakan</p><p className="mt-0.5 font-bold text-[#213453]">Rp650.000</p></div>
                  <div><p className="text-slate-400">Sisa anggaran</p><p className="mt-0.5 font-bold text-emerald-600">Rp350.000</p></div>
                </div>
              </div>
              <div className="mt-6 rounded-lg bg-blue-50 px-3 py-2.5 text-[10px] leading-relaxed text-blue-800">
                Anda masih memiliki 35% anggaran bulanan. Pertahankan pengeluaran Anda.
              </div>
            </article>
          </DeferredSection>

          <DeferredSection
            className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)]"
            fallback={<><DashboardPanelSkeleton /><DashboardPanelSkeleton /></>}
          >
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#213453]">Ikhtisar Pasar</h2>
                  <p className="mt-1 text-[11px] text-slate-400">Informasi pasar pilihan</p>
                </div>
                <span className="rounded-md bg-slate-50 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Data contoh</span>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-50 text-[10px] font-bold text-amber-600">Au</span>
                    <div><p className="text-xs font-semibold">Emas</p><p className="text-[10px] text-slate-400">Per gram</p></div>
                  </div>
                  <div className="text-right"><p className="text-xs font-semibold">Rp1.250.000</p><p className="mt-1 text-[10px] text-emerald-600">+0,8%</p></div>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-[10px] font-bold text-blue-600">IH</span>
                    <div><p className="text-xs font-semibold">IHSG</p><p className="text-[10px] text-slate-400">Indeks saham</p></div>
                  </div>
                  <div className="text-right"><p className="text-xs font-semibold">7.245,32</p><p className="mt-1 text-[10px] text-rose-500">-0,3%</p></div>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-50 text-[10px] font-bold text-violet-600">₿</span>
                    <div><p className="text-xs font-semibold">Bitcoin</p><p className="text-[10px] text-slate-400">BTC / IDR</p></div>
                  </div>
                  <div className="text-right"><p className="text-xs font-semibold">Rp1,52 M</p><p className="mt-1 text-[10px] text-emerald-600">+2,1%</p></div>
                </div>
              </div>
              <button type="button" className="mt-2 flex w-full items-center justify-center gap-1 border-t border-slate-100 pt-4 text-[11px] font-semibold text-blue-700">
                Lihat ikhtisar pasar <ArrowRight size={13} />
              </button>
            </article>

            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#213453]">Transaksi Terakhir</h2>
                  <p className="mt-1 text-[11px] text-slate-400">Aktivitas keuangan terbaru</p>
                </div>
                <button type="button" className="text-[11px] font-semibold text-blue-700">Lihat semua</button>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[9px] uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">Transaksi</th>
                      <th className="pb-3 font-semibold">Kategori</th>
                      <th className="pb-3 font-semibold">Tanggal</th>
                      <th className="pb-3 text-right font-semibold">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map(({ title, category, date, amount, income }) => (
                      <tr key={title} className="border-b border-slate-50 last:border-0">
                        <td className="py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${income ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                              {income ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
                            </span>
                            <span className="whitespace-nowrap text-[11px] font-semibold text-slate-700">{title}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap py-3.5 text-[10px] text-slate-500">{category}</td>
                        <td className="whitespace-nowrap py-3.5 text-[10px] text-slate-500">{date}</td>
                        <td className={`whitespace-nowrap py-3.5 text-right text-[11px] font-semibold ${income ? 'text-emerald-600' : 'text-slate-700'}`}>{amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          </DeferredSection>
          <p className="mt-6 text-center text-[10px] text-slate-400">
            Data keuangan dan pasar pada tampilan ini masih berupa contoh.
          </p>
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;
