import { useEffect, useLayoutEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import i18n from '../services/i18n';
import { supabase } from '../config/supabase';
import { AppLanguage, getPreferences, Preferences, timeZones } from '../services/appLanguage';

export const useProfileUsername = () => {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [preferences, setPreferences] = useState(() => getPreferences());
  const [languageError, setLanguageError] = useState('');

  useLayoutEffect(() => {
    if (isLoading || errorMessage) return;
    void i18n.changeLanguage(preferences.language);
    document.documentElement.lang = preferences.language;
    sessionStorage.setItem('finance-report-language', preferences.language);
    document.documentElement.dataset.theme = preferences.theme;
    sessionStorage.setItem('finance-report-theme', preferences.theme);
  }, [isLoading, errorMessage, preferences.language, preferences.theme]);

  const savePreferences = async (changes: Partial<Preferences>) => {
    if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', userId)
      .select('language, currency, timezone, theme')
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Profil pengguna tidak ditemukan.');
    setPreferences(getPreferences(data));
  };

  const changeLanguage = async (language: AppLanguage) => {
    setLanguageError('');
    if (language === preferences.language) return;
    try {
      await savePreferences({ language });
    } catch {
      setLanguageError(preferences.language === 'id' ? 'Gagal menyimpan bahasa.' : 'Could not save language.');
    }
  };

  useEffect(() => {
    let active = true;

    const loadUsername = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) {
          navigate('/', { replace: true });
          return;
        }
        if (active) {
          setUserId(data.user.id);
          setEmail(data.user.email ?? '');
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('full_name, username, monthly_limit, language, currency, timezone, theme')
          .eq('id', data.user.id)
          .maybeSingle();
        if (profileError) throw profileError;

        if (active) {
          const username = profile?.username?.trim();
          const fullName = profile?.full_name?.trim();
          setPreferences(getPreferences(profile ?? undefined));
          setFullName(fullName || username || '');
          setDisplayName(
            username ? username.charAt(0).toUpperCase() + username.slice(1) : ''
          );
          setMonthlyLimit(profile?.monthly_limit == null ? null : Number(profile.monthly_limit));
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Tidak dapat memuat username pengguna.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadUsername();
    return () => {
      active = false;
    };
  }, [navigate]);

  return {
    displayName: displayName || (preferences.language === 'en' ? 'User' : 'Pengguna'), fullName, email, isLoading, errorMessage, monthlyLimit, userId,
    preferences, savePreferences, localTime: timeZones[preferences.timezone], changeLanguage, languageError,
  };
};
