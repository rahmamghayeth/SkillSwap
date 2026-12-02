import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AuthContext from "./AuthContext";
import { getMe, login as loginRequest, logout as logoutRequest, register as registerRequest } from "../services/auth.service";
import { setUnauthorizedHandler } from "../services/api";

const anonymousState = {
  user: null,
  status: "anonymous",
  suspended: false
};

export default function AuthProvider({ children }) {
  const [auth, setAuth] = useState({
    user: null,
    status: "loading",
    suspended: false
  });
  const restoreRequestRef = useRef(0);

  const clearAuthentication = useCallback(() => {
    setAuth(anonymousState);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearAuthentication);
    return () => setUnauthorizedHandler(null);
  }, [clearAuthentication]);

  useEffect(() => {
    const controller = new AbortController();
    const requestId = restoreRequestRef.current + 1;
    restoreRequestRef.current = requestId;

    async function restoreSession() {
      try {
        const result = await getMe({ signal: controller.signal });
        if (!controller.signal.aborted && restoreRequestRef.current === requestId) {
          setAuth({ user: result.user, status: "authenticated", suspended: false });
        }
      } catch (error) {
        if (controller.signal.aborted || restoreRequestRef.current !== requestId) return;

        if (error.status === 403 && error.code === "ACCOUNT_SUSPENDED") {
          setAuth({ user: null, status: "anonymous", suspended: true });
          return;
        }

        setAuth(anonymousState);
      }
    }

    restoreSession();
    return () => controller.abort();
  }, []);

  const login = useCallback(async (data) => {
    const result = await loginRequest(data);
    setAuth({ user: result.user, status: "authenticated", suspended: false });
    return result;
  }, []);

  const register = useCallback(async (data) => {
    const result = await registerRequest(data);
    setAuth({ user: result.user, status: "authenticated", suspended: false });
    return result;
  }, []);

  const updateUser = useCallback((user) => {
    setAuth((current) => current.status === "authenticated" ? { ...current, user } : current);
  }, []);

  const markSuspended = useCallback(() => {
    setAuth({ user: null, status: "anonymous", suspended: true });
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      clearAuthentication();
    }
  }, [clearAuthentication]);

  const value = useMemo(() => ({
    ...auth,
    login,
    register,
    updateUser,
    markSuspended,
    logout
  }), [auth, login, register, updateUser, markSuspended, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
