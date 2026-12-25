import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Clock, Grid2X2, LineChart, SlidersHorizontal, SquareMenu, TrendingUp } from 'lucide-react';
import '@fontsource-variable/inter';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import MobileNavigation, { navigation } from '../components/MobileNavigation';
import NotificationBell from '../components/NotificationBell';
import ProfileDropdown from '../components/ProfileDropdown';
import DesktopSidebarToggle from '../components/DesktopSidebarToggle';
import UnreadNotificationBadge from '../components/UnreadNotificationBadge';
import { PageSkeleton, SkeletonBlock } from '../components/LoadingStates';
import { useProfileUsername } from '../hooks/useProfileUsername';
import { MarketSymbol, useMarketData } from '../hooks/useMarketData';

const periods = { '7D': 7, '30D': 30, '90D': 90, '1Y': 365 };
const button = 'rounded-[7px] h-8 border text-xs font-semibold';
const icons: Record<string, typeof Clock> = {
  '/dashboard': Grid2X2, '/transactions': SquareMenu, '/income': ArrowUpRight,
  '/expenses': ArrowDownRight, '/market': LineChart, '/settings': SlidersHorizontal,
};

export default function MarketPage() {
  const { displayName, fullName, isLoading, preferences, changeLanguage, languageError, localTime } = useProfileUsername();
  const { language } = preferences;
  const [symbol, setSymbol] = useState<MarketSymbol>('IDR/gram');
  const [period, setPeriod] = useState<keyof typeof periods>('30D');
  const { cards, date, history, dateLabel, price, isLoading: loadingMarket, refetch } = useMarketData(language);
  const id = language === 'id';
  const workspace = id ? 'Ruang kerja' : 'Workspace';
  const data = history.slice(-periods[period]);

  if (isLoading) return <PageSkeleton label={id ? 'ikhtisar pasar' : 'market overview'} />;

  return (
    <div className="min-h-screen bg-[#f7f9fc] text-[#172c52]" style={{ fontFamily: '"Inter Variable", sans-serif' }}>
      <aside className="desktop-sidebar fixed inset-y-0 hidden w-64 flex-col border-r border-[#dae2ef] bg-white px-5 py-6 lg:flex">
        <DesktopSidebarToggle />
        <Link to="/dashboard" className="desktop-sidebar-brand flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2861f6] text-white"><TrendingUp size={21} /></span>
          <span className="desktop-sidebar-brand-label text-sm font-bold tracking-wide">Personal Finance<span className="block text-[10px] font-normal leading-tight">&amp; Market Dashboard</span></span>
        </Link>
        <p className="desktop-sidebar-heading mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#516583]">{workspace}</p>
        <nav aria-label={workspace} className="space-y-1">
          {navigation.map(({ to, label, icon }) => {
            const Icon = icons[to] ?? icon;
            return (
            <Link key={to} to={to} aria-current={to === '/market' ? 'page' : undefined}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] text-[#475e82] hover:bg-blue-50 aria-[current=page]:bg-[#ebf1ff] aria-[current=page]:font-semibold aria-[current=page]:text-blue-700">
              <Icon size={17} strokeWidth={1.8} />
              <span className="desktop-sidebar-label flex-1">{label[language]}</span>
              {to === '/notifications' && <UnreadNotificationBadge />}
            </Link>
            );
          })}
        </nav>
        <div className="desktop-sidebar-footer mt-auto rounded-xl bg-slate-50 p-4">
          <p className="text-[11px] font-semibold text-slate-500"><Clock size={13} className="mr-1 inline" />{id ? 'Waktu lokal' : 'Local time'}</p>
          <p className="mt-1 text-sm font-bold text-[#213453]">{localTime.city}, {localTime.zone}</p>
          <p className="mt-1 text-[11px] text-slate-400">{localTime.zone} · UTC+{localTime.offset} / IDR</p>
        </div>
      </aside>

      <div className="desktop-content lg:pl-64">
        <header className="flex min-h-[72px] items-center justify-between border-b border-[#e2e9f4] bg-white px-5 sm:px-8">
          <div className="flex items-center gap-4 sm:gap-6">
            <MobileNavigation language={language} />
            <div className="hidden text-[11px] sm:block"><span className="text-[#516583]">{workspace} &nbsp; / &nbsp; </span><span className="font-semibold">{id ? 'Ikhtisar Pasar' : 'Market Overview'}</span></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-[#53698a]">
              {(['id', 'en'] as const).map(option => (
                <button key={option} aria-pressed={language === option} className="uppercase aria-pressed:text-blue-700 last:before:mr-1.5 last:before:text-slate-400 last:before:content-['/']"
                  onClick={() => changeLanguage(option)}>{option}</button>
              ))}
            </div>
            <NotificationBell />
            <div className="hidden h-8 border-l border-slate-200 sm:block" />
            <ProfileDropdown displayName={fullName || displayName} />
          </div>
        </header>

        <main className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-[1500px] flex-col gap-4 px-4 py-7 sm:px-8 sm:py-9">
          {languageError && <p role="alert" className="text-sm text-red-600">{languageError}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[9px] font-bold tracking-[.16em] text-blue-600">06 &nbsp;/&nbsp; {id ? 'DATA PASAR' : 'MARKET DATA'}</p>
              <h1 className="my-1 text-[28px] font-bold leading-9">{id ? 'Ikhtisar pasar' : 'Market overview'}</h1>
              <p className="text-xs leading-[18px] text-[#53698a]">{id ? 'Pantau emas spot dan kurs dolar dalam satu tampilan.' : 'Track spot gold and the dollar exchange rate in one view.'}</p>
            </div>
            {date && <span className="rounded-lg bg-[#eef3ff] px-2.5 py-1 text-[10px] font-semibold uppercase text-blue-700">
              {date}
            </span>}
          </div>

          {loadingMarket ? <SkeletonBlock className="h-96 rounded-xl" /> : !date ? (
            <div role="alert" className="rounded-xl border bg-white p-5 text-sm">
              {id ? 'Data pasar tidak tersedia.' : 'Market data unavailable.'}
              <button className="ml-3 font-semibold text-blue-700" onClick={() => void refetch()}>{id ? 'Coba lagi' : 'Retry'}</button>
            </div>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                {cards.map(({ key, label, unit, negative, change, value }) => (
                  <section key={key} className="rounded-xl border border-[#e1e8f3] bg-white p-[18px]">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="text-[11px] font-medium text-[#455b7d]">{label} · {key}</h2>
                      <span className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold leading-4 ${negative ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                        {change}
                      </span>
                    </div>
                    <p className="my-1.5 text-[23px] font-bold leading-7">{value}</p>
                    <p className="text-[10px] leading-4 text-[#53698a]">{unit}</p>
                  </section>
                ))}
              </div>
              <section className="flex flex-1 flex-col rounded-xl border border-[#e1e8f3] bg-white p-[18px]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-bold">{id ? 'Riwayat harga' : 'Price history'}</h2>
                    <p className="mt-0.5 text-[10px] text-[#53698a]">{symbol} · {id ? 'referensi harian' : 'daily reference'} · Frankfurter</p>
                  </div>
                  <div className="flex gap-1.5">
                    {(Object.keys(periods) as (keyof typeof periods)[]).map(key => (
                      <button key={key} aria-pressed={period === key} onClick={() => setPeriod(key)}
                        className={`${button} px-3.5 border-[#dae5fb] hover:bg-blue-50 aria-pressed:border-blue-600 aria-pressed:bg-[#2861f6] aria-pressed:text-white`}>{key}</button>
                    ))}
                  </div>
                </div>
                <div className="my-3 flex items-center gap-1.5">
                  {cards.map(({ key }) => (
                    <button key={key} aria-pressed={symbol === key} onClick={() => setSymbol(key)}
                      className={`${button} border-[#dae5fb] px-2 hover:bg-amber-50 aria-pressed:h-6 aria-pressed:border-transparent aria-pressed:bg-[#fff3d9] aria-pressed:text-[10px] aria-pressed:text-[#895606]`}>{key}</button>
                  ))}
                </div>
                <div className="relative min-h-[320px] flex-1 text-[10px]">
                  <ResponsiveContainer className="absolute inset-0">
                    <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d59b1f" stopOpacity={0.24} />
                          <stop offset="100%" stopColor="#d59b1f" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#e2e9f4" />
                      <XAxis dataKey="date" tickFormatter={d => dateLabel(d)} axisLine={false} tickLine={false} tickMargin={11}
                        tick={{ fill: '#435b80' }} interval="preserveStartEnd" minTickGap={26}
                        ticks={data.filter((_, i) => i % Math.ceil((data.length - 1) / 6) === 0 || i === data.length - 1).map(d => d.date)} />
                      <YAxis domain={['auto', 'auto']} width={symbol === 'IDR/gram' ? 80 : 66} tickCount={5} axisLine={false}
                        tickLine={false} tick={{ fill: '#435b80', textAnchor: 'start', dx: symbol === 'IDR/gram' ? -72 : -58 }}
                        tickFormatter={value => price(symbol, value, 0)} />
                      <Tooltip labelFormatter={d => dateLabel(d, true)} formatter={value => price(symbol, Number(value))}
                        contentStyle={{ backgroundColor: 'var(--panel, white)', borderColor: 'var(--divider, #ccc)' }} />
                      <Area dataKey={symbol} type="linear" stroke="#bd810b" strokeWidth={2.3} fill="url(#gold)" isAnimationActive={false}
                        dot={({ cx, cy, index }) => <circle key={index} cx={cx} cy={cy} r={index === data.length - 1 ? 4 : 0} fill="#b5831d" />} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </>
          )}
          <section className="space-y-1.5 rounded-xl bg-[#edf3ff] px-[19px] py-[18px] text-[10px]">
            <h2 className="text-xs font-bold text-blue-700">{id ? 'Sumber & metodologi' : 'Sources & methodology'}</h2>
            <p>{id ? 'Sumber' : 'Source'}: <a href="https://frankfurter.dev/" className="hover:underline">Frankfurter</a> · {id ? 'Harga referensi emas dan kurs USD/IDR harian. Perubahan dihitung dari data hari sebelumnya.' : 'Daily gold and USD/IDR reference rates. Changes compare the two latest available dates.'}</p>
            <p className="font-semibold">{id ? 'Estimasi IDR/gram = XAU/USD × USD/IDR ÷ 31,1034768. Ini estimasi harga spot, bukan harga ritel atau buyback Antam.' : 'Estimated IDR/gram = XAU/USD × USD/IDR ÷ 31.1034768. Retail and Antam buyback prices may differ.'}</p>
          </section>
        </main>
      </div>
    </div>
  );
}
