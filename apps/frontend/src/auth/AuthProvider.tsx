import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { currentUser, login, logout, type User } from "../services/api";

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
    enabled: Boolean(localStorage.getItem("smart_logistics_access_token")),
    retry: false,
  });
  const value = useMemo<AuthContextValue>(
    () => ({
      user: query.data ?? null,
      isLoading: query.isLoading || signingIn,
      signIn: async (email, password) => {
        setSigningIn(true);
        try {
          const response = await login(email, password);
          localStorage.setItem(
            "smart_logistics_access_token",
            response.accessToken,
          );
          localStorage.setItem(
            "smart_logistics_refresh_token",
            response.refreshToken,
          );
          await client.invalidateQueries({ queryKey: ["current-user"] });
        } finally {
          setSigningIn(false);
        }
      },
      signOut: async () => {
        await logout().catch(() => undefined);
        localStorage.removeItem("smart_logistics_access_token");
        localStorage.removeItem("smart_logistics_refresh_token");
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
