import { QueryClient, useQuery } from '@tanstack/react-query';
import { AppLanguage } from '../services/appLanguage';
import { loadMarketHistory } from '../services/market';

const marketClient = new QueryClient();
export type MarketSymbol = 'IDR/gram' | 'USD/IDR';

export function useMarketData(language: AppLanguage) {
  const { data: history = [], isLoading, refetch } = useQuery({
    queryKey: ['market-history'],
    queryFn: ({ signal }) => loadMarketHistory(AbortSignal.any([signal, AbortSignal.timeout(15000)])),
    staleTime: 5 * 60 * 1000,
    retry: false,
  }, marketClient);

  const id = language === 'id';
  const locale = id ? 'id-ID' : 'en-US';
  const latest = history[history.length - 1];
  const previous = history[history.length - 2];
  const dateLabel = (date: string, year = false) => new Date(date).toLocaleDateString(locale, {
    day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC',
  });
  const price = (key: MarketSymbol, value: number, digits = key === 'IDR/gram' ? 0 : 2) =>
    'Rp' + value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const cards = !latest ? [] : ([
    { key: 'IDR/gram', label: id ? 'Estimasi emas' : 'Gold estimate', unit: id ? 'Harga spot estimasi' : 'Estimated spot price' },
    { key: 'USD/IDR', label: id ? 'Kurs' : 'Exchange rate', unit: id ? 'Rupiah per dolar AS' : 'Rupiah per US dollar' },
  ] as const).map(card => {
    const change = latest[card.key] / previous[card.key] - 1;
    return {
      ...card,
      value: price(card.key, latest[card.key]),
      negative: change < 0,
      change: change.toLocaleString(locale, { style: 'percent', signDisplay: 'exceptZero', minimumFractionDigits: 2 }),
    };
  });

  const date = latest && `${id ? 'Data harian' : 'Daily data'} · ${dateLabel(latest.date, true)}`;
  return { cards, date, history, dateLabel, price, isLoading, refetch };
}
