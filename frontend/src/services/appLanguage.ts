export type AppLanguage = 'id' | 'en';

const LANGUAGE_KEY = 'finance-report-language';

export function getAppLanguage(): AppLanguage {
  return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'id';
}

export function setAppLanguage(language: AppLanguage): void {
  localStorage.setItem(LANGUAGE_KEY, language);
}
