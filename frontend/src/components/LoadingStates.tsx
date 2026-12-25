import { useTranslation } from 'react-i18next';
import React, { useEffect, useRef, useState } from 'react';

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse motion-reduce:animate-none rounded bg-slate-200 ${className}`}
  />
);

export const DeferredSection: React.FC<{
  className?: string;
  fallback: React.ReactNode;
  children: React.ReactNode;
}> = ({ className = '', fallback, children }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isVisible || !sectionRef.current) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '250px 0px' });

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <div ref={sectionRef} className={className} aria-busy={!isVisible}>
      {isVisible ? children : fallback}
    </div>
  );
};

export const PageSkeleton: React.FC<{ label: string }> = ({ label }) => {
  const { t } = useTranslation();
  return (
  <div aria-label={`${t('Memuat')} ${t(label)}`} aria-busy="true" className="min-h-screen bg-[#f6f8fc]">
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-5 border-r border-slate-100 bg-white px-6 py-7 lg:flex">
      <SkeletonBlock className="h-10 w-40" />
      <div className="mt-8 space-y-4">
        {Array.from({ length: 5 }, (_, index) => <SkeletonBlock key={index} className="h-9 w-full" />)}
      </div>
    </aside>
    <div className="lg:pl-64">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-100 bg-white px-5 sm:px-8">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-9 w-36 rounded-full" />
      </header>
      <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <SkeletonBlock className="h-7 w-40" />
            <SkeletonBlock className="mt-2 h-3 w-56" />
          </div>
          <SkeletonBlock className="h-10 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="min-h-[140px] rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="mt-5 h-7 w-36 max-w-full" />
              <SkeletonBlock className="mt-3 h-3 w-28" />
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,1fr)]">
          {Array.from({ length: 2 }, (_, index) => (
            <div key={index} className="min-h-[280px] rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="mt-2 h-3 w-48 max-w-full" />
              <SkeletonBlock className="mt-7 h-36 w-full" />
            </div>
          ))}
        </div>
      </main>
    </div>
  </div>
  );
};
