import { useTranslation } from 'react-i18next';
import React from 'react';
import { Check } from 'lucide-react';

const ToastNotification: React.FC<{ message: string }> = ({ message }) => {
  const { t } = useTranslation();
  return (
  <div
    role="status"
    aria-live="polite"
    className="fixed right-4 top-4 z-[70] flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-xs font-semibold text-white shadow-lg"
  >
    <Check size={16} aria-hidden="true" />
    {t(message)}
  </div>
  );
};

export default ToastNotification;
