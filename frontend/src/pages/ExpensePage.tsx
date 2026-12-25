import React, { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  ChevronDown,
  LayoutDashboard,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProfileUsername } from '../hooks/useProfileUsername';
import { useToast } from '../hooks/useToast';
import { DeferredSection, PageSkeleton, SkeletonBlock } from '../components/LoadingStates';
import MobileNavigation from '../components/LazyMobileNavigation';
import DesktopSidebarToggle from '../components/DesktopSidebarToggle';
import NotificationBell from '../components/NotificationBell';
import UnreadNotificationBadge from '../components/UnreadNotificationBadge';
import ProfileDropdown from '../components/ProfileDropdown';
import ToastNotification from '../components/ToastNotification';
import {
  createTransaction,
  getCurrentMonthInJakarta,
  getTodayInJakarta,
  loadCurrentMonthExpenseTotal,
  loadTransactionCategories,
  TransactionCategory,
} from '../services/transactions';

const formatCurrency = (amount: number) =>
  `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses', active: true },
  { label: 'Notifikasi', icon: Bell, to: '/notifications' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp, to: '/market' },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const ExpensePage: React.FC = () => {
  const {
    displayName,
    localTime,
    errorMessage,
    isLoading: isLoadingProfile,
    monthlyLimit,
  } = useProfileUsername();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayInJakarta);
  const [categories, setCategories] = useState<TransactionCategory[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState('');
  const [monthlyExpense, setMonthlyExpense] = useState<number | null>(null);
  const [monthlyExpenseError, setMonthlyExpenseError] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const submissionInProgress = useRef(false);
  const { toast, showToast } = useToast();
  const numericAmount = Number(amount) || 0;
  const projectedMonthlyExpense = (monthlyExpense ?? 0) + numericAmount;
  const exceedsMonthlyBudget =
    monthlyLimit !== null && monthlyExpense !== null && projectedMonthlyExpense > monthlyLimit;

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      let result: TransactionCategory[];
      try {
        result = await loadTransactionCategories('Pengeluaran');
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : 'Gagal memuat kategori pengeluaran.';
          setCategoryError(message);
          setMonthlyExpenseError(message);
          setIsLoadingCategories(false);
        }
        return;
      }

      if (!active) return;
      setCategories(result);
      setCategoryId(result.length ? String(result[0].id) : '');
      setIsLoadingCategories(false);

      try {
        const total = await loadCurrentMonthExpenseTotal(result.map(({ id }) => id));
        if (active) setMonthlyExpense(total);
      } catch (error) {
        if (active) {
          setMonthlyExpenseError(error instanceof Error ? error.message : 'Gagal memuat pengeluaran bulan ini.');
        }
      }
    };

    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submissionInProgress.current) return;
    submissionInProgress.current = true;
    setFormError('');
    setIsSaving(true);

    try {
      await createTransaction({
        categoryId: Number(categoryId),
        amount: numericAmount,
        date,
        description,
      });
      if (monthlyExpense !== null && date.startsWith(getCurrentMonthInJakarta())) {
        setMonthlyExpense((current) => current === null ? null : current + numericAmount);
      }
      setAmount('');
      setDate(getTodayInJakarta());
      setCategoryId('');
      setDescription('');
      showToast('Pengeluaran berhasil disimpan.');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Gagal menyimpan pengeluaran.');
    } finally {
      submissionInProgress.current = false;
      setIsSaving(false);
    }
  };

  if (isLoadingProfile) return <PageSkeleton label="pengeluaran" />;

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#213453]">
      {toast && <ToastNotification key={toast.id} message={toast.message} />}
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
            <div className="hidden text-xs text-slate-400 sm:block">Dashboard <span className="px-2">/</span><span className="font-semibold text-slate-700">Pengeluaran</span></div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <NotificationBell />
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={displayName} />
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">04 / KEUANGAN PRIBADI</p>
              <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight text-[#172d4d]">Tambah pengeluaran</h1>
              <p className="mt-1.5 text-sm text-slate-500">Catat pengeluaran dan lihat dampaknya pada batas bulanan.</p>
              {errorMessage && <p role="alert" className="mt-2 text-sm text-red-600">Gagal memuat username: {errorMessage}</p>}
            </div>
            <Link to="/transactions" className="flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <ArrowLeft size={13} /> Kembali ke transaksi
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-[minmax(0,1.8fr)_minmax(250px,1fr)]">
            <section aria-labelledby="expense-form-title" className="self-start rounded-xl border border-slate-200 bg-white p-5 sm:p-7 xl:p-8 2xl:p-10">
              <div className="mb-6 2xl:mb-10">
                <h2 id="expense-form-title" className="text-lg font-bold text-[#1d3155]">Detail transaksi</h2>
                <p className="mt-1 text-sm text-slate-500">Kolom bertanda * wajib diisi.</p>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Nominal *
                    <span className="mt-2 flex h-12 items-center rounded-md border border-slate-200 px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-50">
                      <span className="mr-2 font-normal text-slate-500">Rp</span>
                      <input
                        required
                        inputMode="numeric"
                        aria-label="Nominal pengeluaran"
                        value={amount ? new Intl.NumberFormat('id-ID').format(numericAmount) : ''}
                        onChange={(event) => {
                          setAmount(event.target.value.replace(/\D/g, ''));
                          setFormError('');
                        }}
                        className="min-w-0 w-full bg-transparent text-sm font-normal text-slate-700 outline-none"
                      />
                    </span>
                  </label>
                  <label className="block text-sm font-semibold text-slate-800">
                    Tanggal *
                    <input
                      required
                      type="date"
                      value={date}
                      onChange={(event) => { setDate(event.target.value); setFormError(''); }}
                      className="mt-2 h-12 w-full rounded-md border border-slate-200 bg-white px-3 text-sm font-normal text-slate-600 outline-none focus:border-blue-400"
                    />
                  </label>
                </div>

                <label className="mt-6 block text-sm font-semibold text-slate-800 2xl:mt-10">
                  Kategori *
                  <span className="relative mt-2 block">
                    <select
                      required
                      value={categoryId}
                      onChange={(event) => { setCategoryId(event.target.value); setFormError(''); }}
                      className="h-12 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 pr-8 text-sm font-normal text-slate-600 outline-none focus:border-blue-400"
                    >
                      <option value="" disabled>
                        {isLoadingCategories ? 'Memuat kategori...' : 'Pilih kategori'}
                      </option>
                      {categories.map((item) => <option key={item.id} value={item.id}>{item.description}</option>)}
                    </select>
                    <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  </span>
                </label>

                <label className="mt-6 block text-sm font-semibold text-slate-800 2xl:mt-10">
                  Deskripsi
                  <input
                    maxLength={200}
                    value={description}
                    onChange={(event) => { setDescription(event.target.value); setFormError(''); }}
                    className="mt-2 h-12 w-full rounded-md border border-slate-200 px-3 text-sm font-normal text-slate-600 outline-none focus:border-blue-400"
                  />
                </label>

                <p className="mt-3 text-xs text-slate-500">Maks. 200 karakter · Tanggal mengikuti Asia/Jakarta (WIB).</p>
                <div className="mt-7 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-5 2xl:mt-10 2xl:pt-8">
                  {formError && <p role="alert" className="mr-auto text-sm text-red-600">{formError}</p>}
                  <Link to="/transactions" className="rounded-md border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</Link>
                  <button type="submit" disabled={numericAmount <= 0 || !categoryId || isLoadingCategories || isSaving} className="rounded-md bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                    {isSaving ? 'Menyimpan...' : 'Simpan pengeluaran'}
                  </button>
                </div>
              </form>
            </section>

            <DeferredSection
              className="space-y-3"
              fallback={
                <>
                  <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <SkeletonBlock className="h-4 w-36" />
                    <SkeletonBlock className="mt-2 h-3 w-44" />
                    <SkeletonBlock className="mt-4 h-10 w-full" />
                  </div>
                  <div className="rounded-xl bg-blue-50 p-5 sm:p-6">
                    <SkeletonBlock className="h-3 w-36" />
                    <SkeletonBlock className="mt-3 h-6 w-40" />
                    <SkeletonBlock className="mt-2 h-3 w-full" />
                  </div>
                </>
              }
            >
            <aside className="flex h-full flex-col gap-5">
              <section aria-labelledby="expense-categories-title" className="flex-1 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:p-8">
                <h2 id="expense-categories-title" className="text-lg font-bold text-[#1d3155]">Kategori tersedia</h2>
                <p className="mt-1 text-sm text-slate-500">Pilih kategori yang paling sesuai.</p>
                <div className="mt-5 flex flex-wrap gap-2 xl:grid xl:grid-cols-2 xl:gap-3">
                  {categories.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={categoryId === String(item.id)}
                      onClick={() => { setCategoryId(String(item.id)); setFormError(''); }}
                    className={`break-words rounded-md px-3 py-2 text-[13px] font-medium xl:py-3 xl:text-sm ${categoryId === String(item.id) ? 'bg-blue-100 text-blue-800' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                    >
                      {item.description}
                    </button>
                  ))}
                </div>
                {categoryError && <p role="alert" className="mt-2 text-sm text-red-600">{categoryError}</p>}
                {!isLoadingCategories && !categoryError && categories.length === 0 && (
                  <p className="mt-2 text-sm text-slate-500">Belum ada kategori pengeluaran di database.</p>
                )}
              </section>
              <section aria-label="Pratinjau batas bulanan" className={`rounded-xl p-5 sm:p-6 xl:p-8 ${exceedsMonthlyBudget ? 'bg-amber-50' : 'bg-blue-50'}`}>
                <p className={`text-sm font-semibold ${exceedsMonthlyBudget ? 'text-amber-800' : 'text-blue-700'}`}>Pratinjau batas bulanan</p>
                <p className="mt-2 break-words text-xl font-bold xl:text-2xl tracking-tight text-[#1d3155]">
                  {monthlyLimit === null
                    ? isLoadingProfile ? 'Memuat batas bulanan...' : 'Batas belum tersedia'
                    : monthlyExpense === null
                      ? 'Memuat pengeluaran...'
                    : `${formatCurrency(projectedMonthlyExpense)} / ${formatCurrency(monthlyLimit)}`}
                </p>
                <p
                  role={monthlyExpenseError ? 'alert' : undefined}
                  className={`mt-2 text-sm leading-relaxed ${monthlyExpenseError ? 'text-red-600' : exceedsMonthlyBudget ? 'text-amber-800' : 'text-blue-700'}`}
                >
                  {monthlyLimit === null
                    ? isLoadingProfile ? 'Memuat batas pengeluaran dari profil.' : 'Tidak dapat memuat batas pengeluaran dari profil.'
                    : monthlyExpense === null
                      ? monthlyExpenseError || 'Pengeluaran bulan ini belum dapat dimuat.'
                    : exceedsMonthlyBudget
                    ? 'Jika disimpan, pengeluaran bulan ini akan melewati batas bulanan.'
                    : `Sisa batas bulanan ${formatCurrency(monthlyLimit - projectedMonthlyExpense)} setelah transaksi ini.`}
                </p>
              </section>
            </aside>
            </DeferredSection>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ExpensePage;
