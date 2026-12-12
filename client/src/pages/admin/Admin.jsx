import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BookOpen, CalendarDays, Download, Flag, Layers, Pencil, Search, ShieldCheck, Trash2, UserCheck, UserX, Users } from "lucide-react";
import { adminService } from "../../services";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { errorMessage } from "../../api";
import useDebounce from "../../hooks/useDebounce";
import StatCard from "../../components/StatCard";
import Avatar from "../../components/Avatar";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import { EmptyState, ErrorState, SkeletonList, Spinner } from "../../components/States";
import { capitalize, formatDate, formatDateTime, timeAgo } from "../../utils/format";

const TABS = [["overview", "Overview", Activity], ["users", "Users", Users], ["reports", "Reports", Flag], ["categories", "Categories", Layers], ["sessions", "Sessions", CalendarDays], ["activity", "Activity log", ShieldCheck]];

function useList(loader, deps) {
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    loader().then((d) => alive && setState({ data: d })).catch((e) => alive && setState({ error: errorMessage(e) }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

function Overview() {
  const { data, loading, error, reload } = useList(() => adminService.stats(), []);
  if (loading && !data) return <SkeletonList rows={3} height={110} />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data.stats;
  return (
    <>
      <div className="grid-4 mb-3">
        <StatCard icon={Users} label="Students" value={s.students} hint={`${s.active} active this week`} />
        <StatCard icon={UserCheck} label="Connections" value={s.connections} tone="teal" hint={`${s.pendingConnections} pending`} />
        <StatCard icon={CalendarDays} label="Sessions" value={s.sessions} tone="navy" hint={`${s.completed} completed`} />
        <StatCard icon={Flag} label="Open reports" value={s.openReports} tone="amber" hint={`${s.suspended} suspended · ${s.deletionRequests} deletion requests`} />
        <StatCard icon={Layers} label="Skills in catalogue" value={s.skills} tone="purple" />
        <StatCard icon={BookOpen} label="Resources" value={s.resources} tone="teal" />
        <StatCard icon={ShieldCheck} label="Reviews" value={s.reviews} tone="navy" />
        <StatCard icon={ShieldCheck} label="Admins" value={s.admins} tone="amber" />
      </div>
      <div className="grid-2">
        <section className="card"><div className="card-head"><h3>Growth (6 months)</h3></div>
          <div className="card-body" style={{ height: 260 }}>
            <ResponsiveContainer><LineChart data={data.trend} margin={{ left: -20, right: 8 }}><CartesianGrid stroke="#eef0f6" vertical={false} /><XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} /><Tooltip /><Legend /><Line dataKey="signups" name="Sign-ups" stroke="#5b3fd6" strokeWidth={2} /><Line dataKey="sessions" name="Sessions" stroke="#14a8a8" strokeWidth={2} /></LineChart></ResponsiveContainer>
          </div>
        </section>
        <section className="card"><div className="card-head"><h3>Most-offered skills</h3></div>
          <div className="card-body" style={{ height: 260 }}>
            {data.topSkills.length ? (
              <ResponsiveContainer><BarChart data={data.topSkills} layout="vertical" margin={{ left: 20 }}><CartesianGrid stroke="#eef0f6" horizontal={false} /><XAxis type="number" allowDecimals={false} fontSize={12} /><YAxis type="category" dataKey="name" width={110} fontSize={12} /><Tooltip /><Bar dataKey="students" fill="#1b2559" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer>
            ) : <EmptyState title="No skills listed yet" />}
          </div>
        </section>
      </div>
    </>
  );
}

function UsersTab() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState({ role: "", status: "" });
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const { data, loading, error, reload } = useList(() => adminService.users({ page, q: dq || undefined, role: filters.role || undefined, status: filters.status || undefined }), [page, dq, filters.role, filters.status]);

  const act = async (fn, msg) => {
    try {
      await fn();
      toast.success(msg);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const exportCsv = () => {
    const rows = [["Name", "Email", "Role", "Status", "College", "Department", "Joined", "Last active"], ...data.users.map((u) => [u.name, u.email, u.role, u.status, u.college, u.department, formatDate(u.createdAt), formatDate(u.lastActiveAt)])];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `skillconnect-users-page${page}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <div className="card filters" style={{ gridTemplateColumns: "2fr 1fr 1fr auto" }}>
        <div className="input-icon"><Search aria-hidden="true" /><input className="input" placeholder="Name, email, college…" aria-label="Search users" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} /></div>
        <select className="select" aria-label="Role" value={filters.role} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, role: e.target.value })); }}><option value="">All roles</option><option value="student">Students</option><option value="admin">Admins</option><option value="superadmin">Super admins</option></select>
        <select className="select" aria-label="Status" value={filters.status} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value })); }}><option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
        <button className="btn btn-outline" onClick={exportCsv} disabled={!data?.users?.length}><Download /> CSV</button>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <SkeletonList rows={4} height={56} /> : (
        <section className="card table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Last active</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {data.users.map((u) => {
                const self = u._id === me._id;
                const canManage = !self && u.role !== "superadmin" && (u.role !== "admin" || me.role === "superadmin");
                return (
                  <tr key={u._id}>
                    <td><div className="row"><Avatar user={u} size={32} /><div><strong>{u.name}</strong><div className="small muted">{u.email}</div>{u.deletionRequestedAt && <span className="badge badge-danger">Deletion requested</span>}</div></div></td>
                    <td>{me.role === "superadmin" && !self && u.role !== "superadmin" ? (
                      <select className="select" style={{ height: 32, padding: "0 8px" }} value={u.role} onChange={(e) => act(() => adminService.setRole(u._id, e.target.value), "Role updated")} aria-label={`Role for ${u.name}`}>
                        <option value="student">Student</option><option value="admin">Admin</option>
                      </select>
                    ) : <span className="badge badge-navy">{capitalize(u.role)}</span>}</td>
                    <td><span className={`badge ${u.status === "active" ? "badge-success" : "badge-danger"}`}>{capitalize(u.status)}</span></td>
                    <td className="small">{formatDate(u.createdAt)}</td>
                    <td className="small muted">{timeAgo(u.lastActiveAt)}</td>
                    <td><div className="row" style={{ justifyContent: "flex-end" }}>
                      {canManage && (u.status === "active"
                        ? <button className="btn btn-outline btn-sm" onClick={() => window.confirm(`Suspend ${u.name}? They'll be signed out immediately.`) && act(() => adminService.setStatus(u._id, "suspended"), "Account suspended")}><UserX /> Suspend</button>
                        : <button className="btn btn-teal btn-sm" onClick={() => act(() => adminService.setStatus(u._id, "active"), "Account reactivated")}><UserCheck /> Reactivate</button>)}
                      {canManage && <button className="btn btn-ghost btn-sm btn-icon" aria-label={`Delete ${u.name}`} onClick={() => window.confirm(`Permanently delete ${u.name}'s account and data?`) && act(() => adminService.deleteUser(u._id), "Account deleted")}><Trash2 /></button>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!data.users.length && <EmptyState title="No users match" />}
        </section>
      )}
      <Pagination pagination={data?.pagination} onPage={setPage} />
    </>
  );
}

function ReportsTab() {
  const toast = useToast();
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const [handling, setHandling] = useState(null);
  const { data, loading, error, reload } = useList(() => adminService.reports({ status, page }), [status, page]);
  return (
    <>
      <div className="tabs">{["open", "resolved", "rejected"].map((s) => <button key={s} className={`tab ${status === s ? "active" : ""}`} onClick={() => { setPage(1); setStatus(s); }}>{capitalize(s)}</button>)}</div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <SkeletonList rows={3} /> : (
        <section className="card">
          {data.reports.length ? data.reports.map((r) => (
            <div key={r._id} className="list-item" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
              <div className="grow" style={{ minWidth: 240 }}>
                <div className="row wrap"><span className="badge badge-purple">{capitalize(r.targetType)}</span><span className="badge badge-warning">{r.reason.replace("_", " ")}</span>{r.target.hidden && <span className="badge badge-danger">Actioned</span>}</div>
                <p className="mt-1 mb-0"><strong>Reported:</strong> {r.target.preview}</p>
                {r.details && <p className="small muted mb-0">“{r.details}”</p>}
                <p className="small muted mb-0">By {r.reporter?.name} · {timeAgo(r.createdAt)}</p>
                {r.history.length > 1 && <details className="small mt-1"><summary>Moderation history</summary><ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{r.history.map((h) => <li key={h._id}>{formatDateTime(h.at)} — {h.action}{h.by?.name ? ` by ${h.by.name}` : ""}{h.note ? `: ${h.note}` : ""}</li>)}</ul></details>}
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => setHandling(r)}>{r.status === "open" ? "Review" : "Update"}</button>
            </div>
          )) : <EmptyState icon={Flag} title={`No ${status} reports`} />}
        </section>
      )}
      <Pagination pagination={data?.pagination} onPage={setPage} />
      {handling && <ReportDecision report={handling} onClose={() => setHandling(null)} onDone={() => { toast.success("Report updated"); reload(); }} />}
    </>
  );
}

function ReportDecision({ report, onClose, onDone }) {
  const toast = useToast();
  const [status, setStatus] = useState(report.status === "open" ? "resolved" : report.status);
  const [note, setNote] = useState("");
  const [hide, setHide] = useState(true);
  const [busy, setBusy] = useState(false);
  const label = { user: "Suspend the reported user", review: "Hide the review", resource: "Hide the resource", message: "Remove the message text" }[report.targetType];
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminService.updateReport(report._id, { status, note, hideContent: status === "resolved" && hide });
      onDone();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Moderate report" onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="mod-form" disabled={busy}>{busy ? <Spinner small /> : "Save decision"}</button></>}>
      <form id="mod-form" onSubmit={submit}>
        <p className="small muted">{report.target.preview}</p>
        <div className="field"><label htmlFor="m-status">Decision</label>
          <select id="m-status" className="select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="resolved">Resolve (valid report)</option><option value="rejected">Reject (no action needed)</option><option value="open">Keep open</option></select>
        </div>
        {status === "resolved" && report.target.exists && <label className="checkbox mb-2"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> {label}</label>}
        <div className="field mb-0"><label htmlFor="m-note">Note (kept in moderation history)</label><textarea id="m-note" className="textarea" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      </form>
    </Modal>
  );
}

function CategoriesTab() {
  const toast = useToast();
  const { data, loading, error, reload } = useList(() => adminService.categories(), []);
  const [editing, setEditing] = useState(null);
  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.name}?`)) return;
    try {
      await adminService.deleteCategory(c._id);
      toast.success("Category deleted");
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <>
      <div className="row mb-2" style={{ justifyContent: "flex-end" }}><button className="btn btn-primary" onClick={() => setEditing({})}>New category</button></div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <SkeletonList rows={4} height={56} /> : (
        <section className="card table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Description</th><th>Skills</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>{data.categories.map((c) => (
              <tr key={c._id}>
                <td><strong>{c.name}</strong></td><td className="small muted">{c.description}</td><td>{c.skillCount}</td>
                <td><span className={`badge ${c.isActive ? "badge-success" : ""}`}>{c.isActive ? "Active" : "Hidden"}</span></td>
                <td><div className="row" style={{ justifyContent: "flex-end" }}>
                  <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}><Pencil /></button>
                  <button className="btn btn-ghost btn-sm btn-icon" onClick={() => remove(c)} aria-label={`Delete ${c.name}`} disabled={c.skillCount > 0} title={c.skillCount > 0 ? "Has skills — hide it instead" : "Delete"}><Trash2 /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      )}
      {editing && <CategoryModal category={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </>
  );
}

function CategoryModal({ category, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: category.name || "", description: category.description || "", isActive: category.isActive ?? true });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (category._id) await adminService.updateCategory(category._id, form);
      else await adminService.createCategory(form);
      toast.success("Category saved");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={category._id ? "Edit category" : "New category"} onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="cat-form" disabled={busy}>Save</button></>}>
      <form id="cat-form" onSubmit={submit}>
        <div className="field"><label htmlFor="cat-name">Name</label><input id="cat-name" className="input" required minLength={2} maxLength={60} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
        <div className="field"><label htmlFor="cat-desc">Description</label><input id="cat-desc" className="input" maxLength={240} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
        <label className="checkbox"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} /> Visible to students</label>
      </form>
    </Modal>
  );
}

function SessionsTab() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useList(() => adminService.sessions({ page, status: status || undefined }), [page, status]);
  return (
    <>
      <div className="row mb-2"><select className="select" style={{ maxWidth: 220 }} aria-label="Status" value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}><option value="">All statuses</option>{["pending", "accepted", "completed", "cancelled", "rejected"].map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}</select></div>
      {error ? <ErrorState message={error} onRetry={reload} /> : loading && !data ? <SkeletonList rows={4} height={56} /> : (
        <section className="card table-wrap">
          <table className="table">
            <thead><tr><th>Skill</th><th>Mentor</th><th>Learner</th><th>Scheduled</th><th>Status</th></tr></thead>
            <tbody>{data.sessions.map((s) => (
              <tr key={s._id}><td><strong>{s.skill?.name}</strong></td><td>{s.mentor?.name}</td><td>{s.learner?.name}</td><td className="small">{formatDateTime(s.scheduledAt)}</td><td><span className="badge">{capitalize(s.status)}</span></td></tr>
            ))}</tbody>
          </table>
          {!data.sessions.length && <EmptyState icon={CalendarDays} title="No sessions" />}
        </section>
      )}
      <Pagination pagination={data?.pagination} onPage={setPage} />
    </>
  );
}

function ActivityTab() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useList(() => adminService.activity(page), [page]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) return <SkeletonList rows={5} height={48} />;
  return (
    <>
      <section className="card">
        {data.activity.length ? data.activity.map((a) => (
          <div key={a._id} className="list-item">
            <Avatar user={a.actor} size={32} />
            <div className="grow"><div className="small"><strong>{a.actor?.name || "System"}</strong> · <code>{a.action}</code>{a.note && <span className="muted"> — {a.note}</span>}</div><div className="small muted">{formatDateTime(a.createdAt)}</div></div>
          </div>
        )) : <EmptyState icon={Activity} title="No activity yet" />}
      </section>
      <Pagination pagination={data.pagination} onPage={setPage} />
    </>
  );
}

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([t]) => t === params.get("tab")) ? params.get("tab") : "overview";
  const Comp = { overview: Overview, users: UsersTab, reports: ReportsTab, categories: CategoriesTab, sessions: SessionsTab, activity: ActivityTab }[tab];
  return (
    <>
      <div className="page-head"><div><h1>Admin console</h1><p>Manage students, content and platform health.</p></div></div>
      <div className="tabs" role="tablist">
        {TABS.map(([t, l, Icon]) => <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setParams({ tab: t })}><Icon size={16} /> {l}</button>)}
      </div>
      <Comp />
    </>
  );
}
