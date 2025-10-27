import { useState, useEffect } from 'react';
import { PongTheme, getThemeById } from '@/lib/themes';
import { useAuth } from './useAuth';
import api from '@/utils/Axios';

const DEFAULT_THEME_ID = 'pacman';

/**
 * Hook to get the user's saved remote game theme
 * Fetches from backend, defaults to Pacman theme
 */
export const useRemoteTheme = () => {
  const { state } = useAuth();
  const userId = state?.user?.user?.id;
  const [theme, setTheme] = useState<PongTheme>(getThemeById(DEFAULT_THEME_ID));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTheme = async () => {
      if (!userId) {
        setIsLoading(false);
        return;
      }

      try {
        const { data } = await api.get(`/users/user/settings/${userId}`);
        if (data?.theme) {
          setTheme(getThemeById(data.theme));
        } else {
          // Use default pacman theme
          setTheme(getThemeById(DEFAULT_THEME_ID));
        }
      } catch (err) {
        console.error('Failed to load remote theme:', err);
        // Use default pacman theme on error
        setTheme(getThemeById(DEFAULT_THEME_ID));
      } finally {
        setIsLoading(false);
      }
    };

    loadTheme();
  }, [userId]);

  return { theme, isLoading };
};
