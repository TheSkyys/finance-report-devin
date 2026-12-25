import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfileUsername } from '../hooks/useProfileUsername';
import { useMarketData } from '../hooks/useMarketData';
import { navigation } from '../components/MobileNavigation';
import MobileNavigation from '../components/LazyMobileNavigation';
import DesktopSidebarToggle from '../components/DesktopSidebarToggle';
import NotificationBell from '../components/NotificationBell';
import ProfileDropdown from '../components/ProfileDropdown';
import UnreadNotificationBadge from '../components/UnreadNotificationBadge';
import { DeferredSection, SkeletonBlock } from '../components/LoadingStates';
import {
  getCurrentMonthInJakarta,
  getDateInJakarta,
  loadTransactions,
  TransactionRecord,
} from '../services/transactions';

const MonthlyLimitAlert = lazy(() => import('../components/MonthlyLimitAlert'));

type CashflowDay = {
  date: string;
  label: string;
  income: number;
  expense: number;
};

const getRecentCashflow = (transactions: TransactionRecord[], today: string, locale: string, timezone: string): CashflowDay[] => {
  const [year, month, day] = today.split('-').map(Number);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1, day - 6 + index));
    return {
      date: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString(locale, { day: '2-digit', month: 'short', timeZone: 'UTC' }),
      income: 0,
      expense: 0,
    };
  });
  const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: timezone });
  const daysByDate = new Map(days.map((day) => [day.date, day]));

  transactions.forEach((transaction) => {
    const day = daysByDate.get(localDate.format(new Date(transaction.datetime)));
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
        {navigation.map(({ label }) => <SkeletonBlock key={label.id} className="h-9 w-full" />)}
      </div>
    </aside>
    <div className="lg:pl-64">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-9 w-36 rounded-full" />
      </header>
      <main className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-[1500px] flex-col px-4 py-7 sm:px-8 sm:py-9">
        <div className="mb-6 flex items-end justify-between">
          <div><SkeletonBlock className="h-7 w-40" /><SkeletonBlock className="mt-2 h-3 w-56" /></div>
          <SkeletonBlock className="h-10 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <DashboardSummarySkeleton key={index} />)}
        </div>
        <div className="mt-5 grid grow grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]">
          <DashboardPanelSkeleton />
          <DashboardPanelSkeleton />
        </div>
      </main>
    </div>
  </div>
);

function DashboardMarketCard({ market, id }: { market: ReturnType<typeof useMarketData>; id: boolean }) {
  const { cards, date, isLoading, refetch } = market;
  if (isLoading) return <DashboardPanelSkeleton />;

  return (
    <article className="flex flex-col rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#213453]">{id ? 'Ikhtisar Pasar' : 'Market Overview'}</h2>
        {date && <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold uppercase text-blue-700">{date}</span>}
      </div>
      <div className="my-3 flex flex-1 flex-col divide-y divide-slate-100">
        {cards.map(({ key, label, unit, value, negative, change }) => (
          <div key={key} className="flex flex-1 flex-wrap items-center justify-between gap-2 py-4">
            <div className="flex items-center gap-2.5">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${key === 'IDR/gram' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                {key === 'IDR/gram' ? 'Au' : '$'}
              </span>
              <div>
                <p className="text-[13px] font-semibold">{label} · {key}</p>
                <p className="text-xs text-slate-400">{unit}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[13px] font-semibold">{value}</p>
              <p className={`mt-1 text-xs ${negative ? 'text-rose-500' : 'text-emerald-600'}`}>{change}</p>
            </div>
          </div>
        ))}
        {!date && <p role="alert" className="py-4 text-xs">
          {id ? 'Data pasar tidak tersedia.' : 'Market data unavailable.'} <button className="font-semibold text-blue-700" onClick={() => void refetch()}>{id ? 'Coba lagi' : 'Retry'}</button>
        </p>}
      </div>
      <Link to="/market" className="flex items-center justify-center gap-1 border-t border-slate-100 pt-4 text-[13px] font-semibold text-blue-700">
        {id ? 'Lihat ikhtisar pasar' : 'View market overview'} <ArrowRight size={13} />
      </Link>
    </article>
  );
}

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    displayName, preferences, localTime,
    isLoading: isCheckingSession,
    errorMessage,
    monthlyLimit,
    userId,
  } = useProfileUsername();
  const { language, timezone, currency } = preferences;
  const id = language === 'id';
  const locale = id ? 'id-ID' : 'en-US';
  const market = useMarketData(language);
  const rate = currency === 'USD' ? market.history[market.history.length - 1]?.['USD/IDR'] : undefined;
  const formatCurrency = (amount: number, compact = false) => {
    const options = compact ? { notation: 'compact' as const, maximumFractionDigits: 1 } : {};
    return rate
      ? (amount / rate).toLocaleString(locale, { style: 'currency', currency: 'USD', ...options })
      : 'Rp' + amount.toLocaleString(locale, options);
  };
  const formatDate = (datetime: string) => new Date(datetime).toLocaleDateString(locale, {
    day: '2-digit', month: 'short', timeZone: timezone,
  });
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
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: timezone }).format(new Date());
  useEffect(() => {
    if (!limitAlertDismissalKey) return;
    setLimitAlertDismissal({
      key: limitAlertDismissalKey,
      dismissed: localStorage.getItem(limitAlertDismissalKey) === 'true',
    });
  }, [limitAlertDismissalKey]);

  const monthLabel = new Intl.DateTimeFormat(locale, {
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
  const cashflow = useMemo(() => getRecentCashflow(transactions, today, locale, timezone), [transactions, today, locale, timezone]);
  const weeklyMaximum = Math.max(1, ...cashflow.map(({ income, expense }) => Math.max(income, expense)));
  const chartMaximum = Math.ceil(weeklyMaximum / 4) * 4;
  const budgetUsedPercent = monthlyLimit ? Math.round((financialSummary.expense / monthlyLimit) * 100) : 0;
  const budgetRingPercent = Math.min(100, Math.max(0, budgetUsedPercent));
  const displayFinancialValue = (amount: number) =>
    isLoadingTransactions ? (id ? 'Memuat...' : 'Loading...') : transactionsError ? '—' : formatCurrency(amount);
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

        <p className="desktop-sidebar-heading mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          {id ? 'Menu utama' : 'Main menu'}
        </p>
        <nav aria-label="Navigasi utama" className="space-y-1">
          {navigation.map(({ label, icon: Icon, to }) => {
            const active = to === '/dashboard';
            const className = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] ${
              active ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-500'
            }`;
            const content = (
              <>
                <Icon size={17} strokeWidth={1.8} />
                <span className="desktop-sidebar-label flex-1">{label[language]}</span>
                {to === '/notifications' && <UnreadNotificationBadge />}
              </>
            );

            return to ? (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={className}
              >
                {content}
              </Link>
            ) : (
              <div key={to} aria-current={active ? 'page' : undefined} className={className}>
                {content}
              </div>
            );
          })}
        </nav>

        <div className="desktop-sidebar-footer mt-auto rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] font-semibold text-slate-500">{id ? 'Waktu lokal' : 'Local time'}</p>
          <p className="mt-1 text-sm font-bold text-[#213453]">{localTime.city}, {localTime.zone}</p>
          <p className="mt-1 text-[11px] text-slate-400">UTC +{localTime.offset}</p>
        </div>
      </aside>

      <div className="desktop-content min-h-screen lg:pl-64">
        <header className="flex min-h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <MobileNavigation language={language} />
            <div className="hidden text-xs text-slate-400 sm:block">
              Dashboard <span className="px-2">/</span>
              <span className="font-semibold text-slate-700">{id ? 'Ringkasan' : 'Overview'}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <NotificationBell />
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={displayName} />
          </div>
        </header>

        <main className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-[1500px] flex-col px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#172d4d]">{id ? 'Ringkasan' : 'Overview'}</h1>
              <p className="mt-1.5 text-sm text-slate-500">{id ? 'Pantau kondisi keuangan Anda hari ini.' : 'Track your finances today.'}</p>
              {currency === 'USD' && !rate && !market.isLoading && (
                <p role="status" className="mt-1 text-xs text-amber-700">
                  {id ? 'Kurs USD tidak tersedia. Nilai ditampilkan dalam IDR.' : 'USD rate unavailable. Showing amounts in IDR.'}
                </p>
              )}
              {transactionsError && <p role="alert" className="mt-2 text-xs text-red-600">{id ? 'Gagal memuat data transaksi' : 'Could not load transactions'}: {transactionsError}</p>}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-600 shadow-sm"
              >
                <CalendarDays size={15} />
                {monthLabel}
                <ChevronDown size={13} className="text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                className="flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-800"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">{id ? 'Transaksi' : 'Transactions'}</span>
              </button>
            </div>
          </div>

          <section aria-label="Ringkasan keuangan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl bg-[#173b75] p-5 text-white shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-blue-100">{id ? 'Total Saldo' : 'Total Balance'}</p>
                <span className="rounded-lg bg-white/10 p-2"><Wallet size={17} /></span>
              </div>
              <p className="mt-4 break-words text-2xl font-bold tracking-tight">{displayFinancialValue(financialSummary.balance)}</p>
              <p className="mt-2 text-xs text-blue-100">{id ? 'Saldo dari seluruh transaksi' : 'Balance across all transactions'}</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-slate-500">{id ? 'Pemasukan' : 'Income'}</p>
                <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><ArrowDownRight size={17} /></span>
              </div>
              <p className="mt-4 break-words text-2xl font-bold tracking-tight text-[#172d4d]">{displayFinancialValue(financialSummary.income)}</p>
              <p className="mt-2 text-xs text-slate-400">{id ? 'Total pemasukan' : 'Total income for'} {monthLabel}</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-slate-500">{id ? 'Pengeluaran' : 'Expenses'}</p>
                <span className="rounded-lg bg-rose-50 p-2 text-rose-500"><ArrowUpRight size={17} /></span>
              </div>
              <p className="mt-4 break-words text-2xl font-bold tracking-tight text-[#172d4d]">{displayFinancialValue(financialSummary.expense)}</p>
              <p className="mt-2 text-xs text-slate-400">{id ? 'Total pengeluaran' : 'Total expenses for'} {monthLabel}</p>
            </article>
            <article className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-slate-500">{id ? 'Anggaran Bulanan' : 'Monthly Budget'}</p>
                <span className="rounded-lg bg-amber-50 p-2 text-amber-600"><CircleDollarSign size={17} /></span>
              </div>
              <p className="mt-4 break-words text-2xl font-bold tracking-tight text-[#172d4d]">
                {monthlyLimit === null ? '—' : formatCurrency(monthlyLimit)}
              </p>
              <p className="mt-2 text-xs text-slate-400">{id ? 'Batas pengeluaran dari profil' : 'Spending limit from your profile'}</p>
            </article>
          </section>

          <DeferredSection
            className="mt-5 grid grow grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]"
            fallback={<><DashboardPanelSkeleton /><DashboardPanelSkeleton /></>}
          >
            <article className="flex flex-col rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#213453]">{id ? 'Arus Kas' : 'Cash Flow'}</h2>
                  <p className="mt-1 text-xs text-slate-400">{id ? 'Pemasukan dan pengeluaran mingguan' : 'Weekly income and expenses'}</p>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-blue-600" />{id ? 'Pemasukan' : 'Income'}</span>
                  <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-blue-200" />{id ? 'Pengeluaran' : 'Expenses'}</span>
                </div>
              </div>
              <div className="mt-6 mb-10 flex min-h-40 flex-1 sm:mb-7">
                <div className="flex flex-col justify-between pr-2 text-[10px] sm:pr-3 sm:text-xs text-slate-400">
                  {[1, 0.75, 0.5, 0.25, 0].map((scale) => (
                    <span key={scale} className="flex h-0 items-center whitespace-nowrap">{formatCurrency(chartMaximum * scale, true)}</span>
                  ))}
                </div>
                <div className="relative min-w-0 flex-1">
                  <div className="absolute inset-0 flex flex-col justify-between">
                    {[0, 1, 2, 3, 4].map((line) => <div key={line} className="border-t border-dashed border-slate-100" />)}
                  </div>
                  <div className="absolute inset-0 flex items-end justify-around">
                    {isLoadingTransactions ? (
                      <p className="mb-16 w-full text-center text-xs text-slate-400">{id ? 'Memuat arus kas...' : 'Loading cash flow...'}</p>
                    ) : transactionsError ? (
                      <p className="mb-16 w-full text-center text-xs text-red-500">{id ? 'Arus kas tidak tersedia.' : 'Cash flow unavailable.'}</p>
                    ) : cashflow.map(({ date, label, income, expense }) => (
                      <div key={date} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                        <div className="flex h-full w-full items-end justify-center gap-0.5 sm:gap-1">
                          <span
                            title={`${label}${id ? ': pemasukan' : ': income'} ${formatCurrency(income)}`}
                            className="w-1/3 max-w-5 rounded-t bg-blue-600 sm:w-5"
                            style={{ height: income ? `${Math.max(2, (income / chartMaximum) * 100)}%` : '0%' }}
                          />
                          <span
                            title={`${label}${id ? ': pengeluaran' : ': expenses'} ${formatCurrency(expense)}`}
                            className="w-1/3 max-w-5 rounded-t bg-blue-200 sm:w-5"
                            style={{ height: expense ? `${Math.max(2, (expense / chartMaximum) * 100)}%` : '0%' }}
                          />
                        </div>
                        <span className="absolute top-full mt-2 w-full text-center text-[10px] text-slate-400 sm:text-xs">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>

            <article className="flex flex-col rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#213453]">{id ? 'Anggaran Bulanan' : 'Monthly Budget'}</h2>
                  <p className="mt-1 text-xs text-slate-400">{id ? 'Penggunaan anggaran bulan ini' : 'Budget usage this month'}</p>
                </div>
                <button type="button" aria-label="Opsi anggaran" className="text-lg leading-none text-slate-400">···</button>
              </div>
              <div className="mt-6 flex flex-1 items-center gap-4 sm:gap-6">
                <div
                  role="img"
                  aria-label={`Anggaran terpakai ${isLoadingTransactions || transactionsError || monthlyLimit === null ? 'tidak diketahui' : `${budgetUsedPercent} persen`}`}
                  className="flex h-28 w-28 shrink-0 sm:h-32 sm:w-32 items-center justify-center rounded-full"
                  style={{ background: `conic-gradient(#2563eb 0 ${budgetRingPercent}%, var(--divider, #e8eef8) ${budgetRingPercent}% 100%)` }}
                >
                  <div className="flex h-3/4 w-3/4 flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-xl font-bold text-[#172d4d]">
                      {isLoadingTransactions || transactionsError || monthlyLimit === null ? '—' : `${budgetUsedPercent}%`}
                    </span>
                    <span className="text-[11px] text-slate-400">{id ? 'terpakai' : 'used'}</span>
                  </div>
                </div>
                <div className="min-w-0 space-y-3 break-words text-[13px]">
                  <div>
                    <p className="text-slate-400">{id ? 'Sudah digunakan' : 'Spent'}</p>
                    <p className="mt-0.5 font-bold text-[#213453]">{displayFinancialValue(financialSummary.expense)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">{id ? 'Sisa anggaran' : 'Remaining budget'}</p>
                    <p className={`mt-0.5 font-bold ${budgetRemaining !== null && budgetRemaining < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {budgetRemaining === null || isLoadingTransactions || transactionsError
                        ? '—'
                        : budgetRemaining < 0
                          ? `${id ? 'Melebihi' : 'Over by'} ${formatCurrency(Math.abs(budgetRemaining))}`
                          : formatCurrency(budgetRemaining)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-6 rounded-lg bg-blue-50 px-3 py-2.5 text-xs leading-relaxed text-blue-800">
                {transactionsError
                  ? (id ? 'Data penggunaan anggaran tidak dapat dimuat.' : 'Could not load budget usage.')
                  : monthlyLimit === null
                    ? (id ? 'Batas anggaran bulanan belum tersedia.' : 'No monthly budget set.')
                    : budgetRemaining !== null && budgetRemaining < 0
                      ? `${id ? 'Pengeluaran telah melebihi batas bulanan sebesar' : 'Monthly budget exceeded by'} ${formatCurrency(Math.abs(budgetRemaining))}.`
                      : `${id ? 'Sisa batas bulanan' : 'Remaining monthly budget'} ${budgetRemaining === null ? '—' : formatCurrency(budgetRemaining)}.`}
              </div>
            </article>
          </DeferredSection>

          <DeferredSection
            className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)]"
            fallback={<><DashboardPanelSkeleton /><DashboardPanelSkeleton /></>}
          >
            <DashboardMarketCard market={market} id={id} />

            <article className="flex flex-col rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#213453]">{id ? 'Transaksi Terakhir' : 'Recent Transactions'}</h2>
                  <p className="mt-1 text-xs text-slate-400">{id ? 'Aktivitas keuangan terbaru' : 'Latest financial activity'}</p>
                </div>
                <button type="button" onClick={() => navigate('/transactions')} className="text-[13px] font-semibold text-blue-700">{id ? 'Lihat semua' : 'View all'}</button>
              </div>
              <div className="mt-4 flex grow flex-col overflow-x-auto">
                <table className="w-full min-w-[520px] text-left [&_td:not(:last-child)]:pr-3">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">{id ? 'Transaksi' : 'Transactions'}</th>
                      <th className="pb-3 font-semibold">{id ? 'Kategori' : 'Category'}</th>
                      <th className="pb-3 font-semibold">{id ? 'Tanggal' : 'Date'}</th>
                      <th className="pb-3 text-right font-semibold">{id ? 'Jumlah' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingTransactions && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-slate-400">{id ? 'Memuat transaksi...' : 'Loading transactions...'}</td>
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
                            <span className="whitespace-nowrap text-[13px] font-semibold text-slate-700">{transaction.description || (id ? 'Tanpa deskripsi' : 'No description')}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap py-3.5 text-xs text-slate-500">{transaction.category}</td>
                        <td className="whitespace-nowrap py-3.5 text-xs text-slate-500">{formatDate(transaction.datetime)}</td>
                        <td className={`whitespace-nowrap py-3.5 text-right text-[13px] font-semibold ${isIncome ? 'text-emerald-600' : 'text-slate-700'}`}>
                          {isIncome ? '+' : '−'} {formatCurrency(transaction.amount)}
                        </td>
                      </tr>
                    );})}
                  </tbody>
                </table>
                {!isLoadingTransactions && (transactionsError || !transactions.length) && (
                  <p role="status" className={`sticky left-0 grid grow place-items-center py-8 text-center text-[13px] ${transactionsError ? 'text-red-500' : 'text-slate-400'}`}>
                    {transactionsError
                      ? (id ? 'Transaksi tidak dapat dimuat.' : 'Could not load transactions.')
                      : (id ? 'Belum ada transaksi.' : 'No transactions yet.')}
                  </p>
                )}
              </div>
            </article>
          </DeferredSection>
          <p className="mt-4 text-center text-xs text-slate-400">
            {id ? 'Data keuangan mengikuti transaksi Anda.' : 'Financial data is based on your transactions.'}
          </p>
        </main>
      </div>
      {showMonthlyLimitAlert && (
        <Suspense fallback={null}>
          <MonthlyLimitAlert
            language={language}
            formatCurrency={formatCurrency}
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
