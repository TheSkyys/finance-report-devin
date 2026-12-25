export type MarketDay = {
  date: string;
  'XAU/USD': number;
  'IDR/gram': number;
  'USD/IDR': number;
};

type Rate = { date: string; quote: 'XAU' | 'IDR'; rate: number };

export async function loadMarketHistory(signal: AbortSignal): Promise<MarketDay[]> {
  const from = new Date(Date.now() - 370 * 86400000).toISOString().slice(0, 10);
  const response = await fetch(
    `https://api.frankfurter.dev/v2/rates?base=USD&quotes=XAU,IDR&from=${from}`,
    { signal }
  );
  if (!response.ok) throw new Error('Market data unavailable');

  const rates: Rate[] = await response.json();
  const days: Record<string, Partial<Record<Rate['quote'], number>>> = {};
  for (const { date, quote, rate } of rates) {
    if (Number.isFinite(rate) && rate > 0) (days[date] ??= {})[quote] = rate;
  }

  // Both quotes use USD as base. Invert XAU to get USD per troy ounce.
  const history: MarketDay[] = [];
  for (const date of Object.keys(days).sort()) {
    const { IDR, XAU } = days[date];
    if (IDR && XAU) {
      history.push({ date, 'XAU/USD': 1 / XAU, 'IDR/gram': IDR / XAU / 31.1034768, 'USD/IDR': IDR });
    }
  }
  if (history.length < 2) throw new Error('Insufficient market history');
  return history;
}
