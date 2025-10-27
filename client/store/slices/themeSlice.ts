import { StateCreator } from 'zustand';
import { PongTheme, getThemeById } from '@/lib/themes';
import api from '@/utils/Axios';

const DEFAULT_THEME_ID = 'pacman';

export interface ThemeSlice {
  remoteTheme: PongTheme;
  isThemeLoading: boolean;
  themeError: string | null;
  
  // Actions
  loadRemoteTheme: (userId: number) => Promise<void>;
  setRemoteTheme: (theme: PongTheme) => void;
  saveRemoteTheme: (userId: number, themeId: string) => Promise<void>;
}

export const createThemeSlice: StateCreator<ThemeSlice> = (set, get) => ({
  remoteTheme: getThemeById(DEFAULT_THEME_ID),
  isThemeLoading: false,
  themeError: null,

  loadRemoteTheme: async (userId: number) => {
    // Don't reload if already loading
    if (get().isThemeLoading) return;
    
    set({ isThemeLoading: true, themeError: null });
    
    try {
      const { data } = await api.get(`/users/user/settings/${userId}`);
      const themeId = data?.theme || DEFAULT_THEME_ID;
      const theme = getThemeById(themeId);
      set({ remoteTheme: theme, isThemeLoading: false });
    } catch (err: any) {
      console.error('Failed to load remote theme:', err);
      set({ 
        remoteTheme: getThemeById(DEFAULT_THEME_ID), 
        themeError: err.message,
        isThemeLoading: false 
      });
    }
  },

  setRemoteTheme: (theme: PongTheme) => {
    set({ remoteTheme: theme });
  },

  saveRemoteTheme: async (userId: number, themeId: string) => {
    try {
      await api.put(`/users/user/settings/${userId}/theme`, { themeId });
      
      // Update local state
      const theme = getThemeById(themeId);
      set({ remoteTheme: theme });
    } catch (err: any) {
      console.error('[ThemeSlice] Failed to save theme');
      set({ themeError: err.message });
      throw err;
    }
  },
});
