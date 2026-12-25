import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  LayoutDashboard,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import ProfileDropdown from '../components/ProfileDropdown';
import MobileNavigation from '../components/LazyMobileNavigation';
import DesktopSidebarToggle from '../components/DesktopSidebarToggle';
import { PageSkeleton, SkeletonBlock } from '../components/LoadingStates';
import { useProfileUsername } from '../hooks/useProfileUsername';
import { AppLanguage, getAppLanguage, setAppLanguage } from '../services/appLanguage';
import {
  getCurrentUserId,
  loadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationRecord,
  subscribeToNotifications,
} from '../services/notifications';
import { getTodayInJakarta } from '../services/transactions';

type NotificationFilter = 'all' | 'unread' | 'read';

const copy = {
  id: {
    nav: ['Ringkasan', 'Transaksi', 'Pemasukan', 'Pengeluaran', 'Notifikasi', 'Ikhtisar Pasar', 'Pengaturan'],
    workspace: 'Menu utama',
    breadcrumb: 'Ringkasan',
    eyebrow: '05 / PUSAT NOTIFIKASI',
    title: 'Notifikasi',
    description: 'Tinjau pemberitahuan tentang batas pengeluaran bulanan.',
    markAll: 'Tandai semua dibaca',
    markingAll: 'Memperbarui...',
    filterGroup: 'Filter notifikasi',
    filters: ['Semua', 'Belum dibaca', 'Sudah dibaca'],
    today: 'Hari ini',
    yesterday: 'Kemarin',
    earlier: 'Sebelumnya',
    unread: 'Belum dibaca',
    read: 'Sudah dibaca',
    markRead: 'Tandai dibaca',
    updating: 'Memperbarui...',
    loading: 'Memuat notifikasi',
    emptyAll: 'Belum ada notifikasi.',
    emptyUnread: 'Semua notifikasi sudah dibaca.',
    emptyRead: 'Belum ada notifikasi yang dibaca.',
    unavailable: 'Notifikasi tidak dapat dimuat.',
    reached: 'Batas bulanan tercapai',
    exceeded: 'Batas bulanan terlampaui',
    reachedMessage: (total: string, limit: string) => `Pengeluaran bulan ini mencapai ${total} dari batas ${limit}.`,
    exceededMessage: (total: string, limit: string) => `Pengeluaran bulan ini ${total} telah melampaui batas ${limit}.`,
    reachedFallback: (month: string) => `Pengeluaran bulan ini telah mencapai batas untuk ${month}.`,
    exceededFallback: (month: string) => `Pengeluaran bulan ini telah melampaui batas untuk ${month}.`,
    profileError: 'Gagal memuat profil:',
    timezone: 'Zona waktu notifikasi: Asia/Jakarta (WIB).',
    language: 'Bahasa tampilan notifikasi',
    wib: 'WIB',
    sessionError: 'Sesi login tidak ditemukan. Silakan login kembali.',
    loadError: 'Tidak dapat memuat notifikasi.',
    updateError: 'Tidak dapat memperbarui notifikasi.',
  },
  en: {
    nav: ['Overview', 'Transactions', 'Income', 'Expenses', 'Notifications', 'Market Overview', 'Settings'],
    workspace: 'Main menu',
    breadcrumb: 'Overview',
    eyebrow: '05 / NOTIFICATION CENTER',
    title: 'Notifications',
    description: 'Review alerts about your monthly spending limit.',
    markAll: 'Mark all as read',
    markingAll: 'Updating...',
    filterGroup: 'Notification filters',
    filters: ['All', 'Unread', 'Read'],
    today: 'Today',
    yesterday: 'Yesterday',
    earlier: 'Earlier',
    unread: 'Unread',
    read: 'Read',
    markRead: 'Mark as read',
    updating: 'Updating...',
    loading: 'Loading notifications',
    emptyAll: 'No notifications yet.',
    emptyUnread: 'All notifications have been read.',
    emptyRead: 'There are no read notifications.',
    unavailable: 'Notifications could not be loaded.',
    reached: 'Monthly limit reached',
    exceeded: 'Monthly limit exceeded',
    reachedMessage: (total: string, limit: string) => `Monthly spending reached ${total}, matching the limit of ${limit}.`,
    exceededMessage: (total: string, limit: string) => `Monthly spending of ${total} exceeded the limit of ${limit}.`,
    reachedFallback: (month: string) => `Monthly spending reached the limit for ${month}.`,
    exceededFallback: (month: string) => `Monthly spending exceeded the limit for ${month}.`,
    profileError: 'Could not load profile:',
    timezone: 'Notification time zone: Asia/Jakarta (WIB).',
    language: 'Notification display language',
    wib: 'WIB',
    sessionError: 'Login session was not found. Please sign in again.',
    loadError: 'Unable to load notifications.',
    updateError: 'Unable to update notifications.',
  },
};

const navigation = [
  { label: 'Ringkasan', icon: LayoutDashboard, to: '/dashboard' },
  { label: 'Transaksi', icon: Receipt, to: '/transactions' },
  { label: 'Pemasukan', icon: ArrowDownRight, to: '/income' },
  { label: 'Pengeluaran', icon: ArrowUpRight, to: '/expenses' },
  { label: 'Notifikasi', icon: Bell, to: '/notifications', active: true },
  { label: 'Ikhtisar Pasar', icon: TrendingUp, to: '/market' },
  { label: 'Pengaturan', icon: Settings, to: '/settings' },
];

const getYesterdayInJakarta = () => {
  const yesterday = new Date(`${getTodayInJakarta()}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return yesterday.toISOString().slice(0, 10);
};

const getDayLabel = (datetime: string, language: AppLanguage) => {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date(datetime));
  if (day === getTodayInJakarta()) return copy[language].today;
  if (day === getYesterdayInJakarta()) return copy[language].yesterday;
  return copy[language].earlier;
};

const formatNotificationTime = (datetime: string, includeDate: boolean, language: AppLanguage) => {
  const date = new Date(datetime);
  const locale = language === 'id' ? 'id-ID' : 'en-US';
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  if (!includeDate) return `${time} ${copy[language].wib}`;

  const dateLabel = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date);
  return `${dateLabel} · ${time} ${copy[language].wib}`;
};

const formatCurrency = (amount: number, language: AppLanguage) =>
  `Rp${new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', { maximumFractionDigits: 2 }).format(amount)}`;

const getAmountsFromMessage = (message: string) =>
  Array.from(message.matchAll(/Rp\s*([\d.,]+)/gi), ([, rawAmount]) => {
    const commaCount = (rawAmount.match(/,/g) ?? []).length;
    const periodCount = (rawAmount.match(/\./g) ?? []).length;
    let normalized = rawAmount;

    if (commaCount && periodCount) {
      normalized = rawAmount.lastIndexOf(',') > rawAmount.lastIndexOf('.')
        ? rawAmount.replace(/\./g, '').replace(',', '.')
        : rawAmount.replace(/,/g, '');
    } else if (commaCount > 1 || periodCount > 1) {
      normalized = rawAmount.replace(/[,.]/g, '');
    } else if (commaCount === 1) {
      normalized = /,\d{1,2}$/.test(rawAmount) ? rawAmount.replace(',', '.') : rawAmount.replace(',', '');
    } else if (periodCount === 1 && !/\.\d{1,2}$/.test(rawAmount)) {
      normalized = rawAmount.replace('.', '');
    }

    return Number(normalized);
  }).filter(Number.isFinite);

const getNotificationTitle = (notification: NotificationRecord, language: AppLanguage) => {
  if (language === 'id') return notification.title;
  return notification.type === 'monthly_limit_reached' ? copy.en.reached : copy.en.exceeded;
};

const getNotificationMessage = (notification: NotificationRecord, language: AppLanguage) => {
  const amounts = getAmountsFromMessage(notification.message);
  const month = new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${notification.reference_month}T00:00:00+07:00`));

  if (amounts.length >= 2) {
    const [total, limit] = amounts.map((amount) => formatCurrency(amount, language));
    return notification.type === 'monthly_limit_reached'
      ? copy[language].reachedMessage(total, limit)
      : copy[language].exceededMessage(total, limit);
  }
  if (language === 'id') return notification.message;
  return notification.type === 'monthly_limit_reached'
    ? copy.en.reachedFallback(month)
    : copy.en.exceededFallback(month);
};

const NotificationsPage: React.FC = () => {
  const {
    displayName,
    isLoading: isCheckingSession,
    errorMessage: profileError,
  } = useProfileUsername();
  const [language, setLanguage] = useState<AppLanguage>(getAppLanguage);
  const t = copy[language];
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    let latestRequest = 0;
    if (isCheckingSession) return () => { active = false; };

    const refreshNotifications = async (userId: string) => {
      const requestId = ++latestRequest;
      try {
        const result = await loadNotifications(userId);
        if (active && requestId === latestRequest) {
          setNotifications(result);
          setErrorMessage('');
        }
      } catch (error) {
        if (active && requestId === latestRequest) {
          setErrorMessage(error instanceof Error ? error.message : copy.id.loadError);
        }
      } finally {
        if (active && requestId === latestRequest) setIsLoading(false);
      }
    };

    const initializeNotifications = async () => {
      setIsLoading(true);
      try {
        const userId = await getCurrentUserId();
        if (!active) return;
        unsubscribe = subscribeToNotifications(
          userId,
          () => { void refreshNotifications(userId); },
          (message) => { if (active) setErrorMessage(message); }
        );
        await refreshNotifications(userId);
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : copy.id.loadError);
          setIsLoading(false);
        }
      }
    };

    void initializeNotifications();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isCheckingSession]);

  const handleLanguageChange = (nextLanguage: AppLanguage) => {
    setAppLanguage(nextLanguage);
    setLanguage(nextLanguage);
  };
  const unreadCount = notifications.filter(({ is_read }) => !is_read).length;
  const visibleNotifications = useMemo(
    () => notifications.filter(({ is_read }) => (
      filter === 'all' || (filter === 'unread' ? !is_read : is_read)
    )),
    [notifications, filter]
  );
  const groupedNotifications = useMemo(() => {
    const groups = new Map<string, NotificationRecord[]>();
    visibleNotifications.forEach((notification) => {
      const label = getDayLabel(notification.created_at, language);
      const group = groups.get(label);
      if (group) group.push(notification);
      else groups.set(label, [notification]);
    });
    return [t.today, t.yesterday, t.earlier]
      .filter((label) => groups.has(label))
      .map((label) => ({ label, notifications: groups.get(label) ?? [] }));
  }, [visibleNotifications, language, t]);

  const handleMarkRead = async (id: string) => {
    setUpdatingId(id);
    setErrorMessage('');
    try {
      await markNotificationRead(id);
      setNotifications((current) =>
        current.map((notification) => notification.id === id ? { ...notification, is_read: true } : notification)
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy[language].updateError);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    setIsMarkingAll(true);
    setErrorMessage('');
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, is_read: true })));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy[language].updateError);
    } finally {
      setIsMarkingAll(false);
    }
  };

  if (isCheckingSession) return <PageSkeleton label={language === 'id' ? 'notifikasi' : 'notifications'} />;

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
        <p className="desktop-sidebar-heading mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{t.workspace}</p>
        <nav aria-label={t.workspace} className="space-y-1">
          {navigation.map(({ label, icon: Icon, to, active }, index) => {
            const navLabel = t.nav[index];
            const className = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] ${
              active ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-500'
            }`;
            const content = (
              <>
                <Icon size={17} strokeWidth={1.8} />
                <span className="desktop-sidebar-label flex-1">{navLabel}</span>
                {index === 4 && unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-100 px-1 text-[10px] font-bold text-blue-700">
                    {unreadCount}
                  </span>
                )}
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
        <div className="desktop-sidebar-footer mt-auto rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] font-semibold text-slate-500">{language === 'id' ? 'Waktu lokal' : 'Local time'}</p>
          <p className="mt-1 text-sm font-bold text-[#213453]">{language === 'id' ? 'Jakarta, WIB' : 'Jakarta, Indonesia'}</p>
          <p className="mt-1 text-[11px] text-slate-400">UTC +7</p>
        </div>
      </aside>

      <div className="desktop-content min-h-screen lg:pl-64">
        <header className="flex min-h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <MobileNavigation language={language} />
            <div className="hidden text-xs text-slate-400 sm:block">
              {t.breadcrumb} <span className="px-2">/</span><span className="font-semibold text-slate-700">{t.title}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <div role="group" aria-label={t.language} className="flex items-center rounded-md bg-slate-100 p-0.5">
              {(['id', 'en'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={language === option}
                  onClick={() => handleLanguageChange(option)}
                  className={`rounded px-2 py-1 text-[9px] font-semibold ${
                    language === option ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {option.toUpperCase()}
                </button>
              ))}
            </div>
            <Link to="/notifications" aria-label="Notifikasi" aria-current="page" className="relative text-blue-700">
              <Bell size={19} />
              {unreadCount > 0 && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />}
            </Link>
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={displayName} />
          </div>
        </header>

        <main className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-[1500px] flex-col px-4 py-7 sm:px-8 sm:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-700">{t.eyebrow}</p>
              <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight text-[#172d4d]">{t.title}</h1>
              <p className="mt-1.5 text-sm text-slate-500">{t.description}</p>
            </div>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={!unreadCount || isMarkingAll || updatingId !== null}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isMarkingAll ? t.markingAll : t.markAll}
            </button>
          </div>

          {profileError && (
            <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {t.profileError} {profileError}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{errorMessage}</p>
          )}

          <section aria-label="Daftar notifikasi" className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div role="group" aria-label={t.filterGroup} className="flex flex-wrap gap-2 border-b border-slate-100 pb-5">
              {([
                { value: 'all', label: t.filters[0] },
                { value: 'unread', label: `${t.filters[1]} (${unreadCount})` },
                { value: 'read', label: t.filters[2] },
              ] as const).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={`h-10 rounded-md border px-3 sm:px-5 text-[13px] font-semibold ${
                    filter === value
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div aria-label={t.loading} aria-busy="true" className="space-y-5 pt-5">
                {Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="flex items-center gap-3 rounded-lg bg-slate-50 p-4">
                    <SkeletonBlock className="h-8 w-8 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <SkeletonBlock className="h-3 w-44 max-w-full" />
                      <SkeletonBlock className="mt-2 h-3 w-3/4" />
                      <SkeletonBlock className="mt-2 h-2 w-24" />
                    </div>
                    <SkeletonBlock className="h-8 w-24 shrink-0" />
                  </div>
                ))}
              </div>
            ) : groupedNotifications.length ? (
              <div className="space-y-5 pt-5">
                {groupedNotifications.map(({ label, notifications: group }) => (
                  <section key={label} aria-labelledby={`notification-group-${label}`} className="space-y-3">
                    <h2 id={`notification-group-${label}`} className="text-[13px] font-semibold text-slate-500">{label}</h2>
                    {group.map((notification) => {
                      const exceeded = notification.type === 'monthly_limit_exceeded';
                      return (
                        <article
                          key={notification.id}
                          className={`flex flex-col gap-4 rounded-lg p-4 sm:flex-row sm:items-center sm:p-5 ${
                            notification.is_read ? 'bg-slate-50' : 'bg-blue-50/70'
                          }`}
                        >
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                            exceeded ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
                          }`}>
                            <AlertTriangle size={20} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-[#1d3155]">{getNotificationTitle(notification, language)}</h3>
                            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{getNotificationMessage(notification, language)}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatNotificationTime(notification.created_at, label !== t.today, language)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:w-36 sm:flex-col sm:items-stretch sm:gap-1">
                            {notification.is_read ? (
                              <span className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-center text-xs font-semibold text-slate-600">
                                {t.read}
                              </span>
                            ) : (
                              <>
                                <span className="text-xs font-semibold text-blue-700 sm:text-center">{t.unread}</span>
                                <button
                                  type="button"
                                  disabled={updatingId !== null || isMarkingAll}
                                  onClick={() => void handleMarkRead(notification.id)}
                                  className="rounded-md px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50 sm:text-center"
                                >
                                  {updatingId === notification.id ? t.updating : t.markRead}
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </section>
                ))}
              </div>
            ) : (
              <p role="status" className="grid min-h-56 flex-1 place-items-center py-12 text-center text-sm text-slate-500">
                {errorMessage && !notifications.length
                  ? t.unavailable
                  : filter === 'unread'
                  ? t.emptyUnread
                  : filter === 'read'
                    ? t.emptyRead
                    : t.emptyAll}
              </p>
            )}
          </section>

          <p className="mt-3 text-xs text-slate-500">{t.timezone}</p>
        </main>
      </div>
    </div>
  );
};

export default NotificationsPage;
