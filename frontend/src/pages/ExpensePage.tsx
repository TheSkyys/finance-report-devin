import React, { FormEvent, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProfileUsername } from '../hooks/useProfileUsername';

const categories = [
  'Makanan',
  'Transportasi',
  'Belanja',
  'Tagihan',
  'Kesehatan',
  'Hiburan',
  'Pendidikan',
  'Lainnya',
];
const monthlyExpenseBeforeDraft = 825000;
const monthlyBudget = 1000000;

const formatCurrency = (amount: number) =>
  `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses', active: true },
  { label: 'Notifikasi', icon: Bell, count: '2' },
  { label: 'Ikhtisar Pasar', icon: TrendingUp },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const ExpensePage: React.FC = () => {
  const { displayName, errorMessage } = useProfileUsername();
  const [amount, setAmount] = useState('185000');
  const [date, setDate] = useState('2026-12-09');
  const [category, setCategory] = useState('Makanan');
  const [description, setDescription] = useState('Makan siang tim');
  const [message, setMessage] = useState('');
  const numericAmount = Number(amount) || 0;
  const projectedMonthlyExpense = monthlyExpenseBeforeDraft + numericAmount;
  const exceedsMonthlyBudget = projectedMonthlyExpense > monthlyBudget;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('Pratinjau diperbarui. Data belum dikirim atau disimpan ke database.');
  };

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
          {navigation.map(({ label, icon: Icon, to, count, active }) => {
            const className = `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs ${
              active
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
              <Link key={label} to={to} aria-current={active ? 'page' : undefined} className={className}>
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
          <div className="text-[11px] text-slate-500">Ruang kerja <span className="px-2">/</span><span className="font-semibold text-slate-800">Pengeluaran</span></div>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="hidden rounded-md bg-slate-50 px-2 py-1 text-slate-500 sm:block"><b className="text-blue-600">ID</b> / EN</span>
            <button type="button" aria-label="Notifikasi" className="rounded-md bg-slate-50 p-1.5 text-slate-600"><Bell size={14} /></button>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{displayName.slice(0, 2).toUpperCase()}</span>
            <span className="hidden font-semibold text-slate-700 sm:block">{displayName}</span>
            <ChevronDown size={12} className="text-slate-500" />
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
                        value={new Intl.NumberFormat('id-ID').format(numericAmount)}
                        onChange={(event) => {
                          setAmount(event.target.value.replace(/\D/g, ''));
                          setMessage('');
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
                      onChange={(event) => { setDate(event.target.value); setMessage(''); }}
                      className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-3 text-[10px] font-normal text-slate-600 outline-none focus:border-blue-400"
                    />
                  </label>
                </div>

                <label className="mt-3 block text-[10px] font-semibold text-slate-800">
                  Kategori *
                  <span className="relative mt-1 block">
                    <select
                      required
                      value={category}
                      onChange={(event) => { setCategory(event.target.value); setMessage(''); }}
                      className="h-8 w-full appearance-none rounded-md border border-slate-200 bg-white px-3 pr-8 text-[10px] font-normal text-slate-600 outline-none focus:border-blue-400"
                    >
                      {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                    <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  </span>
                </label>

                <label className="mt-3 block text-[10px] font-semibold text-slate-800">
                  Deskripsi
                  <input
                    maxLength={200}
                    value={description}
                    onChange={(event) => { setDescription(event.target.value); setMessage(''); }}
                    className="mt-1 h-8 w-full rounded-md border border-slate-200 px-3 text-[10px] font-normal text-slate-600 outline-none focus:border-blue-400"
                  />
                </label>

                <p className="mt-3 text-[9px] text-slate-500">Maks. 200 karakter · Tanggal mengikuti Asia/Jakarta (WIB).</p>
                <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  {message && <p role="status" className="mr-auto text-[10px] text-blue-700">{message}</p>}
                  <Link to="/transactions" className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 hover:bg-slate-50">Batal</Link>
                  <button type="submit" disabled={numericAmount <= 0} className="rounded-md bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                    Simpan pengeluaran
                  </button>
                </div>
              </form>
            </section>

            <aside className="space-y-3">
              <section aria-labelledby="expense-categories-title" className="rounded-xl border border-slate-200 bg-white p-4">
                <h2 id="expense-categories-title" className="text-sm font-bold text-[#1d3155]">Kategori tersedia</h2>
                <p className="mt-1 text-[10px] text-slate-500">Pilih kategori yang paling sesuai.</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={category === item}
                      onClick={() => { setCategory(item); setMessage(''); }}
                      className={`rounded-md px-2 py-1 text-[9px] font-medium ${category === item ? 'bg-blue-100 text-blue-800' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </section>
              <section aria-label="Pratinjau batas bulanan" className={`rounded-xl p-4 ${exceedsMonthlyBudget ? 'bg-amber-50' : 'bg-blue-50'}`}>
                <p className={`text-[10px] font-semibold ${exceedsMonthlyBudget ? 'text-amber-800' : 'text-blue-700'}`}>Pratinjau batas bulanan</p>
                <p className="mt-2 text-base font-bold tracking-tight text-[#1d3155]">
                  {formatCurrency(projectedMonthlyExpense)} / {formatCurrency(monthlyBudget)}
                </p>
                <p className={`mt-1 text-[9px] leading-relaxed ${exceedsMonthlyBudget ? 'text-amber-800' : 'text-blue-700'}`}>
                  {exceedsMonthlyBudget
                    ? 'Jika disimpan, pengeluaran bulan ini akan melewati batas bulanan.'
                    : `Sisa batas bulanan ${formatCurrency(monthlyBudget - projectedMonthlyExpense)} setelah transaksi ini.`}
                </p>
              </section>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ExpensePage;
