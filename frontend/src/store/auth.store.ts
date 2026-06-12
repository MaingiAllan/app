import { create } from 'zustand';
import { MMKV } from 'react-native-mmkv';

const storage = new MMKV({ id: 'auth-store' });

interface User {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;

  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,

  setAuth: (user, accessToken, refreshToken) => {
    storage.set('user', JSON.stringify(user));
    storage.set('accessToken', accessToken);
    storage.set('refreshToken', refreshToken);
    set({ user, accessToken, refreshToken, isAuthenticated: true });
  },

  setTokens: (accessToken, refreshToken) => {
    storage.set('accessToken', accessToken);
    storage.set('refreshToken', refreshToken);
    set({ accessToken, refreshToken });
  },

  updateUser: (updates) => {
    set(state => {
      if (!state.user) return state;
      const updated = { ...state.user, ...updates };
      storage.set('user', JSON.stringify(updated));
      return { user: updated };
    });
  },

  logout: () => {
    storage.delete('user');
    storage.delete('accessToken');
    storage.delete('refreshToken');
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
  },

  hydrate: () => {
    try {
      const userStr     = storage.getString('user');
      const accessToken = storage.getString('accessToken');
      const refreshToken = storage.getString('refreshToken');

      if (userStr && accessToken && refreshToken) {
        set({
          user: JSON.parse(userStr),
          accessToken,
          refreshToken,
          isAuthenticated: true,
        });
      }
    } catch {
      // Corrupted storage — start fresh
    }
  },
}));
