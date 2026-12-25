import { useTranslation } from 'react-i18next';
import React from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUnreadNotificationCount } from '../hooks/useUnreadNotificationCount';

const NotificationBell: React.FC = () => {
  const { t } = useTranslation();
  const { unreadCount } = useUnreadNotificationCount();
  const hasUnreadNotifications = (unreadCount ?? 0) > 0;

  return (
    <Link
      to="/notifications"
      aria-label={hasUnreadNotifications ? t('Notifikasi, ada yang belum dibaca') : t('Notifikasi')}
      title={hasUnreadNotifications ? t('Ada notifikasi belum dibaca') : undefined}
      className="relative text-slate-500 hover:text-blue-700"
    >
      <Bell size={19} />
      {hasUnreadNotifications && (
        <span aria-hidden="true" className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />
      )}
    </Link>
  );
};

export default NotificationBell;
