import React, { lazy, Suspense } from 'react';
import { Menu } from 'lucide-react';
import type { AppLanguage } from '../services/appLanguage';

type LazyMobileNavigationProps = {
  language?: AppLanguage;
};

const MobileNavigation = lazy(() => import('./MobileNavigation'));

const LazyMobileNavigation: React.FC<LazyMobileNavigationProps> = ({ language = 'id' }) => (
  <Suspense
    fallback={
      <button
        type="button"
        disabled
        aria-label={language === 'id' ? 'Memuat menu navigasi' : 'Loading navigation menu'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden"
      >
        <Menu size={18} aria-hidden="true" />
      </button>
    }
  >
    <MobileNavigation language={language} />
  </Suspense>
);

export default LazyMobileNavigation;
