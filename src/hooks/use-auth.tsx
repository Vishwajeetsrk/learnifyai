/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "super_admin" | "admin" | "creator" | "student" | "issuer" | "coach";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  loading: boolean;
  isAuthenticated: boolean;
  hasRole: (role: AppRole) => boolean;
  isAdmin: boolean;
  isCreator: boolean;
  isCoach: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [rolesLoading, setRolesLoading] = useState(true);
  const loadedRolesUserIdRef = useRef<string | null>(null);
  const currentUserIdRef = useRef<string | null>(null);

  const fetchRoles = async (userId: string, silent = false) => {
    if (!silent && loadedRolesUserIdRef.current !== userId) {
      setRolesLoading(true);
    }
    try {
      const rolesPromise = supabase.from("user_roles").select("role").eq("user_id", userId);
      const timeoutPromise = new Promise<{ data: null }>((resolve) =>
        setTimeout(() => resolve({ data: null }), 3000),
      );
      const res = (await Promise.race([rolesPromise, timeoutPromise])) as {
        data: { role: string }[] | null;
      };
      setRoles((res?.data ?? []).map((r) => r.role) as AppRole[]);
      loadedRolesUserIdRef.current = userId;
    } catch (error) {
      console.error("Failed to load user roles", error);
      if (loadedRolesUserIdRef.current !== userId) setRoles([]);
    } finally {
      setRolesLoading(false);
    }
  };

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setSessionLoading(false);
      setRolesLoading(false);
    }, 5000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (newSession?.access_token) {
        document.cookie = `sb-access-token=${newSession.access_token}; path=/; max-age=31536000; SameSite=Lax`;
      } else {
        document.cookie = "sb-access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      }

      if (event === "SIGNED_OUT" && !newSession) {
        sessionStorage.setItem("auth_session_expired", "true");
        currentUserIdRef.current = null;
        loadedRolesUserIdRef.current = null;
        setSession(null);
        setRoles([]);
        setRolesLoading(false);
        return;
      }

      const nextUserId = newSession?.user?.id ?? null;
      const isSameUser = nextUserId !== null && nextUserId === currentUserIdRef.current;

      // Preserve existing session reference on TOKEN_REFRESHED / tab refocus for same user
      // so child routes & form state do not remount or reset unsaved work.
      if (event === "TOKEN_REFRESHED" && isSameUser) {
        return;
      }

      currentUserIdRef.current = nextUserId;
      setSession((prev) => {
        if (prev?.user?.id === nextUserId && prev?.access_token === newSession?.access_token) {
          return prev;
        }
        return newSession;
      });

      if (nextUserId) {
        fetchRoles(nextUserId, isSameUser);
      } else {
        loadedRolesUserIdRef.current = null;
        setRoles([]);
        setRolesLoading(false);
      }
    });

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        clearTimeout(safetyTimer);
        currentUserIdRef.current = data.session?.user?.id ?? null;
        setSession(data.session);
        if (data.session?.access_token) {
          document.cookie = `sb-access-token=${data.session.access_token}; path=/; max-age=31536000; SameSite=Lax`;
        }
        if (data.session?.user) {
          await fetchRoles(data.session.user.id, false);
        } else {
          setRoles([]);
          setRolesLoading(false);
        }
      })
      .catch((error) => {
        console.error("Failed to restore Supabase session", error);
        sessionStorage.setItem("auth_session_expired", "true");
      })
      .finally(() => {
        clearTimeout(safetyTimer);
        setSessionLoading(false);
      });

    return () => {
      subscription.unsubscribe();
      clearTimeout(safetyTimer);
    };
  }, []);

  const loading = sessionLoading || rolesLoading;

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      roles,
      loading,
      isAuthenticated: !!session,
      hasRole: (role) => roles.includes(role),
      isAdmin: roles.includes("super_admin") || roles.includes("admin"),
      isCreator:
        roles.includes("super_admin") || roles.includes("admin") || roles.includes("creator"),
      isCoach:
        roles.includes("super_admin") || roles.includes("admin") || roles.includes("coach"),
      signOut: async () => {
        currentUserIdRef.current = null;
        loadedRolesUserIdRef.current = null;
        await supabase.auth.signOut();
      },
    }),
    [session, roles, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const emptyAuthContext: AuthContextValue = {
  user: null,
  session: null,
  roles: [],
  loading: false,
  isAuthenticated: false,
  hasRole: () => false,
  isAdmin: false,
  isCreator: false,
  isCoach: false,
  signOut: async () => {},
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  return ctx ?? emptyAuthContext;
}
