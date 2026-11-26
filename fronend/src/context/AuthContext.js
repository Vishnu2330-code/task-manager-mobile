import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { authApi, apiRequest } from "../services/api";
import {
  saveRefreshToken,
  getRefreshToken,
  removeRefreshToken,
} from "../services/tokenStorage";

const AuthContext = createContext(null);
const ROLES = ["admin", "manager", "member"];

function validateSession(data, expectedRole) {
  if (
    !data?.user ||
    !ROLES.includes(data.user.role) ||
    !data.accessToken ||
    !data.refreshToken
  ) {
    throw new Error("Invalid authentication response");
  }

  if (expectedRole && data.user.role !== expectedRole) {
    throw new Error(`This account is not a ${expectedRole} account`);
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessToken, setAccessToken] = useState(null);

  const accessTokenRef = useRef(null);
  const refreshPromiseRef = useRef(null);
  const sessionVersion = useRef(0);

  const setCurrentAccessToken = useCallback((token) => {
    accessTokenRef.current = token;
    setAccessToken(token);
  }, []);

  const clearLocalSession = useCallback(async () => {
    sessionVersion.current += 1;
    setUser(null);
    setCurrentAccessToken(null);
    await removeRefreshToken();
  }, [setCurrentAccessToken]);

  const installSession = useCallback(
    async (data, expectedRole) => {
      validateSession(data, expectedRole);
      await saveRefreshToken(data.refreshToken);
      setCurrentAccessToken(data.accessToken);
      setUser(data.user);
    },
    [setCurrentAccessToken]
  );

  const refreshSession = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const version = sessionVersion.current;

    const promise = (async () => {
      const oldToken = await getRefreshToken();

      if (!oldToken) {
        throw new Error("No saved session");
      }

      const result = await authApi.refresh(oldToken);

      if (!result.accessToken || !result.refreshToken) {
        throw new Error("Invalid refresh response");
      }

      if (sessionVersion.current !== version) {
        throw new Error("Session changed");
      }

      await saveRefreshToken(result.refreshToken);

      if (sessionVersion.current !== version) {
        throw new Error("Session changed");
      }

      setCurrentAccessToken(result.accessToken);
      return result.accessToken;
    })();

    refreshPromiseRef.current = promise;

    try {
      return await promise;
    } finally {
      if (refreshPromiseRef.current === promise) {
        refreshPromiseRef.current = null;
      }
    }
  }, [setCurrentAccessToken]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = await refreshSession();
        const profile = await authApi.me(token);

        if (active) {
          if (!ROLES.includes(profile.user?.role)) {
            throw new Error("Invalid user role");
          }
          setUser(profile.user);
        }
      } catch {
        if (active) {
          await clearLocalSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, [refreshSession, clearLocalSession]);

  const login = useCallback(
    async (email, password, selectedRole) => {
      const data = await authApi.login(email, password);
      await installSession(data, selectedRole);
    },
    [installSession]
  );

  const signup = useCallback(
    async (formData, selectedRole) => {
      const data = await authApi.signup(formData);
      await installSession(data, selectedRole);
    },
    [installSession]
  );

  const logout = useCallback(async () => {
    const refreshToken = await getRefreshToken();
    await clearLocalSession();

    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // Local logout already completed
      }
    }
  }, [clearLocalSession]);

  // Stable reference prevents infinite re-fetch loops in dependent contexts/screens
  const authenticatedRequest = useCallback(
    async (path, options = {}) => {
      let token = accessTokenRef.current;

      if (!token) {
        throw new Error("Please log in");
      }

      try {
        return await apiRequest(path, {
          ...options,
          token,
        });
      } catch (error) {
        if (error.status !== 401) throw error;

        try {
          token = await refreshSession();

          return await apiRequest(path, {
            ...options,
            token,
          });
        } catch (refreshError) {
          await clearLocalSession();
          throw refreshError;
        }
      }
    },
    [refreshSession, clearLocalSession]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      accessToken,
      login,
      signup,
      logout,
      authenticatedRequest,
    }),
    [user, loading, accessToken, login, signup, logout, authenticatedRequest]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be inside AuthProvider");
  }

  return context;
}
