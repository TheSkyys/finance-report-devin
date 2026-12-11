import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutDashboard,
  Plus,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';

type TransactionType = 'Pemasukan' | 'Pengeluaran';

type Transaction = {
  id: number;
  description: string;
  date: string;
  category: string;
  type: TransactionType;
  amount: number;
};

type TransactionDraft = Omit<Transaction, 'id'>;

const initialTransactions: Transaction[] = [
  { id: 1, description: 'Makan siang tim', date: '2026-12-09', category: 'Makanan', type: 'Pengeluaran', amount: 185000 },
  { id: 2, description: 'Proyek desain', date: '2026-12-08', category: 'Freelance', type: 'Pemasukan', amount: 3500000 },
  { id: 3, description: 'Internet bulanan', date: '2026-12-08', category: 'Tagihan', type: 'Pengeluaran', amount: 410000 },
  { id: 4, description: 'Transportasi kerja', date: '2026-12-07', category: 'Transportasi', type: 'Pengeluaran', amount: 120000 },
  { id: 5, description: 'Gaji Desember', date: '2026-12-05', category: 'Gaji', type: 'Pemasukan', amount: 16000000 },
  { id: 6, description: 'Belanja bulanan', date: '2026-12-04', category: 'Belanja', type: 'Pengeluaran', amount: 640000 },
  { id: 7, description: 'Dividen', date: '2026-12-03', category: 'Investasi', type: 'Pemasukan', amount: 1250000 },
];

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses' },
  { label: 'Notifikasi', icon: Bell, count: '2' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const formatCurrency = (amount: number) =>
  `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState(initialTransactions);
  const [displayName, setDisplayName] = useState('Pengguna');
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('december-2026');
  const [page, setPage] = useState(1);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [draft, setDraft] = useState<TransactionDraft>({
    description: '',
    date: '2026-12-09',
    category: '',
    type: 'Pengeluaran',
    amount: 0,
  });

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

        if (active && profile?.username) {
          setDisplayName(profile.username.charAt(0).toUpperCase() + profile.username.slice(1));
        }
      } catch (error) {
        if (active) {
          setSessionError(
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

  const categories = useMemo(
    () => [...new Set(transactions.map(({ category }) => category))].sort(),
    [transactions]
  );
  const filteredTransactions = useMemo(
    () =>
      transactions.filter((transaction) => {
        const matchesSearch = transaction.description.toLowerCase().includes(search.trim().toLowerCase());
        const matchesType = !typeFilter || transaction.type === typeFilter;
        const matchesCategory = !categoryFilter || transaction.category === categoryFilter;
        const matchesDate =
          dateFilter === 'all' || transaction.date.startsWith('2026-12-');
        return matchesSearch && matchesType && matchesCategory && matchesDate;
      }),
    [transactions, search, typeFilter, categoryFilter, dateFilter]
  );
  const pageSize = 7;
  const pageCount = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const visibleTransactions = filteredTransactions.slice((page - 1) * pageSize, page * pageSize);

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

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setDateFilter('december-2026');
    setPage(1);
  };

  const openNewTransaction = () => {
    setEditingTransaction(null);
    setFormError('');
    setDraft({
      description: '',
      date: '2026-12-09',
      category: '',
      type: 'Pengeluaran',
      amount: 0,
    });
    setIsFormOpen(true);
  };

  const openEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setFormError('');
    setDraft({
      description: transaction.description,
      date: transaction.date,
      category: transaction.category,
      type: transaction.type,
      amount: transaction.amount,
    });
    setIsFormOpen(true);
  };

  const saveTransaction = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.description.trim() || !draft.category.trim() || draft.amount <= 0) {
      setFormError('Lengkapi semua data dan masukkan jumlah lebih dari nol.');
      return;
    }

    if (editingTransaction) {
      setTransactions((current) =>
        current.map((transaction) =>
          transaction.id === editingTransaction.id
            ? { ...draft, id: transaction.id, description: draft.description.trim(), category: draft.category.trim() }
            : transaction
        )
      );
    } else {
      setTransactions((current) => [
        { ...draft, id: Date.now(), description: draft.description.trim(), category: draft.category.trim() },
        ...current,
      ]);
    }
    setIsFormOpen(false);
    setPage(1);
  };

  const confirmDeleteTransaction = () => {
    if (!deletingTransaction) return;
    setTransactions((current) => current.filter(({ id }) => id !== deletingTransaction.id));
    setDeletingTransaction(null);
    setPage(1);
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

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#213453]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[170px] flex-col border-r border-slate-100 bg-white px-3 py-5 lg:flex">
        <Link to="/dashboard" className="flex items-center gap-2 px-0.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <TrendingUp size={19} />
          </span>
          <span>
            <span className="block text-xs font-bold text-slate-800">Personal Finance</span>
            <span className="block text-[9px] text-slate-500">&amp; Market Dashboard</span>
          </span>
        </Link>
        <p className="mb-2 mt-7 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Ruang kerja</p>
        <nav aria-label="Navigasi utama" className="space-y-1">
          {navigation.map(({ label, icon: Icon, to, count }) => {
            const className = `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs ${
              label === 'Transaksi'
                ? 'bg-blue-50 font-semibold text-blue-700'
                : 'font-medium text-slate-600 hover:bg-slate-50'
            }`;
            const content = (
              <>
                <Icon size={15} strokeWidth={1.8} />
                <span className="flex-1">{label}</span>
                {count && <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] text-blue-700">{count}</span>}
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
        <div className="mt-auto border-t border-slate-100 pt-3">
          <p className="flex items-center gap-2 text-[10px] font-semibold text-slate-600"><Clock3 size={13} /> Waktu Jakarta</p>
          <p className="ml-5 mt-1 text-[9px] text-slate-400">WIB · UTC+7 / IDR</p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[170px]">
      <header className="flex h-[50px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-6">
          <div className="text-[11px] text-slate-500">Ruang kerja <span className="px-2">/</span><span className="font-semibold text-slate-800">Transaksi</span></div>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="hidden rounded-md bg-slate-50 px-2 py-1 text-slate-500 sm:block"><b className="text-blue-600">ID</b> / EN</span>
            <button type="button" aria-label="Notifikasi" className="rounded-md bg-slate-50 p-1.5 text-slate-600"><Bell size={14} /></button>
            <div className="relative">
              <button
                type="button"
                aria-expanded={isProfileMenuOpen}
                aria-controls="transaction-profile-menu"
                onClick={() => setIsProfileMenuOpen((isOpen) => !isOpen)}
                className="flex items-center gap-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{displayName.slice(0, 2).toUpperCase()}</span>
                <span className="hidden font-semibold text-slate-700 sm:block">{displayName}</span>
                <ChevronDown size={12} className="text-slate-500" />
              </button>
              {isProfileMenuOpen && (
                <div id="transaction-profile-menu" className="absolute right-0 top-full z-30 mt-2 w-40 rounded-lg border border-slate-100 bg-white p-2 shadow-lg">
                  <button type="button" disabled={isSigningOut} onClick={handleLogout} className="w-full rounded-md px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60">
                    {isSigningOut ? 'Logout...' : 'Logout'}
                  </button>
                  {logoutError && <p role="alert" className="px-3 py-2 text-[10px] text-red-600">{logoutError}</p>}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 sm:py-7">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-700">02 / KEUANGAN PRIBADI</p>
              <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172d4d]">Transaksi</h1>
              <p className="mt-1 text-[11px] text-slate-500">Temukan, tinjau, dan kelola seluruh riwayat transaksi Anda.</p>
            </div>
            <button type="button" onClick={openNewTransaction} className="flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-blue-700">
              <Plus size={14} /> Tambah transaksi
            </button>
          </div>

          <section aria-label="Ringkasan transaksi" className="mb-3.5 grid gap-3 sm:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[10px] text-slate-600">Total pemasukan</p>
              <p className="mt-1 text-xl font-bold tracking-tight text-[#1d3155]">Rp24.500.000</p>
              <span className="mt-1 inline-block rounded-md bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">Bulan ini</span>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[10px] text-slate-600">Total pengeluaran</p>
              <p className="mt-1 text-xl font-bold tracking-tight text-[#1d3155]">Rp6.050.000</p>
              <span className="mt-1 inline-block rounded-md bg-rose-50 px-2 py-1 text-[9px] font-semibold text-rose-700">Bulan ini</span>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[10px] text-slate-600">Selisih bersih</p>
              <p className="mt-1 text-xl font-bold tracking-tight text-[#1d3155]">Rp18.450.000</p>
              <span className="mt-1 inline-block rounded-md bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">Surplus</span>
            </article>
          </section>

          <section aria-labelledby="transaction-history-title" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="transaction-history-title" className="text-sm font-bold text-[#1d3155]">Riwayat transaksi</h2>
              <span className="text-[9px] text-slate-500">Desember 2026</span>
            </div>

            <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(180px,1fr)_auto_auto_auto_auto]">
              <input
                type="search"
                aria-label="Cari deskripsi transaksi"
                placeholder="Cari deskripsi transaksi..."
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                className="h-[31px] min-w-0 rounded-md border border-slate-200 px-3 text-[10px] outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50"
              />
              <select aria-label="Filter tanggal" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); }} className="h-[31px] rounded-md border border-slate-200 bg-white px-2 text-[10px]">
                <option value="december-2026">1–9 Des 2026</option>
                <option value="all">Semua tanggal</option>
              </select>
              <select aria-label="Filter jenis" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }} className="h-[31px] rounded-md border border-slate-200 bg-white px-2 text-[10px]">
                <option value="">Semua jenis</option>
                <option value="Pemasukan">Pemasukan</option>
                <option value="Pengeluaran">Pengeluaran</option>
              </select>
              <select aria-label="Filter kategori" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} className="h-[31px] rounded-md border border-slate-200 bg-white px-2 text-[10px]">
                <option value="">Semua kategori</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <button type="button" onClick={resetFilters} className="h-[31px] rounded-md border border-slate-200 px-2.5 text-[10px] font-medium hover:bg-slate-50">Reset filter</button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[690px] text-left text-[10px]">
                <thead className="bg-slate-100 text-[9px] font-semibold text-slate-500">
                  <tr>
                    <th scope="col" className="rounded-l-md px-2.5 py-2.5">Deskripsi</th>
                    <th scope="col" className="px-2.5 py-2.5">Tanggal</th>
                    <th scope="col" className="px-2.5 py-2.5">Kategori</th>
                    <th scope="col" className="px-2.5 py-2.5">Jenis</th>
                    <th scope="col" className="px-2.5 py-2.5 text-right">Jumlah</th>
                    <th scope="col" className="rounded-r-md px-2.5 py-2.5">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b border-slate-100 last:border-0">
                      <td className="whitespace-nowrap px-2.5 py-3.5 font-medium text-slate-800">{transaction.description}</td>
                      <td className="whitespace-nowrap px-2.5 py-3.5 text-slate-600">{formatDate(transaction.date)}</td>
                      <td className="whitespace-nowrap px-2.5 py-3.5 text-slate-600">{transaction.category}</td>
                      <td className="px-2.5 py-3.5">
                        <span className={`inline-block rounded-md px-2 py-1 text-[9px] font-semibold ${transaction.type === 'Pemasukan' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {transaction.type}
                        </span>
                      </td>
                      <td className={`whitespace-nowrap px-2.5 py-3.5 text-right font-medium ${transaction.type === 'Pemasukan' ? 'text-emerald-700' : 'text-slate-800'}`}>
                        {transaction.type === 'Pemasukan' ? '+' : '−'}{formatCurrency(transaction.amount)}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-3.5">
                        <button type="button" onClick={() => openEditTransaction(transaction)} className="text-blue-700 hover:underline">Edit</button>
                        <span className="px-1 text-slate-300">·</span>
                        <button type="button" onClick={() => setDeletingTransaction(transaction)} className="text-blue-700 hover:underline">Hapus</button>
                      </td>
                    </tr>
                  ))}
                  {visibleTransactions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-10 text-center text-slate-500">Tidak ada transaksi yang sesuai dengan filter.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[9px] text-slate-500">
              <p>Menampilkan {filteredTransactions.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredTransactions.length)} dari {filteredTransactions.length} transaksi dalam filter ini</p>
              <div className="flex items-center gap-2 rounded-md border border-slate-200 px-2 py-1.5">
                <button type="button" aria-label="Halaman sebelumnya" disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="text-slate-500 disabled:opacity-40"><ChevronLeft size={13} /></button>
                <span className="min-w-3 text-center font-semibold text-slate-800">{page}</span>
                <button type="button" aria-label="Halaman berikutnya" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)} className="text-slate-500 disabled:opacity-40"><ChevronRight size={13} /></button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="transaction-form-title" className="w-full max-w-[460px] rounded-xl bg-white p-4 shadow-xl sm:p-4">
            <div className="mb-2">
              <h2 id="transaction-form-title" className="text-base font-bold text-[#1d3155]">{editingTransaction ? 'Edit transaksi' : 'Tambah transaksi'}</h2>
              {editingTransaction && (
                <p className="mt-1 text-[10px] text-slate-500">
                  {editingTransaction.type} · {formatDate(editingTransaction.date)}
                </p>
              )}
            </div>
            <form onSubmit={saveTransaction}>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="block text-[10px] font-semibold text-slate-800">
                  Nominal *
                  <span className="mt-1 flex h-8 items-center rounded-md border border-slate-200 px-3 focus-within:border-blue-400">
                    <span className="mr-2 font-normal text-slate-500">Rp</span>
                    <input
                      required
                      inputMode="numeric"
                      aria-label="Nominal transaksi"
                      value={new Intl.NumberFormat('id-ID').format(draft.amount || 0)}
                      onChange={(event) => setDraft({ ...draft, amount: Number(event.target.value.replace(/\D/g, '')) || 0 })}
                      className="w-full bg-transparent text-[10px] font-normal text-slate-700 outline-none"
                    />
                  </span>
                </label>
                <label className="block text-[10px] font-semibold text-slate-800">
                  Tanggal *
                  <input required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-3 text-[10px] font-normal outline-none focus:border-blue-400" />
                </label>
                <label className="block text-[10px] font-semibold text-slate-800">
                  Kategori *
                  <select required value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-3 text-[10px] font-normal outline-none focus:border-blue-400">
                    {[...new Set([...categories, draft.category])].map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>
                {!editingTransaction && (
                  <label className="block text-[10px] font-semibold text-slate-800">
                  Jenis
                  <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as TransactionType })} className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[10px] font-normal">
                    <option value="Pengeluaran">Pengeluaran</option>
                    <option value="Pemasukan">Pemasukan</option>
                  </select>
                  </label>
                )}
                <label className={`block text-[10px] font-semibold text-slate-800 ${editingTransaction ? 'sm:col-span-1' : 'sm:col-span-2'}`}>
                  Deskripsi
                  <input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="mt-1 h-8 w-full rounded-md border border-slate-200 px-3 text-[10px] font-normal outline-none focus:border-blue-400" />
                </label>
              </div>
              {formError && <p role="alert" className="mt-2 text-[10px] text-red-600">{formError}</p>}
              <div className="mt-2.5 flex justify-end gap-2 border-t border-slate-100 pt-2.5">
                <button type="button" onClick={() => setIsFormOpen(false)} className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white hover:bg-blue-700">{editingTransaction ? 'Simpan perubahan' : 'Simpan transaksi'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {deletingTransaction && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-3">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-transaction-title" aria-describedby="delete-transaction-description" className="w-full max-w-[340px] rounded-xl bg-white p-4 shadow-xl">
            <h2 id="delete-transaction-title" className="text-sm font-bold text-[#1d3155]">Hapus transaksi?</h2>
            <p id="delete-transaction-description" className="mt-2 text-[10px] leading-relaxed text-slate-600">
              “{deletingTransaction.description}” ({formatCurrency(deletingTransaction.amount)}) akan dihapus. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setDeletingTransaction(null)} className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 hover:bg-slate-50">Batal</button>
              <button type="button" onClick={confirmDeleteTransaction} className="rounded-md bg-red-600 px-3 py-2 text-[10px] font-semibold text-white hover:bg-red-700">Hapus transaksi</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default TransactionsPage;
