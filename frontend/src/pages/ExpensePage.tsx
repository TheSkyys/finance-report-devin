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
  { label: 'Ikhtisar Pasar', icon: TrendingUp },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const ExpensePage: React.FC = () => {
  const {
    displayName,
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
        <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Menu utama</p>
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
                <span className="flex-1">{label}</span>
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
            <div className="hidden text-xs text-slate-400 sm:block">Dashboard <span className="px-2">/</span><span className="font-semibold text-slate-700">Pengeluaran</span></div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="/notifications" aria-label="Notifikasi" className="relative text-slate-500 hover:text-blue-700">
              <Bell size={19} />
            </Link>
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={displayName} />
          </div>
        </header>

        <main className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 sm:py-7">
          <div className="mb-3.5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-700">04 / KEUANGAN PRIBADI</p>
              <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172d4d]">Tambah pengeluaran</h1>
              <p className="mt-1 text-[11px] text-slate-500">Catat pengeluaran dan lihat dampaknya pada batas bulanan.</p>
              {errorMessage && <p role="alert" className="mt-2 text-[10px] text-red-600">Gagal memuat username: {errorMessage}</p>}
            </div>
            <Link to="/transactions" className="flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-[10px] font-semibold text-slate-700 hover:bg-slate-50">
              <ArrowLeft size={13} /> Kembali ke transaksi
            </Link>
          </div>

          <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(220px,0.82fr)]">
            <section aria-labelledby="expense-form-title" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="mb-3">
                <h2 id="expense-form-title" className="text-sm font-bold text-[#1d3155]">Detail transaksi</h2>
                <p className="mt-1 text-[10px] text-slate-500">Kolom bertanda * wajib diisi.</p>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-[10px] font-semibold text-slate-800">
                    Nominal *
                    <span className="mt-1 flex h-8 items-center rounded-md border border-slate-200 px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-50">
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
                        className="w-full bg-transparent text-[10px] font-normal text-slate-700 outline-none"
                      />
                    </span>
                  </label>
                  <label className="block text-[10px] font-semibold text-slate-800">
                    Tanggal *
                    <input
                      required
                      type="date"
                      value={date}
                      onChange={(event) => { setDate(event.target.value); setFormError(''); }}
                      className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-3 text-[10px] font-normal text-slate-600 outline-none focus:border-blue-400"
                    />
                  </label>
                </div>

                <label className="mt-3 block text-[10px] font-semibold text-slate-800">
                  Kategori *
                  <span className="relative mt-1 block">
                    <select
                      required
                      value={categoryId}
                      onChange={(event) => { setCategoryId(event.target.value); setFormError(''); }}
                      className="h-8 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 pr-8 text-[10px] font-normal text-slate-600 outline-none focus:border-blue-400"
                    >
                      <option value="" disabled>
                        {isLoadingCategories ? 'Memuat kategori...' : 'Pilih kategori'}
                      </option>
                      {categories.map((item) => <option key={item.id} value={item.id}>{item.description}</option>)}
                    </select>
                    <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  </span>
                </label>

                <label className="mt-3 block text-[10px] font-semibold text-slate-800">
                  Deskripsi
                  <input
                    maxLength={200}
                    value={description}
                    onChange={(event) => { setDescription(event.target.value); setFormError(''); }}
                    className="mt-1 h-8 w-full rounded-md border border-slate-200 px-3 text-[10px] font-normal text-slate-600 outline-none focus:border-blue-400"
                  />
                </label>

                <p className="mt-3 text-[9px] text-slate-500">Maks. 200 karakter · Tanggal mengikuti Asia/Jakarta (WIB).</p>
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  {formError && <p role="alert" className="mr-auto text-[10px] text-red-600">{formError}</p>}
                  <Link to="/transactions" className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 hover:bg-slate-50">Batal</Link>
                  <button type="submit" disabled={numericAmount <= 0 || !categoryId || isLoadingCategories || isSaving} className="rounded-md bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                    {isSaving ? 'Menyimpan...' : 'Simpan pengeluaran'}
                  </button>
                </div>
              </form>
            </section>

            <DeferredSection
              className="space-y-3"
              fallback={
                <>
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <SkeletonBlock className="h-4 w-36" />
                    <SkeletonBlock className="mt-2 h-3 w-44" />
                    <SkeletonBlock className="mt-4 h-10 w-full" />
                  </div>
                  <div className="rounded-xl bg-blue-50 p-4">
                    <SkeletonBlock className="h-3 w-36" />
                    <SkeletonBlock className="mt-3 h-6 w-40" />
                    <SkeletonBlock className="mt-2 h-3 w-full" />
                  </div>
                </>
              }
            >
            <aside className="space-y-3">
              <section aria-labelledby="expense-categories-title" className="rounded-xl border border-slate-200 bg-white p-4">
                <h2 id="expense-categories-title" className="text-sm font-bold text-[#1d3155]">Kategori tersedia</h2>
                <p className="mt-1 text-[10px] text-slate-500">Pilih kategori yang paling sesuai.</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {categories.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={categoryId === String(item.id)}
                      onClick={() => { setCategoryId(String(item.id)); setFormError(''); }}
                      className={`rounded-md px-2 py-1 text-[9px] font-medium ${categoryId === String(item.id) ? 'bg-blue-100 text-blue-800' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                    >
                      {item.description}
                    </button>
                  ))}
                </div>
                {categoryError && <p role="alert" className="mt-2 text-[10px] text-red-600">{categoryError}</p>}
                {!isLoadingCategories && !categoryError && categories.length === 0 && (
                  <p className="mt-2 text-[10px] text-slate-500">Belum ada kategori pengeluaran di database.</p>
                )}
              </section>
              <section aria-label="Pratinjau batas bulanan" className={`rounded-xl p-4 ${exceedsMonthlyBudget ? 'bg-amber-50' : 'bg-blue-50'}`}>
                <p className={`text-[10px] font-semibold ${exceedsMonthlyBudget ? 'text-amber-800' : 'text-blue-700'}`}>Pratinjau batas bulanan</p>
                <p className="mt-2 text-base font-bold tracking-tight text-[#1d3155]">
                  {monthlyLimit === null
                    ? isLoadingProfile ? 'Memuat batas bulanan...' : 'Batas belum tersedia'
                    : monthlyExpense === null
                      ? 'Memuat pengeluaran...'
                    : `${formatCurrency(projectedMonthlyExpense)} / ${formatCurrency(monthlyLimit)}`}
                </p>
                <p
                  role={monthlyExpenseError ? 'alert' : undefined}
                  className={`mt-1 text-[9px] leading-relaxed ${monthlyExpenseError ? 'text-red-600' : exceedsMonthlyBudget ? 'text-amber-800' : 'text-blue-700'}`}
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
