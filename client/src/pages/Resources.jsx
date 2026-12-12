import { useEffect, useState } from "react";
import { BookOpen, Download, ExternalLink, FileText, Flag, Link2, Plus, Search, Trash2 } from "lucide-react";
import { resourceService } from "../services";
import useCategories from "../hooks/useCategories";
import useDebounce from "../hooks/useDebounce";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import Avatar from "../components/Avatar";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import ReportModal from "../components/ReportModal";
import { EmptyState, ErrorState, SkeletonList, Spinner } from "../components/States";
import { capitalize, fileSize, timeAgo } from "../utils/format";

function ShareModal({ onClose, onSaved }) {
  const categories = useCategories();
  const toast = useToast();
  const [kind, setKind] = useState("link");
  const [form, setForm] = useState({ title: "", description: "", categoryId: "", url: "", visibility: "public" });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { url, ...rest } = form;
      if (kind === "link") await resourceService.createLink({ ...rest, url });
      else {
        if (!file) throw new Error("Choose a file to upload.");
        if (file.size > 10 * 1024 * 1024) throw new Error("Files must be under 10 MB.");
        await resourceService.createFile(rest, file);
      }
      toast.success("Resource shared");
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response ? errorMessage(err) : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Share a resource" onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="res-form" disabled={busy}>{busy ? <Spinner small /> : "Share"}</button></>}>
      <form id="res-form" onSubmit={submit}>
        {error && <div className="alert alert-error mb-2">{error}</div>}
        <div className="tabs" style={{ marginBottom: 14 }}>
          <button type="button" className={`tab ${kind === "link" ? "active" : ""}`} onClick={() => setKind("link")}><Link2 size={15} /> Link</button>
          <button type="button" className={`tab ${kind === "file" ? "active" : ""}`} onClick={() => setKind("file")}><FileText size={15} /> File</button>
        </div>
        <div className="field"><label htmlFor="r-title">Title</label><input id="r-title" className="input" required minLength={2} maxLength={120} value={form.title} onChange={set("title")} /></div>
        {kind === "link"
          ? <div className="field"><label htmlFor="r-url">URL</label><input id="r-url" type="url" className="input" required placeholder="https://" value={form.url} onChange={set("url")} /></div>
          : <div className="field"><label htmlFor="r-file">File (PDF, Word, PowerPoint, text or image · max 10 MB)</label><input id="r-file" type="file" accept="application/pdf,.doc,.docx,.ppt,.pptx,.txt,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} /></div>}
        <div className="form-grid">
          <div className="field"><label htmlFor="r-cat">Category</label>
            <select id="r-cat" className="select" required value={form.categoryId} onChange={set("categoryId")}>
              <option value="">Choose…</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="r-vis">Who can see it</label>
            <select id="r-vis" className="select" value={form.visibility} onChange={set("visibility")}>
              <option value="public">Everyone</option><option value="connections">My connections</option><option value="private">Only me</option>
            </select>
          </div>
        </div>
        <div className="field mb-0"><label htmlFor="r-desc">Description</label><textarea id="r-desc" className="textarea" maxLength={600} value={form.description} onChange={set("description")} /></div>
      </form>
    </Modal>
  );
}

export default function Resources() {
  const { user } = useAuth();
  const toast = useToast();
  const categories = useCategories();
  const [filters, setFilters] = useState({ q: "", category: "", mine: false });
  const q = useDebounce(filters.q);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true });
  const [tick, setTick] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [report, setReport] = useState(null);

  useEffect(() => {
    let alive = true;
    const params = { page };
    if (q) params.q = q;
    if (filters.category) params.category = filters.category;
    if (filters.mine) params.mine = "true";
    resourceService.list(params).then((d) => alive && setState({ items: d.resources, pagination: d.pagination })).catch((e) => alive && setState({ error: errorMessage(e) }));
    return () => { alive = false; };
  }, [q, filters.category, filters.mine, page, tick]);

  const open = async (r) => {
    try {
      const d = await resourceService.open(r._id);
      window.open(d.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete "${r.title}"?`)) return;
    try {
      await resourceService.remove(r._id);
      toast.success("Resource deleted");
      setTick((t) => t + 1);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <div className="page-head"><div><h1>Learning resources</h1><p>Notes, guides and links shared by students.</p></div><button className="btn btn-primary" onClick={() => setSharing(true)}><Plus /> Share resource</button></div>
      <div className="card filters" style={{ gridTemplateColumns: "2fr 1fr auto" }}>
        <div className="input-icon"><Search aria-hidden="true" /><input className="input" placeholder="Search resources" aria-label="Search resources" value={filters.q} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, q: e.target.value })); }} /></div>
        <select className="select" aria-label="Category" value={filters.category} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, category: e.target.value })); }}>
          <option value="">All categories</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <label className="checkbox" style={{ alignItems: "center" }}><input type="checkbox" checked={filters.mine} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, mine: e.target.checked })); }} /> Mine only</label>
      </div>
      {state.error ? <ErrorState message={state.error} onRetry={() => setTick((t) => t + 1)} /> : state.loading ? <SkeletonList rows={3} height={110} /> : state.items.length ? (
        <div className="grid-cards">
          {state.items.map((r) => (
            <article key={r._id} className="card card-pad stack" style={{ gap: 10 }}>
              <div className="row-between" style={{ alignItems: "flex-start" }}>
                <div className={`stat-icon ${r.kind === "file" ? "tone-purple" : "tone-teal"}`}>{r.kind === "file" ? <FileText /> : <Link2 />}</div>
                <span className="row">
                  <span className="badge">{r.category?.name}</span>
                  {r.visibility !== "public" && <span className="badge badge-warning">{capitalize(r.visibility === "connections" ? "Connections" : "Private")}</span>}
                </span>
              </div>
              <h3 className="mb-0">{r.title}</h3>
              {r.description && <p className="small muted mb-0">{r.description}</p>}
              <div className="row small muted"><Avatar user={r.owner} size={22} /> {r.owner?.name} · {timeAgo(r.createdAt)}{r.size ? ` · ${fileSize(r.size)}` : ""}</div>
              <div className="row" style={{ marginTop: "auto" }}>
                <button className="btn btn-outline btn-sm" onClick={() => open(r)}>{r.kind === "file" ? <><Download /> Open file</> : <><ExternalLink /> Open link</>}</button>
                <span style={{ flex: 1 }} />
                {r.owner?._id === user._id
                  ? <button className="btn btn-ghost btn-sm btn-icon" onClick={() => remove(r)} aria-label="Delete resource"><Trash2 /></button>
                  : <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setReport({ targetType: "resource", targetId: r._id, label: "resource" })} aria-label="Report resource"><Flag /></button>}
              </div>
            </article>
          ))}
        </div>
      ) : <div className="card"><EmptyState icon={BookOpen} title="No resources found" action={<button className="btn btn-primary btn-sm" onClick={() => setSharing(true)}>Share the first one</button>} /></div>}
      <Pagination pagination={state.pagination} onPage={setPage} />
      {sharing && <ShareModal onClose={() => setSharing(false)} onSaved={() => setTick((t) => t + 1)} />}
      {report && <ReportModal {...report} onClose={() => setReport(null)} />}
    </>
  );
}
