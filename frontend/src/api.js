import axios from "axios";
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api" });
// Token lives in sessionStorage (cleared when the tab closes). Use HTTPS in production.
api.interceptors.request.use((c) => { const t = sessionStorage.getItem("token"); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !e.config.url.includes("/auth/login")) { sessionStorage.removeItem("token"); window.location = "/login?expired=1"; }
  return Promise.reject(e);
});
export const errMsg = (e) => { const d = e.response?.data?.detail; return typeof d === "string" ? d : Array.isArray(d) ? d.map((x) => x.msg).join("; ") : "Request failed. Please try again."; };
