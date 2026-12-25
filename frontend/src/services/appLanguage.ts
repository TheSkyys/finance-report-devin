export type AppLanguage = 'id' | 'en';

export const timeZones = {
  'Asia/Jakarta': { city: 'Jakarta', zone: 'WIB', offset: 7 },
  'Asia/Makassar': { city: 'Makassar', zone: 'WITA', offset: 8 },
  'Asia/Jayapura': { city: 'Jayapura', zone: 'WIT', offset: 9 },
};

export type Preferences = {
  language: AppLanguage;
  currency: 'IDR' | 'USD';
  timezone: keyof typeof timeZones;
  theme: 'light' | 'dark';
};

export function getPreferences(saved?: Partial<Preferences>): Preferences {
  const timezone = saved?.timezone;
  return {
    language: saved?.language === 'en' ? 'en' : 'id',
    currency: saved?.currency === 'USD' ? 'USD' : 'IDR',
    timezone: timezone === 'Asia/Makassar' || timezone === 'Asia/Jayapura' ? timezone : 'Asia/Jakarta',
    theme: saved?.theme === 'dark' ? 'dark' : 'light',
  };
}
