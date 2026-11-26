import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!sessionStorage.getItem("token")) return setReady(true);
    api.get("/auth/me").then((r) => setUser(r.data)).catch(() => sessionStorage.removeItem("token")).finally(() => setReady(true));
  }, []);
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    sessionStorage.setItem("token", data.access_token); setUser(data.user);
  };
  const logout = () => { sessionStorage.removeItem("token"); setUser(null); };
  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}
