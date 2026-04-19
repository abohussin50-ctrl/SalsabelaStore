import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const STORAGE_KEY = "salsabela_admin_token";

type AdminAuthValue = {
  token: string | null;
  isAuthenticated: boolean;
  login: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
};

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

function getApiBase(): string {
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  return `${base}/api`;
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEY);
  });

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch(`${getApiBase()}/admin/verify`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (cancelled) return;
        if (!r.ok) {
          localStorage.removeItem(STORAGE_KEY);
          setToken(null);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (password: string) => {
    try {
      const res = await fetch(`${getApiBase()}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        return { ok: false, error: res.status === 401 ? "invalid" : "server" };
      }
      const data = await res.json();
      const t = String(data.token || "");
      if (!t) return { ok: false, error: "server" };
      localStorage.setItem(STORAGE_KEY, t);
      setToken(t);
      return { ok: true };
    } catch {
      return { ok: false, error: "network" };
    }
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
  };

  return (
    <AdminAuthContext.Provider value={{ token, isAuthenticated: !!token, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  return ctx;
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEY);
}
