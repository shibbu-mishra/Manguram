import { createContext, useContext } from 'react';

export interface AuthContextType {
  token: string | null;
  user: any;
  setAuth: (token: string | null, user: any) => void;
  logout: () => void;
  isLoading: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  token: null,
  user: null,
  setAuth: () => {},
  logout: () => {},
  isLoading: true,
});

export const useAuth = () => useContext(AuthContext);
