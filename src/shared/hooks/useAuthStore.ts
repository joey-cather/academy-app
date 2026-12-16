import { create } from 'zustand';

const ACCESS_TOKEN_KEY = 'academy-access-token';

interface AuthState {
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  setAccessToken: (token) => {
    if (typeof window !== 'undefined') {
      if (token) sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
      else sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    }
    set({ accessToken: token });
  },
}));

export function restoreAuthSession() {
  if (typeof window === 'undefined') return;
  useAuthStore.setState({
    accessToken: sessionStorage.getItem(ACCESS_TOKEN_KEY),
  });
}
