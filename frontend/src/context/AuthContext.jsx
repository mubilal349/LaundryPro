import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "@clerk/react";

import apiClient, { setApiTokenProvider } from "../services/api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Connect Clerk's session token to the centralized API client.
  useEffect(() => {
    setApiTokenProvider(() => getToken());

    return () => {
      setApiTokenProvider(null);
    };
  }, [getToken]);

  // Retrieve the application user from the backend.
  const refreshUser = useCallback(async () => {
    if (!isLoaded) {
      return null;
    }

    if (!isSignedIn) {
      setUser(null);
      setError(null);
      setIsLoading(false);
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiClient.get("/auth/me");
      const authenticatedUser = response?.data?.user;

      if (!authenticatedUser) {
        throw new Error("The server returned an invalid user response.");
      }

      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (requestError) {
      setUser(null);
      setError(requestError.message || "Unable to retrieve your account.");
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isLoaded, isSignedIn]);

  // Synchronize application authentication with Clerk.
  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    refreshUser();
  }, [isLoaded, isSignedIn, refreshUser]);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isLoading: !isLoaded || isLoading,
      isAuthenticated: Boolean(isSignedIn && user),
      error,
      refreshUser,
    }),
    [user, isLoaded, isLoading, isSignedIn, error, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAppAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAppAuth must be used inside an AuthProvider.");
  }

  return context;
}
