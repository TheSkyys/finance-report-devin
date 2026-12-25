import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

const SIDEBAR_STATE_KEY = 'finance-report-sidebar-collapsed';

const DesktopSidebarToggle: React.FC = () => {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_STATE_KEY) === 'true'
  );

  useEffect(() => {
    document.documentElement.classList.toggle('sidebar-collapsed', isCollapsed);
    localStorage.setItem(SIDEBAR_STATE_KEY, String(isCollapsed));
  }, [isCollapsed]);

  return (
    <button
      type="button"
      aria-expanded={!isCollapsed}
      aria-label={isCollapsed ? t('Perbesar navbar') : t('Minimalkan navbar')}
      title={isCollapsed ? t('Perbesar navbar') : t('Minimalkan navbar')}
      onClick={() => setIsCollapsed((current) => !current)}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500 ${
        isCollapsed ? 'my-3 self-center' : 'absolute right-4 top-7'
      }`}
    >
      {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
    </button>
  );
};

export default DesktopSidebarToggle;
