import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import * as P from "./pages.jsx";

const NAV = {
  EMPLOYEE: [["/", "Dashboard"], ["/requests", "My Requests"], ["/requests/new", "New Request"], ["/notifications", "Notifications"]],
  HR: [["/", "Dashboard"], ["/requests", "Manage Requests"], ["/notifications", "Notifications"]],
  ADMIN: [["/", "Dashboard"], ["/requests", "All Requests"], ["/employees", "Employees"], ["/audit-logs", "Audit Logs"], ["/notifications", "Notifications"]],
};

function Protected({ roles }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <P.Denied />;
  return (
    <div className="shell">
      <nav className="side" aria-label="Main"><h2>Service Portal</h2>
        {NAV[user.role].map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}</nav>
      <div className="main"><Topbar /><main><Outlet /></main></div>
    </div>
  );
}
function Topbar() {
  const { user, logout } = useAuth();
  return <header className="top"><span>{user.name} · {user.role}</span><button onClick={logout}>Sign out</button></header>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<P.Login />} />
      <Route element={<Protected />}>
        <Route path="/" element={<P.Dashboard />} />
        <Route path="/requests" element={<P.Requests />} />
        <Route path="/requests/new" element={<P.NewRequest />} />
        <Route path="/requests/:id" element={<P.RequestDetail />} />
        <Route path="/notifications" element={<P.Notifications />} />
      </Route>
      <Route element={<Protected roles={["ADMIN"]} />}>
        <Route path="/employees" element={<P.Employees />} />
        <Route path="/audit-logs" element={<P.AuditLogs />} />
      </Route>
      <Route path="*" element={<P.NotFound />} />
    </Routes>
  );
}
