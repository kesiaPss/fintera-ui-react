import { createContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { jwtDecode } from "jwt-decode";
import { authApi } from "../features/auth/api";
import { setAuthToken } from "../lib/apiClient";
import { purgeApiCache } from "../lib/apiCache";
import { clearQueryCache } from "../shared/api/queryCache";

// Stashed admin session while impersonating. sessionStorage (not localStorage)
// so closing the tab discards it: the impersonated login must not resurrect an
// admin session in a later browser run.
export const IMPERSONATION_STORAGE_KEY = "impersonator_session";

// Shape of context data
const AuthContext = createContext({
  user: null,
  token: null,
  loading: true,
  error: null,
  impersonating: false,
  login: () => { },
  logout: () => { },
  refresh: () => { },
  setUser: () => { },
  impersonate: async () => ({ success: false }),
  stopImpersonating: async () => ({ success: false })
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  // Hydrate from the stash so a reload mid-impersonation keeps the banner.
  const [impersonating, setImpersonating] = useState(() => {
    try {
      return Boolean(window.sessionStorage.getItem(IMPERSONATION_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  // Guards the 401-restore path against re-entrancy (a burst of parallel 401s
  // must restore once) and against restoring again after it already failed.
  const impersonationRestoredRef = useRef(false);
  // The 401 effect is registered before stopImpersonating exists; this ref
  // keeps its handler current without re-subscribing on every identity change.
  const stopImpersonatingRef = useRef(null);

  const isTokenExpired = useCallback((accessToken) => {
    try {
      const { exp } = jwtDecode(accessToken);
      // Add 30 second buffer before actual expiration
      return Date.now() >= (exp * 1000) - 30000;
    } catch (error) {
      console.error('Token decode error:', error);
      return true;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('refresh_token');
    // Signing out while impersonating ends both sessions.
    window.sessionStorage.removeItem(IMPERSONATION_STORAGE_KEY);
    setImpersonating(false);
    impersonationRestoredRef.current = false;
    setAuthToken(null);
    setUser(null);
    setToken(null);
    setRefreshToken(null);
    setError(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      if (impersonating) {
        if (impersonationRestoredRef.current) return;
        impersonationRestoredRef.current = true;
        window.dispatchEvent(new CustomEvent('impersonation:auto-restored'));
        stopImpersonatingRef.current?.();
        return;
      }
      logout();
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [impersonating, logout]);

  const refresh = useCallback(async (storedRefreshToken) => {
    if (!storedRefreshToken) {
      console.warn('No refresh token available');
      logout();
      return false;
    }

    try {
      const data = await authApi.refresh(storedRefreshToken);

      if (data.token) {
        // Update tokens and user info
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        if (data.refresh_token) {
          localStorage.setItem('refresh_token', data.refresh_token);
          setRefreshToken(data.refresh_token);
        }

        setAuthToken(data.token);
        setToken(data.token);
        setUser(data.user);
        setError(null);
        return true;
      } else {
        console.error('Token refresh failed: No token returned');
        setError('Token refresh failed');
        logout();
        return false;
      }
    } catch (err) {
      console.error('Failed to refresh token:', err);
      setError(err.message || 'Failed to refresh token');
      logout();
      return false;
    }
  }, [logout]);

  // Load tokens and user from localStorage on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      const storedRefresh = localStorage.getItem('refresh_token');

      if (storedToken && storedUser && storedRefresh) {
        try {
          const parsedUser = JSON.parse(storedUser);

          // Check if token is expired
          if (isTokenExpired(storedToken)) {
            console.log('Token expired, refreshing...');
            const refreshed = await refresh(storedRefresh);

            if (!refreshed) {
              // Refresh failed, clear state
              setLoading(false);
              return;
            }
          } else {
            // Token is still valid
            setAuthToken(storedToken);
            setToken(storedToken);
            setUser(parsedUser);
            setRefreshToken(storedRefresh);
            setError(null);
          }
        } catch (err) {
          console.error('Error initializing auth:', err);
          logout();
        }
      }

      setLoading(false);
    };

    initAuth();
  }, [isTokenExpired, refresh, logout]);

  // Set up automatic token refresh before expiration
  useEffect(() => {
    if (!token || !refreshToken) return;

    const checkAndRefresh = async () => {
      if (isTokenExpired(token)) {
        console.log('Token expired, auto-refreshing...');
        await refresh(refreshToken);
      }
    };

    // Check every 5 minutes
    const interval = setInterval(checkAndRefresh, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [token, refreshToken, isTokenExpired, refresh]);

  // Sync token with apiClient memory cache
  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);

    try {
      const data = await authApi.login({ email, password });

      if (data.token && data.user) {
        // Store tokens and user
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));

        if (data.refresh_token) {
          localStorage.setItem('refresh_token', data.refresh_token);
          setRefreshToken(data.refresh_token);
        }

        setAuthToken(data.token);
        setToken(data.token);
        setUser(data.user);
        setError(null);

        return { success: true, user: data.user };
      } else {
        const errorKey = 'auth.loginFailed';
        setError(errorKey);
        return { success: false, error: errorKey };
      }
    } catch (err) {
      console.error('Login error:', err);
      let errorKey = 'auth.networkError';
      const status = err?.status;
      if (status === 401) {
        errorKey = 'auth.invalidCredentials';
      } else if (status === 403) {
        errorKey = 'auth.accountDisabled';
      } else if (status === 429) {
        errorKey = 'auth.tooManyAttempts';
      } else if (status >= 500) {
        errorKey = 'auth.serverError';
      }
      setError(errorKey);
      return { success: false, error: errorKey };
    } finally {
      setLoading(false);
    }
  }, []);

  const publishSession = useCallback(({ token: nextToken, user: nextUser, refreshToken: nextRefresh }) => {
    localStorage.setItem('token', nextToken);
    localStorage.setItem('user', JSON.stringify(nextUser));
    if (nextRefresh) {
      localStorage.setItem('refresh_token', nextRefresh);
      setRefreshToken(nextRefresh);
    } else {
      // Never leave a foreign refresh token behind: an expired impersonated
      // access token must not refresh into the admin's session.
      localStorage.removeItem('refresh_token');
      setRefreshToken(null);
    }
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const impersonate = useCallback(async (userId) => {
    if (!userId) return { success: false, error: 'users.impersonationFailed' };
    try {
      const data = await authApi.impersonate(userId);
      if (!data?.token || !data?.user) {
        return { success: false, error: 'users.impersonationFailed' };
      }
      // Stash only after the server approved the swap, so a rejected request
      // leaves no partial state.
      window.sessionStorage.setItem(
        IMPERSONATION_STORAGE_KEY,
        JSON.stringify({
          token: localStorage.getItem('token'),
          refresh_token: localStorage.getItem('refresh_token'),
          user: localStorage.getItem('user'),
        })
      );
      // Every cached read is identity-scoped; drop both cache layers.
      clearQueryCache();
      purgeApiCache();
      publishSession({
        token: data.token,
        user: data.user,
        refreshToken: data.refresh_token,
      });
      setError(null);
      setImpersonating(true);
      impersonationRestoredRef.current = false;
      return { success: true, user: data.user };
    } catch (err) {
      console.error('Impersonation error:', err);
      return {
        success: false,
        error: err?.message || 'users.impersonationFailed',
        status: err?.status ?? null,
      };
    }
  }, [publishSession]);

  const stopImpersonating = useCallback(async () => {
    const raw = window.sessionStorage.getItem(IMPERSONATION_STORAGE_KEY);
    window.sessionStorage.removeItem(IMPERSONATION_STORAGE_KEY);
    clearQueryCache();
    purgeApiCache();
    setImpersonating(false);
    // impersonationRestoredRef is deliberately NOT reset here: this function
    // is the path the guard protects, and a 401 burst during the restore must
    // not re-enter it. It resets on the next impersonate().

    let adminSession = null;
    if (raw) {
      try {
        adminSession = JSON.parse(raw);
      } catch {
        adminSession = null;
      }
    }
    if (!adminSession?.token || !adminSession?.user) {
      logout();
      return { success: false };
    }

    let adminUser;
    try {
      adminUser = JSON.parse(adminSession.user);
    } catch {
      adminUser = null;
    }
    if (!adminUser) {
      logout();
      return { success: false };
    }

    publishSession({
      token: adminSession.token,
      user: adminUser,
      refreshToken: adminSession.refresh_token,
    });

    // The stash may predate the admin token's expiry; refresh before the UI
    // serves requests that would otherwise 401 into a full logout.
    if (isTokenExpired(adminSession.token)) {
      const refreshed = await refresh(adminSession.refresh_token);
      return { success: refreshed };
    }
    return { success: true };
  }, [isTokenExpired, logout, publishSession, refresh]);

  stopImpersonatingRef.current = stopImpersonating;

  const value = useMemo(() => ({
    user,
    token,
    setUser,
    loading,
    error,
    impersonating,
    login,
    logout,
    refresh: () => refresh(refreshToken),
    impersonate,
    stopImpersonating
  }), [user, token, loading, error, impersonating, login, logout, refresh, refreshToken, impersonate, stopImpersonating]);

  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;