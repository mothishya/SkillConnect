import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GraduationCap, Pencil, Plus, Trash2, Wrench } from "lucide-react";
import useAsync from "../hooks/useAsync";
import useCategories from "../hooks/useCategories";
import { skillService } from "../services";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import Modal from "../components/Modal";
import { EmptyState, ErrorState, SkeletonList, Spinner } from "../components/States";
import { PROFICIENCY, capitalize } from "../utils/format";

function SkillModal({ type, existing, onClose, onSaved }) {
  const categories = useCategories();
  const toast = useToast();
  const [form, setForm] = useState({
    name: existing?.skill.name || "",
    categoryId: existing?.skill.category?._id || "",
    proficiency: existing?.proficiency || "intermediate",
    yearsOfExperience: existing?.yearsOfExperience ?? 1,
    description: existing?.description || "",
  });
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const isOffer = type === "offer";

  const onName = async (e) => {
    const name = e.target.value;
    setForm((f) => ({ ...f, name }));
    if (name.trim().length >= 2) {
      try {
        const r = await skillService.search({ q: name.trim() });
        setSuggestions(r.skills.slice(0, 6));
      } catch {
        setSuggestions([]);
      }
    } else setSuggestions([]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (existing) {
        await skillService.update(existing._id, isOffer ? { proficiency: form.proficiency, yearsOfExperience: Number(form.yearsOfExperience), description: form.description } : { description: form.description });
        toast.success("Skill updated");
      } else {
        if (!form.categoryId) throw new Error("Choose a category.");
        await skillService.add({ ...form, type, yearsOfExperience: Number(form.yearsOfExperience) });
        toast.success(`${form.name.trim()} added`);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.response ? errorMessage(err) : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={existing ? `Edit ${existing.skill.name}` : isOffer ? "Add a skill you can teach" : "Add a skill you want to learn"}
      onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="skill-form" disabled={busy}>{busy ? <Spinner small /> : existing ? "Save" : "Add skill"}</button></>}
    >
      <form id="skill-form" onSubmit={submit}>
        {error && <div className="alert alert-error mb-2">{error}</div>}
        {!existing && (
          <>
            <div className="field">
              <label htmlFor="s-name">Skill name</label>
              <input id="s-name" className="input" required maxLength={60} value={form.name} onChange={onName} placeholder="e.g. React, Public Speaking, Photoshop" autoComplete="off" />
              {suggestions.length > 0 && (
                <div className="chips mt-1">
                  {suggestions.map((s) => (
                    <button type="button" key={s._id} className="chip" style={{ cursor: "pointer" }} onClick={() => { setForm((f) => ({ ...f, name: s.name, categoryId: s.category?._id || f.categoryId })); setSuggestions([]); }}>
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="field">
              <label htmlFor="s-cat">Category</label>
              <select id="s-cat" className="select" required value={form.categoryId} onChange={set("categoryId")}>
                <option value="">Choose a category</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          </>
        )}
        {isOffer && (
          <div className="form-grid">
            <div className="field">
              <label htmlFor="s-prof">Proficiency</label>
              <select id="s-prof" className="select" value={form.proficiency} onChange={set("proficiency")}>
                {PROFICIENCY.map((p) => <option key={p} value={p}>{capitalize(p)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="s-years">Years of experience</label>
              <input id="s-years" type="number" min={0} max={40} step={0.5} className="input" value={form.yearsOfExperience} onChange={set("yearsOfExperience")} />
            </div>
          </div>
        )}
        <div className="field mb-0">
          <label htmlFor="s-desc">{isOffer ? "What can you teach?" : "What do you want to achieve?"}</label>
          <textarea id="s-desc" className="textarea" maxLength={400} value={form.description} onChange={set("description")} placeholder={isOffer ? "Topics, projects you've built…" : "e.g. Build a portfolio site"} />
        </div>
      </form>
    </Modal>
  );
}

export default function Skills() {
  const toast = useToast();
  const [params] = useSearchParams();
  const { data, loading, error, reload } = useAsync(() => skillService.mine().then((d) => d.skills), []);
  const [modal, setModal] = useState(null);

  const remove = async (s) => {
    if (!window.confirm(`Remove ${s.skill.name}?`)) return;
    try {
      await skillService.remove(s._id);
      toast.success("Skill removed");
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const section = (type, title, Icon, tone) => {
    const list = (data || []).filter((s) => s.type === type);
    return (
      <section className="card">
        <div className="card-head">
          <div className="row"><span className={`stat-icon tone-${tone}`} style={{ width: 34, height: 34 }}><Icon size={17} /></span><h2>{title}</h2><span className="badge">{list.length}</span></div>
          <button className="btn btn-primary btn-sm" onClick={() => setModal({ type })}><Plus /> Add</button>
        </div>
        {list.length ? (
          list.map((s) => (
            <div key={s._id} className="list-item" style={{ alignItems: "flex-start" }}>
              <div className="grow">
                <div className="row wrap"><strong>{s.skill.name}</strong><span className="small muted">{s.skill.category?.name}</span></div>
                {type === "offer" && <div className="row mt-1"><span className="badge badge-purple">{capitalize(s.proficiency)}</span><span className="badge">{s.yearsOfExperience} yr experience</span></div>}
                {s.description && <p className="small muted mt-1 mb-0">{s.description}</p>}
              </div>
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setModal({ type, existing: s })} aria-label={`Edit ${s.skill.name}`}><Pencil /></button>
              <button className="btn btn-ghost btn-sm btn-icon" onClick={() => remove(s)} aria-label={`Remove ${s.skill.name}`}><Trash2 /></button>
            </div>
          ))
        ) : (
          <EmptyState icon={Icon} title={type === "offer" ? "Nothing to teach yet?" : "What do you want to learn?"}>
            {type === "offer" ? "Everyone knows something worth sharing — a language, a tool, a hobby." : "Add skills to get matched with students who can teach them."}
          </EmptyState>
        )}
      </section>
    );
  };

  return (
    <>
      <div className="page-head"><div><h1>My skills</h1><p>Skills you list here power search and recommendations.</p></div></div>
      {params.get("welcome") && <div className="alert alert-success mb-3">Welcome to SkillConnect! Start by adding a few skills you can teach and want to learn.</div>}
      {loading ? <SkeletonList rows={2} height={180} /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid-2">
          {section("offer", "I can teach", Wrench, "purple")}
          {section("want", "I want to learn", GraduationCap, "teal")}
        </div>
      )}
      {modal && <SkillModal {...modal} onClose={() => setModal(null)} onSaved={reload} />}
    </>
  );
}
