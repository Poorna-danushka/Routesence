import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ACCESS_TOKEN_KEY,
  AUTH_EXPIRED_EVENT,
  currentUser,
  login,
  logout,
  REFRESH_TOKEN_KEY,
  type User,
} from "../services/api";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [signingIn, setSigningIn] = useState(false);
  const query = useQuery({
    queryKey: ["current-user"],
    queryFn: currentUser,
    enabled: Boolean(localStorage.getItem(ACCESS_TOKEN_KEY)),
    retry: false,
  });
  useEffect(() => {
    const handleAuthExpired = () => {
      client.setQueryData(["current-user"], null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () =>
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, [client]);
  const value = useMemo<AuthContextValue>(
    () => ({
      user: query.data ?? null,
      isLoading: query.isLoading || signingIn,
      signIn: async (email, password) => {
        setSigningIn(true);
        try {
          const response = await login(email, password);
          localStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken);
          localStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
          client.setQueryData(["current-user"], response.user);
        } finally {
          setSigningIn(false);
        }
      },
      signOut: async () => {
        try {
          await logout();
        } finally {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
        }
        client.setQueryData(["current-user"], null);
      },
    }),
    [client, query.data, query.isLoading, signingIn],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
// The hook intentionally shares the provider context for the auth boundary.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
