import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  LayoutDashboard,
  Menu,
  Receipt,
  Settings,
  TrendingUp,
  X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { AppLanguage } from '../services/appLanguage';

type MobileNavigationProps = {
  language?: AppLanguage;
};

const navigation = [
  { to: '/dashboard', label: { id: 'Ringkasan', en: 'Overview' }, icon: LayoutDashboard },
  { to: '/transactions', label: { id: 'Transaksi', en: 'Transactions' }, icon: Receipt },
  { to: '/income', label: { id: 'Pemasukan', en: 'Income' }, icon: ArrowDownRight },
  { to: '/expenses', label: { id: 'Pengeluaran', en: 'Expenses' }, icon: ArrowUpRight },
  { to: '/notifications', label: { id: 'Notifikasi', en: 'Notifications' }, icon: Bell },
  { to: '/settings', label: { id: 'Pengaturan', en: 'Settings' }, icon: Settings },
  { label: { id: 'Ikhtisar Pasar', en: 'Market Overview' }, icon: TrendingUp },
];

const MobileNavigation: React.FC<MobileNavigationProps> = ({ language = 'id' }) => {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const labels = language === 'id'
    ? { open: 'Buka menu navigasi', close: 'Tutup menu navigasi', title: 'Menu utama' }
    : { open: 'Open navigation menu', close: 'Close navigation menu', title: 'Main menu' };

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        aria-label={isOpen ? labels.close : labels.open}
        aria-expanded={isOpen}
        aria-controls={isOpen ? 'mobile-primary-navigation' : undefined}
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
      >
        <Menu size={18} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-slate-950/45"
          />
          <aside
            id="mobile-primary-navigation"
            aria-label={labels.title}
            className="absolute inset-y-0 left-0 flex w-[min(19rem,85vw)] flex-col bg-white px-5 py-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold tracking-wide text-[#142847]">FINANCE</span>
              <button
                type="button"
                aria-label={labels.close}
                onClick={() => setIsOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <nav className="mt-8 space-y-1">
              {navigation.map(({ to, label, icon: Icon }) => {
                const active = to === pathname;
                const className = `flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
                  active ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-600 hover:bg-slate-50'
                }`;
                return to ? (
                  <Link
                    key={to}
                    to={to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setIsOpen(false)}
                    className={className}
                  >
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    {label[language]}
                  </Link>
                ) : (
                  <div key={label.id} aria-disabled="true" className={`${className} text-slate-400`}>
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    {label[language]}
                  </div>
                );
              })}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
};

export default MobileNavigation;
