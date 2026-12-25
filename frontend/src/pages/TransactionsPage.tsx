import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutDashboard,
  Plus,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import MobileNavigation from '../components/LazyMobileNavigation';
import DesktopSidebarToggle from '../components/DesktopSidebarToggle';
import NotificationBell from '../components/NotificationBell';
import ProfileDropdown from '../components/ProfileDropdown';
import UnreadNotificationBadge from '../components/UnreadNotificationBadge';
import { DeferredSection, PageSkeleton, SkeletonBlock } from '../components/LoadingStates';
import ToastNotification from '../components/ToastNotification';
import { useToast } from '../hooks/useToast';
import { useProfileUsername } from '../hooks/useProfileUsername';
import {
  createTransaction,
  deleteTransaction,
  getCurrentMonthInJakarta,
  getDateInJakarta,
  getTodayInJakarta,
  loadAllTransactionCategories,
  loadTransactions,
  TransactionCategory,
  TransactionRecord,
  updateTransaction,
} from '../services/transactions';

type TransactionDraft = {
  description: string;
  date: string;
  categoryId: string;
  amount: string;
};

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses' },
  { label: 'Notifikasi', icon: Bell, to: '/notifications' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp, to: '/market' },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const formatCurrency = (amount: number) =>
  `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(amount)}`;

const formatDate = (datetime: string) =>
  new Date(`${getDateInJakarta(datetime)}T00:00:00+07:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });

const formatAmountInput = (value: string) => {
  const sanitized = value.replace(/[^\d,]/g, '');
  const commaIndex = sanitized.indexOf(',');
  const integerPart = (commaIndex < 0 ? sanitized : sanitized.slice(0, commaIndex)).replace(/\D/g, '');
  const decimalPart = commaIndex < 0 ? '' : sanitized.slice(commaIndex + 1).replace(/\D/g, '').slice(0, 2);
  const groupedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return commaIndex < 0 ? groupedInteger : `${groupedInteger},${decimalPart}`;
};

const parseAmountInput = (value: string) =>
  Number(value.replace(/\./g, '').replace(',', '.')) || 0;

const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { displayName, localTime, isLoading: isCheckingSession, errorMessage: sessionError } = useProfileUsername();
  const { toast, showToast } = useToast();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [categories, setCategories] = useState<TransactionCategory[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState('');
  const [exportError, setExportError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('current-month');
  const [page, setPage] = useState(1);
  const [editingTransaction, setEditingTransaction] = useState<TransactionRecord | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<TransactionRecord | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [draft, setDraft] = useState<TransactionDraft>({
    description: '',
    date: getTodayInJakarta(),
    categoryId: '',
    amount: '',
  });

  const currentMonth = getCurrentMonthInJakarta();
  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${currentMonth}-01T00:00:00+07:00`));

  useEffect(() => {
    let isMounted = true;
    const loadPageData = async () => {
      setIsLoadingData(true);
      try {
        const [loadedTransactions, loadedCategories] = await Promise.all([
          loadTransactions(),
          loadAllTransactionCategories(),
        ]);
        if (isMounted) {
          setTransactions(loadedTransactions);
          setCategories(loadedCategories);
          setDataError('');
        }
      } catch (error) {
        if (isMounted) {
          setDataError(error instanceof Error ? error.message : 'Tidak dapat memuat transaksi.');
        }
      } finally {
        if (isMounted) setIsLoadingData(false);
      }
    };

    void loadPageData();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredTransactions = useMemo(
    () =>
      transactions.filter((transaction) => {
        const matchesSearch = (transaction.description ?? '').toLowerCase().includes(search.trim().toLowerCase());
        const matchesType = !typeFilter || transaction.direction === typeFilter;
        const matchesCategory = !categoryFilter || String(transaction.categoryId) === categoryFilter;
        const matchesDate =
          dateFilter === 'all' || getDateInJakarta(transaction.datetime).startsWith(currentMonth);
        return matchesSearch && matchesType && matchesCategory && matchesDate;
      }),
    [transactions, search, typeFilter, categoryFilter, dateFilter, currentMonth]
  );
  const monthlyTotals = useMemo(
    () => transactions.reduce(
      (totals, transaction) => {
        if (!getDateInJakarta(transaction.datetime).startsWith(currentMonth)) return totals;
        if (transaction.direction === 'Pemasukan') totals.income += transaction.amount;
        else totals.expense += transaction.amount;
        return totals;
      },
      { income: 0, expense: 0 }
    ),
    [transactions, currentMonth]
  );
  const netTotal = monthlyTotals.income - monthlyTotals.expense;
  const pageSize = 7;
  const pageCount = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const visibleTransactions = filteredTransactions.slice((page - 1) * pageSize, page * pageSize);

  const handleExportTransactions = async () => {
    setIsExporting(true);
    setExportError('');
    try {
      const { downloadTransactionsExcel } = await import('../services/transactionExcel');
      await downloadTransactionsExcel(filteredTransactions);
      showToast('Transaksi berhasil diekspor ke Excel.');
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Tidak dapat mengekspor transaksi ke Excel.');
    } finally {
      setIsExporting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setDateFilter('current-month');
    setPage(1);
  };

  const openNewTransaction = () => {
    setEditingTransaction(null);
    setFormError('');
    setDraft({
      description: '',
      date: getTodayInJakarta(),
      categoryId: '',
      amount: '',
    });
    setIsFormOpen(true);
  };

  const openEditTransaction = (transaction: TransactionRecord) => {
    setEditingTransaction(transaction);
    setFormError('');
    setDraft({
      description: transaction.description ?? '',
      date: getDateInJakarta(transaction.datetime),
      categoryId: String(transaction.categoryId),
      amount: new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(transaction.amount),
    });
    setIsFormOpen(true);
  };

  const saveTransaction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const categoryId = Number(draft.categoryId);
    const amount = parseAmountInput(draft.amount);
    if (!draft.date || !Number.isInteger(categoryId) || !categories.some(({ id }) => id === categoryId) || !Number.isFinite(amount) || amount <= 0) {
      setFormError('Lengkapi semua data dan masukkan jumlah lebih dari nol.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const input = {
        categoryId,
        amount,
        date: draft.date,
        description: draft.description,
      };
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, input);
      } else {
        await createTransaction(input);
      }

      setIsFormOpen(false);
      setEditingTransaction(null);
      setPage(1);
      showToast(editingTransaction ? 'Transaksi berhasil diperbarui.' : 'Transaksi berhasil ditambahkan.');
      try {
        setTransactions(await loadTransactions());
        setDataError('');
      } catch (error) {
        setDataError(error instanceof Error ? error.message : 'Transaksi tersimpan, tetapi daftar gagal diperbarui.');
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Tidak dapat menyimpan transaksi.');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDeleteTransaction = async () => {
    if (!deletingTransaction) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteTransaction(deletingTransaction.id);
      setTransactions((current) => current.filter(({ id }) => id !== deletingTransaction.id));
      setDeletingTransaction(null);
      setPage(1);
      showToast('Transaksi berhasil dihapus.');
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Tidak dapat menghapus transaksi.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isCheckingSession) {
    return <main aria-label="Memeriksa sesi" aria-busy="true" className="min-h-screen bg-[#f6f8fc]" />;
  }

  if (sessionError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <p role="alert" className="text-sm text-red-600">{sessionError}</p>
        <button type="button" onClick={() => navigate('/', { replace: true })} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">
          Kembali ke login
        </button>
      </main>
    );
  }

  if (isCheckingSession) return <PageSkeleton label="transaksi" />;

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
          {navigation.map(({ label, icon: Icon, to }) => {
            const className = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] ${
              label === 'Transaksi'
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
              <Link key={label} to={to} aria-current={label === 'Transaksi' ? 'page' : undefined} className={className}>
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
            <div className="hidden text-xs text-slate-400 sm:block">Dashboard <span className="px-2">/</span><span className="font-semibold text-slate-700">Transaksi</span></div>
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
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">02 / KEUANGAN PRIBADI</p>
              <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight text-[#172d4d]">Transaksi</h1>
              <p className="mt-1.5 text-sm text-slate-500">Temukan, tinjau, dan kelola seluruh riwayat transaksi Anda.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isLoadingData || isExporting || Boolean(dataError) || !filteredTransactions.length}
                onClick={handleExportTransactions}
                className="flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={16} /> {isExporting ? 'Membuat Excel...' : 'Ekspor Excel'}
              </button>
              <button type="button" disabled={isLoadingData || !categories.length} onClick={openNewTransaction} className="flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                <Plus size={16} /> Tambah transaksi
              </button>
            </div>
          </div>

          <section aria-label="Ringkasan transaksi" className="mb-5 grid gap-4 sm:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[13px] text-slate-600">Total pemasukan</p>
              {isLoadingData ? <SkeletonBlock className="mt-2 h-8 w-36 max-w-full" /> : <p className="mt-2 break-words text-xl font-bold xl:text-2xl tracking-tight text-[#1d3155]">{formatCurrency(monthlyTotals.income)}</p>}
              <span className="mt-2 inline-block rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">{monthLabel}</span>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[13px] text-slate-600">Total pengeluaran</p>
              {isLoadingData ? <SkeletonBlock className="mt-2 h-8 w-36 max-w-full" /> : <p className="mt-2 break-words text-xl font-bold xl:text-2xl tracking-tight text-[#1d3155]">{formatCurrency(monthlyTotals.expense)}</p>}
              <span className="mt-2 inline-block rounded-md bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">{monthLabel}</span>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[13px] text-slate-600">Selisih bersih</p>
              {isLoadingData ? <SkeletonBlock className="mt-2 h-8 w-36 max-w-full" /> : <p className="mt-2 break-words text-xl font-bold xl:text-2xl tracking-tight text-[#1d3155]">{formatCurrency(netTotal)}</p>}
              <span className={`mt-2 inline-block rounded-md px-2 py-1 text-xs font-semibold ${netTotal >= 0 ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700'}`}>
                {netTotal >= 0 ? 'Surplus' : 'Defisit'}
              </span>
            </article>
          </section>

          <DeferredSection
            className="flex min-w-0 flex-1 flex-col"
            fallback={
              <div aria-hidden="true" className="flex-1 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                <SkeletonBlock className="h-4 w-36" />
                <SkeletonBlock className="mt-2 h-3 w-24" />
                <div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  {Array.from({ length: 5 }, (_, index) => <SkeletonBlock key={index} className="h-10 min-w-0 w-full" />)}
                </div>
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  {Array.from({ length: 5 }, (_, index) => <SkeletonBlock key={index} className="h-8 w-full" />)}
                </div>
              </div>
            }
          >
          <section aria-labelledby="transaction-history-title" className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 id="transaction-history-title" className="text-base font-bold text-[#1d3155]">Riwayat transaksi</h2>
              <span className="text-xs text-slate-500">{monthLabel}</span>
            </div>

            {dataError && <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{dataError}</p>}
            {exportError && <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{exportError}</p>}
            {!isLoadingData && !dataError && !categories.length && (
              <p role="status" className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-[13px] text-amber-700">Kategori belum tersedia di database.</p>
            )}

            <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_auto_auto_minmax(160px,220px)_auto]">
              <input
                type="search"
                aria-label="Cari deskripsi transaksi"
                placeholder="Cari deskripsi transaksi..."
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                className="h-10 min-w-0 sm:col-span-2 xl:col-span-1 rounded-md border border-slate-200 px-3 text-[13px] outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
              />
              <select aria-label="Filter tanggal" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); }} className="h-10 min-w-0 rounded-md border border-slate-200 bg-white px-2 text-[13px]">
                <option value="current-month">Bulan ini</option>
                <option value="all">Semua tanggal</option>
              </select>
              <select aria-label="Filter jenis" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }} className="h-10 min-w-0 rounded-md border border-slate-200 bg-white px-2 text-[13px]">
                <option value="">Semua jenis</option>
                <option value="Pemasukan">Pemasukan</option>
                <option value="Pengeluaran">Pengeluaran</option>
              </select>
              <select aria-label="Filter kategori" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} className="h-10 min-w-0 rounded-md border border-slate-200 bg-white px-2 text-[13px]">
                <option value="">Semua kategori</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.description}</option>)}
              </select>
              <button type="button" onClick={resetFilters} className="h-10 min-w-0 rounded-md border border-slate-200 px-2.5 text-[13px] font-medium hover:bg-slate-50">Reset filter</button>
            </div>

            <div className="flex grow flex-col overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-[13px]">
                <thead className="bg-slate-100 text-xs font-semibold text-slate-500">
                  <tr>
                    <th scope="col" className="rounded-l-md px-3 py-3">Deskripsi</th>
                    <th scope="col" className="px-3 py-3">Tanggal</th>
                    <th scope="col" className="px-3 py-3">Kategori</th>
                    <th scope="col" className="px-3 py-3">Jenis</th>
                    <th scope="col" className="px-3 py-3 text-right">Jumlah</th>
                    <th scope="col" className="rounded-r-md px-3 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingData && (
                    <tr>
                      <td colSpan={6} className="px-3 py-4">
                        <div className="space-y-3" aria-label="Memuat transaksi">
                          {Array.from({ length: 5 }, (_, index) => <SkeletonBlock key={index} className="h-7 w-full" />)}
                        </div>
                      </td>
                    </tr>
                  )}
                  {visibleTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-slate-100 last:border-0">
                      <td className="whitespace-nowrap px-3 py-3.5 font-medium text-slate-800">{transaction.description || 'Tanpa deskripsi'}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{formatDate(transaction.datetime)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{transaction.category}</td>
                      <td className="px-3 py-3.5">
                        <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold ${transaction.direction === 'Pemasukan' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {transaction.direction}
                        </span>
                      </td>
                      <td className={`whitespace-nowrap px-3 py-3.5 text-right font-medium ${transaction.direction === 'Pemasukan' ? 'text-emerald-700' : 'text-slate-800'}`}>
                        {transaction.direction === 'Pemasukan' ? '+' : '−'}{formatCurrency(transaction.amount)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <button type="button" onClick={() => openEditTransaction(transaction)} className="text-blue-700 hover:underline">Edit</button>
                        <span className="px-1 text-slate-300">·</span>
                        <button type="button" onClick={() => { setDeleteError(''); setDeletingTransaction(transaction); }} className="text-blue-700 hover:underline">Hapus</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!isLoadingData && visibleTransactions.length === 0 && (
                <p role="status" className="sticky left-0 grid grow place-items-center px-3 py-10 text-center text-[13px] text-slate-500">
                  {dataError ? 'Transaksi tidak dapat dimuat.' : 'Tidak ada transaksi yang sesuai dengan filter.'}
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <p>Menampilkan {filteredTransactions.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredTransactions.length)} dari {filteredTransactions.length} transaksi dalam filter ini</p>
              <div className="flex items-center gap-2 rounded-md border border-slate-200 px-2 py-1.5">
                <button type="button" aria-label="Halaman sebelumnya" disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="text-slate-500 disabled:opacity-40"><ChevronLeft size={16} /></button>
                <span className="min-w-3 text-center font-semibold text-slate-800">{page}</span>
                <button type="button" aria-label="Halaman berikutnya" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)} className="text-slate-500 disabled:opacity-40"><ChevronRight size={16} /></button>
              </div>
            </div>
          </section>
          </DeferredSection>
        </main>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="transaction-form-title" className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <div className="mb-4">
              <h2 id="transaction-form-title" className="text-base font-bold text-[#1d3155]">{editingTransaction ? 'Edit transaksi' : 'Tambah transaksi'}</h2>
              {editingTransaction && (
                <p className="mt-1 text-[13px] text-slate-500">
                  {editingTransaction.direction} · {formatDate(editingTransaction.datetime)}
                </p>
              )}
            </div>
            <form onSubmit={saveTransaction}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-[13px] font-semibold text-slate-800">
                  Nominal *
                  <span className="mt-1.5 flex h-10 items-center rounded-md border border-slate-200 px-3 focus-within:border-blue-400">
                    <span className="mr-2 font-normal text-slate-500">Rp</span>
                    <input
                      required
                      type="text"
                      inputMode="decimal"
                      aria-label="Nominal transaksi"
                      value={draft.amount}
                      onChange={(event) => setDraft({ ...draft, amount: formatAmountInput(event.target.value) })}
                      className="w-full bg-transparent text-[13px] font-normal text-slate-700 outline-none"
                    />
                  </span>
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Tanggal *
                  <input required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[13px] font-semibold text-slate-800">
                  Kategori *
                  <select required value={draft.categoryId} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-[13px] font-normal outline-none focus:border-blue-400">
                    <option value="" disabled>Pilih kategori</option>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.description}</option>)}
                  </select>
                </label>
                <label className="block text-[13px] font-semibold text-slate-800 sm:col-span-2">
                  Deskripsi
                  <input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="mt-1.5 h-10 w-full rounded-md border border-slate-200 px-3 text-[13px] font-normal outline-none focus:border-blue-400" />
                </label>
              </div>
              {formError && <p role="alert" className="mt-2 text-[13px] text-red-600">{formError}</p>}
              <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" disabled={isSaving} onClick={() => setIsFormOpen(false)} className="rounded-md border border-slate-200 px-3 py-2 text-[13px] font-semibold text-slate-700 disabled:opacity-50">Batal</button>
                <button type="submit" disabled={isSaving} className="rounded-md bg-blue-600 px-3 py-2 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{isSaving ? 'Menyimpan...' : editingTransaction ? 'Simpan perubahan' : 'Simpan transaksi'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {deletingTransaction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-3">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-transaction-title" aria-describedby="delete-transaction-description" className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto break-words rounded-xl bg-white p-5 shadow-xl">
            <h2 id="delete-transaction-title" className="text-base font-bold text-[#1d3155]">Hapus transaksi?</h2>
            <p id="delete-transaction-description" className="mt-2 text-[13px] leading-relaxed text-slate-600">
              “{deletingTransaction.description || 'Tanpa deskripsi'}” ({formatCurrency(deletingTransaction.amount)}) akan dihapus. Tindakan ini tidak dapat dibatalkan.
            </p>
            {deleteError && <p role="alert" className="mt-2 text-[13px] text-red-600">{deleteError}</p>}
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" disabled={isDeleting} onClick={() => setDeletingTransaction(null)} className="rounded-md border border-slate-200 px-3 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Batal</button>
              <button type="button" disabled={isDeleting} onClick={confirmDeleteTransaction} className="rounded-md bg-red-600 px-3 py-2 text-[13px] font-semibold text-white hover:bg-red-700 disabled:opacity-50">{isDeleting ? 'Menghapus...' : 'Hapus transaksi'}</button>
            </div>
          </section>
        </div>
      )}
      {toast && <ToastNotification key={toast.id} message={toast.message} />}
    </div>
  );
};

export default TransactionsPage;
