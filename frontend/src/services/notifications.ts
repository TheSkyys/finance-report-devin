import { supabase } from '../config/supabase';

export type NotificationType = 'monthly_limit_reached' | 'monthly_limit_exceeded';

export type NotificationRecord = {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  reference_month: string;
  is_read: boolean;
  created_at: string;
};

export async function getCurrentUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
  return user.id;
}

export async function loadNotifications(userId?: string): Promise<NotificationRecord[]> {
  const ownerId = userId ?? await getCurrentUserId();
  const { data, error } = await supabase
    .from('notifications')
    .select('id, title, message, type, reference_month, is_read, created_at')
    .eq('user_id', ownerId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((value: unknown) => {
    if (!value || typeof value !== 'object') throw new Error('Data notifikasi tidak valid.');
    const row = value as Record<string, unknown>;
    if (
      typeof row.id !== 'string' ||
      typeof row.title !== 'string' ||
      typeof row.message !== 'string' ||
      (row.type !== 'monthly_limit_reached' && row.type !== 'monthly_limit_exceeded') ||
      typeof row.reference_month !== 'string' ||
      typeof row.is_read !== 'boolean' ||
      typeof row.created_at !== 'string' ||
      Number.isNaN(new Date(row.created_at).getTime())
    ) {
      throw new Error('Data notifikasi tidak valid.');
    }

    return {
      id: row.id,
      title: row.title,
      message: row.message,
      type: row.type,
      reference_month: row.reference_month,
      is_read: row.is_read,
      created_at: row.created_at,
    };
  });
}

export async function loadUnreadNotificationCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) throw error;
  return count ?? 0;
}

export function subscribeToNotifications(
  userId: string,
  onChange: () => void,
  onError: (message: string) => void
): () => void {
  let active = true;
  const channel = supabase
    .channel(`notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      onChange
    )
    .subscribe((status, error) => {
      if (active && (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT')) {
        onError(error?.message ?? `Realtime subscription ${status.toLowerCase()}.`);
      }
    });

  return () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Notifikasi tidak ditemukan.');
}

export async function markAllNotificationsRead(): Promise<number> {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)
    .select('id');

  if (error) throw error;
  return data?.length ?? 0;
}
