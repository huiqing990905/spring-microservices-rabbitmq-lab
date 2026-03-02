"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { authApi, AuthResponse } from "./api";

interface User {
  userId: number;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<string>;
  register: (username: string, password: string, email: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === "undefined") return null;
    const savedUser = localStorage.getItem("user");
    if (!savedUser) return null;
    try {
      return JSON.parse(savedUser) as User;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("token");
  });
  const [isLoading] = useState(false);

  const saveAuth = (data: AuthResponse) => {
    const u = { userId: data.userId, username: data.username, role: data.role };
    setToken(data.token);
    setUser(u);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(u));
  };

  const login = async (username: string, password: string): Promise<string> => {
    const res = await authApi.login(username, password);
    if (!res.data.success) throw new Error(res.data.message);
    saveAuth(res.data.data);
    return res.data.data.role;
  };

  const register = async (username: string, password: string, email: string) => {
    const res = await authApi.register(username, password, email);
    if (!res.data.success) throw new Error(res.data.message);
    saveAuth(res.data.data);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
