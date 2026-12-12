import React, { lazy, Suspense } from 'react';

const UnreadNotificationBadgeContent = lazy(() => import('./UnreadNotificationBadgeContent'));

const UnreadNotificationBadge: React.FC = () => (
  <Suspense fallback={null}>
    <UnreadNotificationBadgeContent />
  </Suspense>
);

export default UnreadNotificationBadge;
