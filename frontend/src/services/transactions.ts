import { supabase } from '../config/supabase';

export type TransactionDirection = 'Pemasukan' | 'Pengeluaran';

export type TransactionCategory = {
  id: number;
  description: string;
  direction: TransactionDirection;
};

export type TransactionRecord = {
  id: string;
  description: string | null;
  datetime: string;
  categoryId: number;
  category: string;
  direction: TransactionDirection;
  amount: number;
};

export type TransactionInput = {
  categoryId: number;
  amount: number;
  date: string;
  description: string;
};

export const getTodayInJakarta = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());

export const getDateInJakarta = (datetime: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date(datetime));

export const getCurrentMonthInJakarta = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());

export async function loadTransactionCategories(
  direction: TransactionDirection
): Promise<TransactionCategory[]> {
  const type = direction === 'Pemasukan' ? 'Income' : 'Expense';
  const { data, error } = await supabase
    .from('categories')
    .select('id, description')
    .eq('types', type)
    .order('description');

  if (error) throw error;
  return (data ?? []).map((category) => ({ ...category, direction }));
}

export async function loadAllTransactionCategories(): Promise<TransactionCategory[]> {
  const [incomeCategories, expenseCategories] = await Promise.all([
    loadTransactionCategories('Pemasukan'),
    loadTransactionCategories('Pengeluaran'),
  ]);
  return [...incomeCategories, ...expenseCategories].sort((a, b) =>
    a.description.localeCompare(b.description, 'id')
  );
}

export async function loadTransactions(): Promise<TransactionRecord[]> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

  // shortcut: loads all user rows for client-side filters and totals; paginate server-side if histories grow.
  const { data, error } = await supabase
    .from('transactions')
    .select('id, description, datetime, id_category, amount, categories!transactions_id_category_fkey(description, types)')
    .eq('user_id', user.id)
    .order('datetime', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((value: unknown) => {
    if (!value || typeof value !== 'object') throw new Error('Data transaksi tidak valid.');
    const row = value as Record<string, unknown>;
    const relation = row.categories;
    const categoryValue = Array.isArray(relation) ? relation[0] : relation;
    if (!categoryValue || typeof categoryValue !== 'object') {
      throw new Error('Kategori transaksi tidak ditemukan.');
    }

    const category = categoryValue as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.datetime !== 'string') {
      throw new Error('Data transaksi tidak valid.');
    }
    if (typeof category.description !== 'string') {
      throw new Error('Data kategori transaksi tidak valid.');
    }
    if (category.types !== 'Income' && category.types !== 'Expense') {
      throw new Error('Jenis kategori transaksi tidak valid.');
    }
    const categoryId = Number(row.id_category);
    const amount = Number(row.amount);
    if (!Number.isFinite(categoryId) || !Number.isFinite(amount)) {
      throw new Error('Nominal atau kategori transaksi tidak valid.');
    }

    return {
      id: row.id,
      description: typeof row.description === 'string' ? row.description : null,
      datetime: row.datetime,
      categoryId,
      category: category.description,
      direction: category.types === 'Income' ? 'Pemasukan' : 'Pengeluaran',
      amount,
    };
  });
}

export async function loadTransactionBalance(): Promise<number> {
  const transactions = await loadTransactions();
  return transactions.reduce(
    (balance, transaction) =>
      balance + (transaction.direction === 'Pemasukan' ? transaction.amount : -transaction.amount),
    0
  );
}

export async function loadCurrentMonthExpenseTotal(categoryIds: number[]): Promise<number> {
  if (!categoryIds.length) return 0;

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

  const currentMonth = getCurrentMonthInJakarta();
  const [year, month] = currentMonth.split('-').map(Number);
  const nextMonth = new Date(Date.UTC(year, month, 1));
  const start = new Date(`${currentMonth}-01T00:00:00+07:00`).toISOString();
  const end = new Date(
    `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, '0')}-01T00:00:00+07:00`
  ).toISOString();

  const { data, error } = await supabase
    .from('transactions')
    .select('amount')
    .eq('user_id', user.id)
    .in('id_category', categoryIds)
    .gte('datetime', start)
    .lt('datetime', end);

  if (error) throw error;
  return (data ?? []).reduce((total, transaction) => total + Number(transaction.amount), 0);
}

export async function createTransaction({
  categoryId,
  amount,
  date,
  description,
}: TransactionInput): Promise<void> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

  const { error } = await supabase.from('transactions').insert({
    user_id: user.id,
    description: description.trim() || null,
    datetime: toTransactionDatetime(date),
    id_category: categoryId,
    amount,
  });

  if (error) throw error;
}

export async function updateTransaction(id: string, {
  categoryId,
  amount,
  date,
  description,
}: TransactionInput): Promise<void> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

  const { data, error } = await supabase
    .from('transactions')
    .update({
      description: description.trim() || null,
      datetime: toTransactionDatetime(date),
      id_category: categoryId,
      amount,
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Transaksi tidak ditemukan atau tidak dapat diperbarui.');
}

export async function deleteTransaction(id: string): Promise<void> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

  const { data, error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Transaksi tidak ditemukan atau tidak dapat dihapus.');
}

function toTransactionDatetime(date: string): string {
  const datetime = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(datetime.getTime())) throw new Error('Tanggal transaksi tidak valid.');
  return datetime.toISOString();
}
