import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

type MonthlyLimitAlertProps = {
  amount: number;
  limit: number;
  language: 'id' | 'en';
  formatCurrency: (amount: number) => string;
  onClose: (dontShowAgain: boolean) => void;
};

const MonthlyLimitAlert: React.FC<MonthlyLimitAlertProps> = ({ amount, limit, language, formatCurrency, onClose }) => {
  const id = language === 'id';
  const [dontShowAgain, setDontShowAgain] = useState(false);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="monthly-limit-alert-title"
        aria-describedby="monthly-limit-alert-description"
        className="w-full max-w-[390px] rounded-xl bg-white p-5 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-600">
            <AlertTriangle size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 id="monthly-limit-alert-title" className="text-sm font-bold text-[#1d3155]">
              {id ? 'Limit bulanan terlampaui' : 'Monthly limit exceeded'}
            </h2>
            <p id="monthly-limit-alert-description" className="mt-2 text-[11px] leading-relaxed text-slate-600">
              {id
                ? `Pengeluaran bulan ini sebesar ${formatCurrency(amount)} telah melewati limit ${formatCurrency(limit)} sebesar ${formatCurrency(amount - limit)}.`
                : `Spending this month totals ${formatCurrency(amount)}, exceeding your ${formatCurrency(limit)} limit by ${formatCurrency(amount - limit)}.`}
            </p>
          </div>
        </div>
        <label className="mt-4 flex cursor-pointer items-center gap-2 text-[11px] text-slate-600">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(event) => setDontShowAgain(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          {id ? 'Jangan tampilkan lagi' : "Don't show this again"}
        </label>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            className="rounded-md bg-blue-600 px-4 py-2 text-[11px] font-semibold text-white hover:bg-blue-700"
          >
            {id ? 'Tutup' : 'Close'}
          </button>
        </div>
      </section>
    </div>
  );
};

export default MonthlyLimitAlert;
