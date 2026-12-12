import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  LayoutDashboard,
  Plus,
  Receipt,
  Settings,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfileUsername } from '../hooks/useProfileUsername';
import MobileNavigation from '../components/LazyMobileNavigation';
import ProfileDropdown from '../components/ProfileDropdown';
import UnreadNotificationBadge from '../components/UnreadNotificationBadge';
import { DeferredSection, SkeletonBlock } from '../components/LoadingStates';
import {
  getCurrentMonthInJakarta,
  getDateInJakarta,
  getTodayInJakarta,
  loadTransactions,
  TransactionRecord,
} from '../services/transactions';

const MonthlyLimitAlert = lazy(() => import('../components/MonthlyLimitAlert'));

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, active: true, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses' },
  { label: 'Notifikasi', icon: Bell, to: '/notifications' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const formatCurrency = (amount: number) =>
  `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;

const formatCompactCurrency = (amount: number) =>
  `Rp${new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(amount)}`;

const formatDate = (datetime: string) =>
  new Date(`${getDateInJakarta(datetime)}T00:00:00+07:00`).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  });

type CashflowDay = {
  date: string;
  label: string;
  income: number;
  expense: number;
};

const getRecentCashflow = (transactions: TransactionRecord[], today: string): CashflowDay[] => {
  const [year, month, day] = today.split('-').map(Number);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day - 6 + index));
    return {
      date: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', timeZone: 'UTC' }),
      income: 0,
      expense: 0,
    };
  });
  const daysByDate = new Map(days.map((day) => [day.date, day]));

  transactions.forEach((transaction) => {
    const day = daysByDate.get(getDateInJakarta(transaction.datetime));
    if (!day) return;
    if (transaction.direction === 'Pemasukan') day.income += transaction.amount;
    else day.expense += transaction.amount;
  });

  return days;
};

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

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    displayName,
    isLoading: isCheckingSession,
    errorMessage,
    monthlyLimit,
    userId,
  } = useProfileUsername();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [transactionsError, setTransactionsError] = useState('');
  const [limitAlertDismissal, setLimitAlertDismissal] = useState<{ key: string; dismissed: boolean } | null>(null);
  const [closedLimitAlertKey, setClosedLimitAlertKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadDashboardTransactions = async () => {
      try {
        const result = await loadTransactions();
        if (active) {
          setTransactions(result);
          setTransactionsError('');
        }
      } catch (error) {
        if (active) {
          setTransactionsError(error instanceof Error ? error.message : 'Gagal memuat transaksi.');
        }
      } finally {
        if (active) setIsLoadingTransactions(false);
      }
    };

    void loadDashboardTransactions();
    return () => {
      active = false;
    };
  }, []);

  const currentMonth = getCurrentMonthInJakarta();
  const limitAlertDismissalKey = userId
    ? `finance-report-limit-alert-dismissed:${userId}:${currentMonth}`
    : null;
  const today = getTodayInJakarta();
  useEffect(() => {
    if (!limitAlertDismissalKey) return;
    setLimitAlertDismissal({
      key: limitAlertDismissalKey,
      dismissed: localStorage.getItem(limitAlertDismissalKey) === 'true',
    });
  }, [limitAlertDismissalKey]);

  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${currentMonth}-01T00:00:00+07:00`));
  const financialSummary = useMemo(() => {
    let balance = 0;
    let income = 0;
    let expense = 0;
    transactions.forEach((transaction) => {
      const signedAmount = transaction.direction === 'Pemasukan' ? transaction.amount : -transaction.amount;
      balance += signedAmount;
      if (getDateInJakarta(transaction.datetime).startsWith(currentMonth)) {
        if (transaction.direction === 'Pemasukan') income += transaction.amount;
        else expense += transaction.amount;
      }
    });
    return { balance, income, expense };
  }, [transactions, currentMonth]);
  const cashflow = useMemo(() => getRecentCashflow(transactions, today), [transactions, today]);
  const weeklyMaximum = Math.max(1, ...cashflow.map(({ income, expense }) => Math.max(income, expense)));
  const chartMaximum = Math.ceil(weeklyMaximum / 4) * 4;
  const budgetUsedPercent = monthlyLimit ? Math.round((financialSummary.expense / monthlyLimit) * 100) : 0;
  const budgetRingPercent = Math.min(100, Math.max(0, budgetUsedPercent));
  const displayFinancialValue = (amount: number) =>
    isLoadingTransactions ? 'Memuat...' : transactionsError ? '—' : formatCurrency(amount);
  const budgetRemaining = monthlyLimit === null ? null : monthlyLimit - financialSummary.expense;
  const showMonthlyLimitAlert =
    !isLoadingTransactions &&
    !transactionsError &&
    monthlyLimit !== null &&
    financialSummary.expense > monthlyLimit &&
    limitAlertDismissalKey !== null &&
    limitAlertDismissal?.key === limitAlertDismissalKey &&
    !limitAlertDismissal.dismissed &&
    closedLimitAlertKey !== limitAlertDismissalKey;
  const closeMonthlyLimitAlert = (dontShowAgain: boolean) => {
    if (!limitAlertDismissalKey) return;
    if (dontShowAgain) {
      localStorage.setItem(limitAlertDismissalKey, 'true');
      setLimitAlertDismissal({ key: limitAlertDismissalKey, dismissed: true });
    }
    setClosedLimitAlertKey(limitAlertDismissalKey);
  };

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
          {navigation.map(({ label, icon: Icon, active, to }) => {
            const className = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] ${
              active ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-500'
            }`;
            const content = (
              <>
                <Icon size={17} strokeWidth={1.8} />
                <span className="flex-1">{label}</span>
                {label === 'Notifikasi' && <UnreadNotificationBadge />}
              </>
            );

            return to ? (
              <Link
                key={label}
                to={to}
                aria-current={active ? 'page' : undefined}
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
          <div className="flex items-center gap-3">
            <MobileNavigation />
            <div className="hidden text-xs text-slate-400 sm:block">
              Dashboard <span className="px-2">/</span>
              <span className="font-semibold text-slate-700">Ringkasan</span>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="/notifications" aria-label="Notifikasi" className="relative text-slate-500 hover:text-blue-700">
              <Bell size={19} />
            </Link>
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={displayName} />
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#172d4d] sm:text-[28px]">Ringkasan</h1>
              <p className="mt-1.5 text-xs text-slate-500">Pantau kondisi keuangan Anda hari ini.</p>
              {transactionsError && <p role="alert" className="mt-2 text-[10px] text-red-600">Gagal memuat data transaksi: {transactionsError}</p>}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 shadow-sm"
              >
                <CalendarDays size={15} />
                {monthLabel}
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
              <p className="mt-4 text-2xl font-bold tracking-tight">{displayFinancialValue(financialSummary.balance)}</p>
              <p className="mt-2 text-[11px] text-blue-100">Saldo dari seluruh transaksi</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Pemasukan</p>
                <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><ArrowDownRight size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-[#172d4d]">{displayFinancialValue(financialSummary.income)}</p>
              <p className="mt-2 text-[11px] text-slate-400">Total pemasukan {monthLabel}</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Pengeluaran</p>
                <span className="rounded-lg bg-rose-50 p-2 text-rose-500"><ArrowUpRight size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-[#172d4d]">{displayFinancialValue(financialSummary.expense)}</p>
              <p className="mt-2 text-[11px] text-slate-400">Total pengeluaran {monthLabel}</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Anggaran Bulanan</p>
                <span className="rounded-lg bg-amber-50 p-2 text-amber-600"><CircleDollarSign size={17} /></span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-[#172d4d]">
                {monthlyLimit === null ? '—' : formatCurrency(monthlyLimit)}
              </p>
              <p className="mt-2 text-[11px] text-slate-400">Batas pengeluaran dari profil</p>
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
                  {[1, 0.75, 0.5, 0.25, 0].map((scale) => (
                    <span key={scale}>{formatCompactCurrency(chartMaximum * scale)}</span>
                  ))}
                </div>
                <div className="relative min-w-0 flex-1">
                  <div className="absolute inset-0 mb-5 flex flex-col justify-between">
                    {[0, 1, 2, 3, 4].map((line) => <div key={line} className="border-t border-dashed border-slate-100" />)}
                  </div>
                  <div className="relative flex h-[178px] items-end justify-around pb-5">
                    {isLoadingTransactions ? (
                      <p className="mb-16 w-full text-center text-[10px] text-slate-400">Memuat arus kas...</p>
                    ) : transactionsError ? (
                      <p className="mb-16 w-full text-center text-[10px] text-red-500">Arus kas tidak tersedia.</p>
                    ) : cashflow.map(({ date, label, income, expense }) => (
                      <div key={date} className="flex h-full flex-1 flex-col items-center justify-end">
                        <div className="flex h-[142px] items-end gap-1">
                          <span
                            title={`${label}: pemasukan ${formatCurrency(income)}`}
                            className="w-3 rounded-t bg-blue-600 sm:w-5"
                            style={{ height: income ? `${Math.max(2, (income / chartMaximum) * 100)}%` : '0%' }}
                          />
                          <span
                            title={`${label}: pengeluaran ${formatCurrency(expense)}`}
                            className="w-3 rounded-t bg-blue-200 sm:w-5"
                            style={{ height: expense ? `${Math.max(2, (expense / chartMaximum) * 100)}%` : '0%' }}
                          />
                        </div>
                        <span className="mt-2 text-[9px] text-slate-400">{label}</span>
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
                  aria-label={`Anggaran terpakai ${isLoadingTransactions || transactionsError || monthlyLimit === null ? 'tidak diketahui' : `${budgetUsedPercent} persen`}`}
                  className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
                  style={{ background: `conic-gradient(#2563eb 0 ${budgetRingPercent}%, #e8eef8 ${budgetRingPercent}% 100%)` }}
                >
                  <div className="flex h-[82px] w-[82px] flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-xl font-bold text-[#172d4d]">
                      {isLoadingTransactions || transactionsError || monthlyLimit === null ? '—' : `${budgetUsedPercent}%`}
                    </span>
                    <span className="text-[9px] text-slate-400">terpakai</span>
                  </div>
                </div>
                <div className="space-y-3 text-[11px]">
                  <div>
                    <p className="text-slate-400">Sudah digunakan</p>
                    <p className="mt-0.5 font-bold text-[#213453]">{displayFinancialValue(financialSummary.expense)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Sisa anggaran</p>
                    <p className={`mt-0.5 font-bold ${budgetRemaining !== null && budgetRemaining < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {budgetRemaining === null || isLoadingTransactions || transactionsError
                        ? '—'
                        : budgetRemaining < 0
                          ? `Melebihi ${formatCurrency(Math.abs(budgetRemaining))}`
                          : formatCurrency(budgetRemaining)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-6 rounded-lg bg-blue-50 px-3 py-2.5 text-[10px] leading-relaxed text-blue-800">
                {transactionsError
                  ? 'Data penggunaan anggaran tidak dapat dimuat.'
                  : monthlyLimit === null
                    ? 'Batas anggaran bulanan belum tersedia.'
                    : budgetRemaining !== null && budgetRemaining < 0
                      ? `Pengeluaran telah melebihi batas bulanan sebesar ${formatCurrency(Math.abs(budgetRemaining))}.`
                      : `Sisa batas bulanan ${budgetRemaining === null ? '—' : formatCurrency(budgetRemaining)}.`}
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
                <button type="button" onClick={() => navigate('/transactions')} className="text-[11px] font-semibold text-blue-700">Lihat semua</button>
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
                    {isLoadingTransactions && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-[10px] text-slate-400">Memuat transaksi...</td>
                      </tr>
                    )}
                    {!isLoadingTransactions && !transactionsError && transactions.slice(0, 3).map((transaction) => {
                      const isIncome = transaction.direction === 'Pemasukan';
                      return (
                      <tr key={transaction.id} className="border-b border-slate-50 last:border-0">
                        <td className="py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                              {isIncome ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
                            </span>
                            <span className="whitespace-nowrap text-[11px] font-semibold text-slate-700">{transaction.description || 'Tanpa deskripsi'}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap py-3.5 text-[10px] text-slate-500">{transaction.category}</td>
                        <td className="whitespace-nowrap py-3.5 text-[10px] text-slate-500">{formatDate(transaction.datetime)}</td>
                        <td className={`whitespace-nowrap py-3.5 text-right text-[11px] font-semibold ${isIncome ? 'text-emerald-600' : 'text-slate-700'}`}>
                          {isIncome ? '+' : '−'} {formatCurrency(transaction.amount)}
                        </td>
                      </tr>
                    );})}
                    {!isLoadingTransactions && !transactionsError && transactions.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-[10px] text-slate-400">Belum ada transaksi.</td>
                      </tr>
                    )}
                    {!isLoadingTransactions && transactionsError && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-[10px] text-red-500">Transaksi tidak dapat dimuat.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </article>
          </DeferredSection>
          <p className="mt-6 text-center text-[10px] text-slate-400">
            Data keuangan mengikuti transaksi Anda. Informasi pasar masih berupa contoh.
          </p>
        </main>
      </div>
      {showMonthlyLimitAlert && (
        <Suspense fallback={null}>
          <MonthlyLimitAlert
            amount={financialSummary.expense}
            limit={monthlyLimit ?? 0}
            onClose={closeMonthlyLimitAlert}
          />
        </Suspense>
      )}
    </div>
  );
};

export default DashboardPage;
