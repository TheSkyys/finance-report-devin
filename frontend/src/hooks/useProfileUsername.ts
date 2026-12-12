import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../config/supabase';

export const useProfileUsername = () => {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('Pengguna');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [monthlyLimit, setMonthlyLimit] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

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
          .select('full_name, username, monthly_limit')
          .eq('id', data.user.id)
          .maybeSingle();
        if (profileError) throw profileError;

        if (active) {
          const username = profile?.username?.trim();
          const fullName = profile?.full_name?.trim();
          setFullName(fullName || username || '');
          setDisplayName(
            username ? username.charAt(0).toUpperCase() + username.slice(1) : 'Pengguna'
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

  return { displayName, fullName, email, isLoading, errorMessage, monthlyLimit, userId };
};
