import { StateCreator } from "zustand";

export interface User {
  id: string;
  username: string;
  email: string;
  avatarurl?: string;
  status: string;
  lastSeen?: string | null;
  createdAt: string;
}

export interface UserSlice {
  user: User | null;
  setUser: (user: User | null) => void;
}

export const createUserSlice: StateCreator<UserSlice, [], [], UserSlice> = (
  set,
  get
) => ({
  user: null,
  setUser: (user) => {
    set({ user });

    // Reset join flag if present
    if ((get() as any).hasJoined) set({ ...(get() as any), hasJoined: false });

    // Load remote theme when user is set
    if (user?.id && (get() as any).loadRemoteTheme) {
      // Delay to ensure auth token is set in Axios first
      setTimeout(() => {
        try {
          (get() as any).loadRemoteTheme(parseInt(user.id));
        } catch (e) {
          // Silent fail
        }
      }, 200); // Increased delay to ensure token is set
    }

    // Defer ensureJoined until next tick (ensure slice composed)
    setTimeout(() => {
      try {
        (get() as any).ensureJoined?.();
      } catch (e) {
        // Silent fail
      }
    }, 0);
  },
});
