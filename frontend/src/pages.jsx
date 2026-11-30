import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { api, errMsg } from "./api";
import { useAuth } from "./auth.jsx";
import { Avatar, Icon, hue } from "./ui.jsx";

const CATS = ["Leave/Attendance", "Payroll", "IT Support", "ID Card", "Work From Home", "General HR Enquiry"];
const STATUSES = ["Submitted", "Under Review", "In Progress", "Resolved", "Rejected"];
const NEXT = { Submitted: ["Under Review", "Rejected"], "Under Review": ["In Progress", "Resolved", "Rejected"], "In Progress": ["Resolved", "Rejected"], Resolved: [], Rejected: [] };
const fmt = (d) => new Date(d).toLocaleString();
const Badge = ({ s }) => <span className={"badge " + s.replace(/\s/g, "")}>{s}</span>;

function useFetch(url, params) {
  const [st, setSt] = useState({ loading: true });
  const key = JSON.stringify(params || {});
  const load = useCallback(() => {
    setSt((s) => ({ ...s, loading: true, error: null }));
    api.get(url, { params: JSON.parse(key) }).then((r) => setSt({ data: r.data })).catch((e) => setSt({ error: errMsg(e) }));
  }, [url, key]);
  useEffect(load, [load]);
  return { ...st, reload: load };
}
const Wait = ({ loading, error }) => (error ? <p role="alert" className="err">{error}</p> : loading ? <p>Loading…</p> : null);

export function Login() {
  const { user, login } = useAuth(); const nav = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState(new URLSearchParams(location.search).get("expired") ? "Your session expired. Please sign in again." : "");
  if (user) return <Navigate to="/" replace />;
  const submit = async (e) => { e.preventDefault(); try { await login(f.email, f.password); nav("/"); } catch (x) { setErr(errMsg(x)); } };
  return (
    <main className="login"><form className="card" onSubmit={submit}>
      <h1>Smart Employee Service Portal</h1>
      {err && <p role="alert" className="err">{err}</p>}
      <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      <button>Sign in</button>
    </form></main>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch("/dashboard/" + { EMPLOYEE: "employee", HR: "hr", ADMIN: "admin" }[user.role]);
  if (!data) return <Wait loading={loading} error={error} />;
  return (<><h1>Dashboard</h1><div className="grid">
    {Object.entries(data).map(([k, v]) => Array.isArray(v) ? null : typeof v === "object" ?
      <div className="card" key={k}><h3>{k.replace(/_/g, " ")}</h3>{Object.keys(v).length ? Object.entries(v).map(([a, b]) => <p key={a}>{a}: <b>{b}</b></p>) : <p>No data</p>}</div> :
      <div className="card stat" key={k}><span>{k.replace(/_/g, " ")}</span><b>{v}</b></div>)}
  </div>
    {data.recent && <div className="card"><h3>Recent requests</h3>{data.recent.length ? data.recent.map((r) => <p key={r.id}><Link to={"/requests/" + r.id}>{r.subject}</Link> <Badge s={r.status} /></p>) : <p>No requests yet.</p>}</div>}</>);
}

export function Requests() {
  const { user } = useAuth();
  const [f, setF] = useState({ q: "", status: "", category: "", page: 1 });
  const { data, loading, error } = useFetch("/requests", { ...f, size: 10 });
  const set = (k, v) => setF({ ...f, [k]: v, page: k === "page" ? v : 1 });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  return (<><h1>{user.role === "EMPLOYEE" ? "My Requests" : "Requests"}</h1>
    <div className="filters">
      <input aria-label="Search subject" placeholder="Search subject" value={f.q} onChange={(e) => set("q", e.target.value)} />
      <select aria-label="Status" value={f.status} onChange={(e) => set("status", e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      <select aria-label="Category" value={f.category} onChange={(e) => set("category", e.target.value)}><option value="">All categories</option>{CATS.map((s) => <option key={s}>{s}</option>)}</select>
    </div>
    <Wait loading={loading} error={error} />
    {data && (data.items.length ? <div className="scroll"><table><thead><tr><th>Subject</th><th>Category</th><th>Priority</th><th>Status</th><th>Created</th></tr></thead><tbody>
      {data.items.map((r) => <tr key={r.id}><td><Link to={"/requests/" + r.id}>{r.subject}</Link></td><td>{r.category}</td><td>{r.priority}</td><td><Badge s={r.status} /></td><td>{fmt(r.created_at)}</td></tr>)}
    </tbody></table></div> : <p>No requests found.</p>)}
    <div className="pager"><button disabled={f.page <= 1} onClick={() => set("page", f.page - 1)}>Previous</button> Page {f.page} of {pages} <button disabled={f.page >= pages} onClick={() => set("page", f.page + 1)}>Next</button></div></>);
}

export function NewRequest() {
  const nav = useNavigate(); const [err, setErr] = useState("");
  const [f, setF] = useState({ category: CATS[0], subject: "", description: "", priority: "Medium" });
  const submit = async (e) => { e.preventDefault(); try { const { data } = await api.post("/requests", f); nav("/requests/" + data.id); } catch (x) { setErr(errMsg(x)); } };
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (<form className="card form" onSubmit={submit}><h1>New Service Request</h1>{err && <p role="alert" className="err">{err}</p>}
    <label>Category<select value={f.category} onChange={on("category")}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label>Priority<select value={f.priority} onChange={on("priority")}><option>Low</option><option>Medium</option><option>High</option></select></label>
    <label>Subject<input required minLength={3} maxLength={120} value={f.subject} onChange={on("subject")} /></label>
    <label>Description<textarea required minLength={5} maxLength={2000} rows={5} value={f.description} onChange={on("description")} /></label>
    <button>Submit request</button></form>);
}

export function RequestDetail() {
  const { id } = useParams(); const { user } = useAuth();
  const { data: r, loading, error, reload } = useFetch("/requests/" + id);
  const [text, setText] = useState(""); const [st, setSt] = useState({ status: "", note: "" }); const [msg, setMsg] = useState("");
  const act = async (fn) => { try { await fn(); setMsg(""); setText(""); setSt({ status: "", note: "" }); reload(); } catch (x) { setMsg(errMsg(x)); } };
  if (!r) return <Wait loading={loading} error={error} />;
  const staff = user.role !== "EMPLOYEE", next = NEXT[r.status];
  return (<><h1>{r.subject}</h1>{msg && <p role="alert" className="err">{msg}</p>}
    <div className="card"><p><Badge s={r.status} /> · {r.category} · {r.priority} priority</p><p>{r.description}</p>
      <p className="muted">Created {fmt(r.created_at)} · Updated {fmt(r.updated_at)} · {r.assigned_to ? "Assigned" : "Unassigned"}</p></div>
    {staff && <div className="card"><h3>Process request</h3>
      {user.role === "HR" && r.assigned_to !== user.id && <button onClick={() => act(() => api.patch("/requests/" + id, { assigned_to: user.id }))}>Assign to me</button>}
      {next.length ? <form className="inline" onSubmit={(e) => { e.preventDefault(); act(() => api.patch(`/requests/${id}/status`, st)); }}>
        <select aria-label="New status" required value={st.status} onChange={(e) => setSt({ ...st, status: e.target.value })}><option value="">Change status…</option>{next.map((s) => <option key={s}>{s}</option>)}</select>
        <input aria-label="Resolution note" placeholder="Note" value={st.note} onChange={(e) => setSt({ ...st, note: e.target.value })} /><button>Update</button></form> : <p>This request is closed.</p>}</div>}
    <div className="card"><h3>Status history</h3>{r.history.map((h, i) => <p key={i}><Badge s={h.status} /> {h.by} · {fmt(h.at)} {h.note && "— " + h.note}</p>)}</div>
    <div className="card"><h3>Comments</h3>{r.comments.length ? r.comments.map((c, i) => <p key={i}><b>{c.by}</b> ({c.role}) · {fmt(c.at)}<br />{c.text}</p>) : <p>No comments yet.</p>}
      <form className="inline" onSubmit={(e) => { e.preventDefault(); act(() => api.post(`/requests/${id}/comments`, { text })); }}>
        <input aria-label="Add a comment" required maxLength={1000} placeholder="Add a comment" value={text} onChange={(e) => setText(e.target.value)} /><button>Post</button></form></div></>);
}

export function Employees() {
  const blank = { employee_id: "", name: "", department: "", job_title: "", phone: "", email: "", password: "", role: "EMPLOYEE" };
  const [f, setF] = useState({ q: "", department: "", status: "", page: 1 });
  const [msg, setMsg] = useState(""); const [show, setShow] = useState(false); const [form, setForm] = useState(blank);
  const { data, loading, error, reload } = useFetch("/employees", { ...f, size: 8 });
  const { data: dash } = useFetch("/dashboard/admin");
  const depts = Object.keys(dash?.by_department || {}).sort();
  const set = (k, v) => setF({ ...f, [k]: v, page: k === "page" ? v : 1 });
  const on = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  const create = async (e) => { e.preventDefault(); try { await api.post("/employees", form); setForm(blank); setShow(false); setMsg(""); reload(); } catch (x) { setMsg(errMsg(x)); } };
  const deactivate = async (eid) => { if (!window.confirm(`Deactivate ${eid}? They will no longer be able to sign in.`)) return; try { await api.patch(`/employees/${eid}/deactivate`); reload(); } catch (x) { setMsg(errMsg(x)); } };
  return (<>
    <label className="search"><Icon name="search" /><input aria-label="Search employees" placeholder="Search by name, ID or department…" value={f.q} onChange={(e) => set("q", e.target.value)} /></label>
    <div className="dir-tools">
      <select aria-label="Department" value={f.department} onChange={(e) => set("department", e.target.value)}><option value="">Department</option>{depts.map((d) => <option key={d}>{d}</option>)}</select>
      <select aria-label="Status" value={f.status} onChange={(e) => set("status", e.target.value)}><option value="">Status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
      <button className="ghost" onClick={() => setF({ q: "", department: "", status: "", page: 1 })}>Clear all</button>
      <button className="right" onClick={() => setShow(!show)}><Icon name="userplus" />{show ? "Cancel" : "Add Employee"}</button>
    </div>
    {msg && <p role="alert" className="err">{msg}</p>}
    {show && <form className="card form" onSubmit={create}>
      {[["employee_id", "Employee ID"], ["name", "Full name"], ["department", "Department"], ["job_title", "Job title"], ["phone", "Phone"], ["email", "Email"], ["password", "Temporary password (min 8)"]].map(([k, l]) =>
        <label key={k}>{l}<input required={k !== "phone"} type={k === "password" ? "password" : k === "email" ? "email" : "text"} minLength={k === "password" ? 8 : undefined} value={form[k]} onChange={on(k)} /></label>)}
      <label>Role<select value={form.role} onChange={on("role")}><option>EMPLOYEE</option><option>HR</option><option>ADMIN</option></select></label><button>Create</button></form>}
    <Wait loading={loading} error={error} />
    {data && (data.items.length ? <div className="emp-grid">{data.items.map((e) =>
      <article className="emp" key={e.id}>
        <div className="emp-top"><Avatar name={e.name} size={56} dot={e.status === "active" ? "on" : "off"} />
          <a className="icon-btn" href={"mailto:" + e.email} aria-label={"Email " + e.name}><Icon name="mail" /></a></div>
        <h3>{e.name}</h3><p className="title">{e.job_title}</p><p className="meta">{e.employee_id} · {e.email}</p>
        <div className="foot"><span className={"tag t" + hue(e.department)}>{e.department}</span>
          {e.status === "active" ? <button className="ghost small" onClick={() => deactivate(e.employee_id)}>Deactivate</button> : <span className="muted">Inactive</span>}</div>
      </article>)}</div> : <p>No employees found.</p>)}
    <div className="pager"><button className="ghost" disabled={f.page <= 1} onClick={() => set("page", f.page - 1)}>Previous</button> Page {f.page} of {pages} <button className="ghost" disabled={f.page >= pages} onClick={() => set("page", f.page + 1)}>Next</button></div></>);
}

export function Notifications() {
  const { data, loading, error, reload } = useFetch("/notifications");
  const read = async (id) => { await api.patch(`/notifications/${id}/read`); reload(); };
  return (<><h1>Notifications</h1><Wait loading={loading} error={error} />
    {data && (data.length ? data.map((n) => <div className={"card" + (n.read ? "" : " unread")} key={n.id}><p>{n.message}</p><p className="muted">{fmt(n.created_at)} · <Link to={"/requests/" + n.request_id}>View request</Link> {!n.read && <button onClick={() => read(n.id)}>Mark read</button>}</p></div>) : <p>No notifications.</p>)}</>);
}

export function AuditLogs() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useFetch("/audit-logs", { page, size: 20 });
  return (<><h1>Audit Logs</h1><Wait loading={loading} error={error} />
    {data && <div className="scroll"><table><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>
      {data.items.map((a) => <tr key={a.id}><td>{fmt(a.created_at)}</td><td>{a.actor_name}</td><td>{a.action}</td><td>{a.target}</td><td>{JSON.stringify(a.meta)}</td></tr>)}</tbody></table></div>}
    <div className="pager"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button> Page {page} <button disabled={!data || page * 20 >= data.total} onClick={() => setPage(page + 1)}>Next</button></div></>);
}

export const Denied = () => <main className="center"><h1>Access denied</h1><p>You do not have permission to view this page.</p><Link to="/">Back to dashboard</Link></main>;
export const NotFound = () => <main className="center"><h1>Page not found</h1><Link to="/">Back to dashboard</Link></main>;
