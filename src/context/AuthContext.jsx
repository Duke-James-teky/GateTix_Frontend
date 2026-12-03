import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AuthContext } from "./AuthContext.js";
import api, {
  clearAccessToken,
  refreshAccessToken,
  setAccessToken,
} from "../services/api";
import { authService } from "../services/gateTix";


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const me = await authService.me();
    setUser(me);
    return me;
  }, []);

  const clearUser = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    let alive = true;

    async function bootstrap() {
      try {
        try {
          // First use an existing access token if it is still valid.
          await loadUser();
        } catch (error) {
          // The response interceptor intentionally does not refresh auth
          // endpoints. If /auth/me returns 401, refresh once and retry.
          if (error.response?.status !== 401) throw error;
          await refreshAccessToken();
          await loadUser();
        }
      } catch {
        if (alive) {
          clearAccessToken();
          setUser(null);
        }
      } finally {
        if (alive) setIsLoading(false);
      }
    }

    bootstrap();

    function onExpired() {
      if (alive) {
        clearAccessToken();
        setUser(null);
      }
    }

    window.addEventListener("gatetix:session-expired", onExpired);
    return () => {
      alive = false;
      window.removeEventListener("gatetix:session-expired", onExpired);
    };
  }, [loadUser]);

  const login = useCallback(
    async ({ email, password, remember_me = false }) => {
      const data = await authService.login({ email, password, remember_me });
      setAccessToken(data.access_token);
      return loadUser();
    },
    [loadUser],
  );

  const register = useCallback(async (payload) => {
    return authService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* the local session is cleared regardless */
    }
    clearAccessToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isOrganiser: user?.role === "organiser",
      isAdmin: user?.role === "admin",
      login,
      register,
      logout,
      clearUser,
      refreshUser: loadUser,
      setUser,
    }),
    [user, isLoading, login, register, logout, clearUser, loadUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
