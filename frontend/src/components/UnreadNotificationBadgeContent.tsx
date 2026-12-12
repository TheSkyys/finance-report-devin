import React from 'react';
import { useUnreadNotificationCount } from '../hooks/useUnreadNotificationCount';

const UnreadNotificationBadgeContent: React.FC = () => {
  const { unreadCount, errorMessage } = useUnreadNotificationCount();

  if (errorMessage) {
    return (
      <span
        aria-label="Jumlah notifikasi gagal dimuat"
        title={errorMessage}
        className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-100 px-1 text-[10px] font-bold text-red-700"
      >
        !
      </span>
    );
  }
  if (unreadCount === null || unreadCount === 0) return null;

  return (
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-100 px-1 text-[10px] font-bold text-blue-700">
      {unreadCount}
    </span>
  );
};

export default UnreadNotificationBadgeContent;
