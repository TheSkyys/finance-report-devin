import { useEffect, useState } from 'react';
import {
  getCurrentUserId,
  loadUnreadNotificationCount,
  subscribeToNotifications,
} from '../services/notifications';

export function useUnreadNotificationCount() {
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};

    const loadCount = async (userId: string) => {
      try {
        const count = await loadUnreadNotificationCount(userId);
        if (active) {
          setUnreadCount(count);
          setErrorMessage('');
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Gagal memuat jumlah notifikasi.');
        }
      }
    };

    const initialize = async () => {
      try {
        const userId = await getCurrentUserId();
        if (!active) return;
        unsubscribe = subscribeToNotifications(
          userId,
          () => { void loadCount(userId); },
          (message) => { if (active) setErrorMessage(message); }
        );
        await loadCount(userId);
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Gagal memuat jumlah notifikasi.');
        }
      }
    };

    void initialize();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { unreadCount, errorMessage };
}
