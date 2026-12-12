import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Sparkles, Users } from "lucide-react";
import { aiService, userService } from "../services";
import useCategories from "../hooks/useCategories";
import useDebounce from "../hooks/useDebounce";
import StudentCard from "../components/StudentCard";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorState, SkeletonList } from "../components/States";
import { errorMessage } from "../api";
import { useSocket } from "../context/SocketContext";
import { PROFICIENCY, capitalize } from "../utils/format";

function Matches() {
  const [state, setState] = useState({ loading: true });
  const load = () => {
    setState({ loading: true });
    aiService.matches().then((d) => setState(d)).catch((e) => setState({ error: errorMessage(e) }));
  };
  useEffect(load, []);
  if (state.loading) return <SkeletonList rows={3} height={140} />;
  if (state.error) return <ErrorState message={state.error} onRetry={load} />;
  return (
    <>
      <div className={`alert ${state.source === "ai" ? "alert-info" : "alert-warning"} mb-2`}>
        <Sparkles aria-hidden="true" />
        <span>
          {state.source === "ai"
            ? "Ranked and explained by Gemini from students who actually offer the skills you want."
            : state.notice || (state.aiAvailable ? "Ranked by skill overlap, proficiency and ratings." : "AI ranking isn't configured, so matches are ranked by skill overlap, proficiency and ratings.")}
        </span>
      </div>
      {state.matches.length ? (
        <div className="grid-cards">
          {state.matches.map((m) => (
            <StudentCard key={m.user._id} student={{ ...m.user, skillsOffered: m.teaches, skillsWanted: m.learns.map((l) => l.name) }} reasons={m.reasons} aiReason={m.aiReason} />
          ))}
        </div>
      ) : (
        <div className="card"><EmptyState icon={Sparkles} title="No matches yet">Add skills you want to learn (and ones you can teach) on the My Skills page.</EmptyState></div>
      )}
    </>
  );
}

export default function Discover() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "matches" ? "matches" : "browse";
  const categories = useCategories();
  const { queryPresence } = useSocket();
  const [filters, setFilters] = useState({ q: "", category: "", department: "", proficiency: "", sort: "rating" });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ loading: true });
  const q = useDebounce(filters.q);
  const department = useDebounce(filters.department);

  useEffect(() => {
    if (tab !== "browse") return;
    let alive = true;
    setResult((r) => ({ ...r, loading: true, error: "" }));
    const params = { page, limit: 12, sort: filters.sort };
    if (q) params.q = q;
    if (department) params.department = department;
    if (filters.category) params.category = filters.category;
    if (filters.proficiency) params.proficiency = filters.proficiency;
    userService
      .discover(params)
      .then((d) => {
        if (!alive) return;
        setResult({ users: d.users, pagination: d.pagination });
        queryPresence(d.users.map((u) => u._id));
      })
      .catch((e) => alive && setResult({ error: errorMessage(e) }));
    return () => {
      alive = false;
    };
  }, [tab, q, department, filters.category, filters.proficiency, filters.sort, page, queryPresence]);

  const set = (k) => (e) => {
    setPage(1);
    setFilters((f) => ({ ...f, [k]: e.target.value }));
  };
  const updateConnection = (id) => (connection) =>
    setResult((r) => ({ ...r, users: r.users.map((u) => (u._id === id ? { ...u, connection } : u)) }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Discover students</h1>
          <p>Find peers who can teach you — or who want to learn what you know.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "browse"} className={`tab ${tab === "browse" ? "active" : ""}`} onClick={() => setParams({})}><Users size={16} /> Browse</button>
        <button role="tab" aria-selected={tab === "matches"} className={`tab ${tab === "matches" ? "active" : ""}`} onClick={() => setParams({ tab: "matches" })}><Sparkles size={16} /> Smart matches</button>
      </div>

      {tab === "matches" ? (
        <Matches />
      ) : (
        <>
          <div className="card filters">
            <div className="input-icon">
              <Search aria-hidden="true" />
              <input className="input" placeholder="Search by name, skill, college…" value={filters.q} onChange={set("q")} aria-label="Search students" />
            </div>
            <select className="select" value={filters.category} onChange={set("category")} aria-label="Skill category">
              <option value="">All categories</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <input className="input" placeholder="Department" value={filters.department} onChange={set("department")} aria-label="Department" />
            <select className="select" value={filters.proficiency} onChange={set("proficiency")} aria-label="Minimum proficiency">
              <option value="">Any level</option>
              {PROFICIENCY.map((p) => <option key={p} value={p}>{capitalize(p)}+</option>)}
            </select>
            <select className="select" value={filters.sort} onChange={set("sort")} aria-label="Sort by">
              <option value="rating">Top rated</option>
              <option value="experience">Most experienced</option>
              <option value="newest">Newest</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          {result.error ? (
            <ErrorState message={result.error} />
          ) : result.loading && !result.users ? (
            <SkeletonList rows={3} height={140} />
          ) : result.users?.length ? (
            <>
              <p className="small muted">{result.pagination.total} student{result.pagination.total === 1 ? "" : "s"} found</p>
              <div className="grid-cards" style={{ opacity: result.loading ? 0.6 : 1 }}>
                {result.users.map((u) => <StudentCard key={u._id} student={u} onConnectionChange={updateConnection(u._id)} />)}
              </div>
              <Pagination pagination={result.pagination} onPage={setPage} />
            </>
          ) : (
            <div className="card"><EmptyState icon={Search} title="No students found">Try a different skill or remove a filter.</EmptyState></div>
          )}
        </>
      )}
    </>
  );
}
