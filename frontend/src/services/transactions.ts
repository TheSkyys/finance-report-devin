import { supabase } from '../config/supabase';

export type TransactionDirection = 'Pemasukan' | 'Pengeluaran';

export type TransactionCategory = {
  id: number;
  description: string;
};

export const getTodayInJakarta = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());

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
  return data ?? [];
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
}: {
  categoryId: number;
  amount: number;
  date: string;
  description: string;
}): Promise<void> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

  const datetime = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(datetime.getTime())) throw new Error('Tanggal transaksi tidak valid.');

  const { error } = await supabase.from('transactions').insert({
    user_id: user.id,
    description: description.trim() || null,
    datetime: datetime.toISOString(),
    id_category: categoryId,
    amount,
  });

  if (error) throw error;
}
