import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { Avatar, Icon } from "./ui.jsx";
import * as P from "./pages.jsx";

const NAV = {
  EMPLOYEE: [["/", "Dashboard", "dashboard"], ["/requests", "My Requests", "list"], ["/requests/new", "New Request", "plus"], ["/notifications", "Notifications", "bell"]],
  HR: [["/", "Dashboard", "dashboard"], ["/requests", "Manage Requests", "list"], ["/notifications", "Notifications", "bell"]],
  ADMIN: [["/", "Dashboard", "dashboard"], ["/requests", "All Requests", "list"], ["/employees", "Directory", "users"], ["/audit-logs", "Audit Logs", "shield"], ["/notifications", "Notifications", "bell"]],
};

function Protected({ roles }) {
  const { user, ready, logout } = useAuth();
  if (!ready) return <p className="center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <P.Denied />;
  return (
    <div className="shell">
      <aside className="side" aria-label="Main">
        <div className="brand"><div className="logo">SP</div><div><b>Smart Portal</b><span>Employee Service Portal</span></div></div>
        {NAV[user.role].map(([to, label, icon]) => <NavLink key={to} to={to} end><Icon name={icon} />{label}</NavLink>)}
        <div className="me"><Avatar name={user.name} size={38} /><div><b>{user.name}</b><small>{user.role}</small></div>
          <button className="ghost" onClick={logout}>Sign out</button></div>
      </aside>
      <div className="main"><main><Outlet /></main></div>
    </div>
  );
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
