import { useMemo, useState } from "react";
import Modal from "./Modal";
import { sessionService } from "../services";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import { localInputToISO, toLocalInput, userTimeZone } from "../utils/format";

// `skills` are the mentor's offered UserSkill docs ({ skill: { _id, name } }).
export default function BookSessionModal({ mentor, skills, onClose, onBooked }) {
  const toast = useToast();
  const minDate = useMemo(() => toLocalInput(Date.now() + 60 * 60000), []);
  const [form, setForm] = useState({ skillId: skills[0]?.skill?._id || "", when: "", durationMinutes: 60, description: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.when) return setError("Choose a date and time.");
    setBusy(true);
    try {
      await sessionService.create({
        mentorId: mentor._id,
        skillId: form.skillId,
        scheduledAt: localInputToISO(form.when),
        durationMinutes: Number(form.durationMinutes),
        description: form.description,
        timezone: userTimeZone(),
      });
      toast.success(`Session requested with ${mentor.name}`);
      onBooked?.();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`Book a session with ${mentor.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="book-form" disabled={busy || !skills.length}>Send request</button>
        </>
      }
    >
      {!skills.length ? (
        <p className="muted mb-0">{mentor.name} hasn't listed any skills to teach yet.</p>
      ) : (
        <form id="book-form" onSubmit={submit}>
          {error && <div className="alert alert-error mb-2">{error}</div>}
          <div className="field">
            <label htmlFor="b-skill">Skill</label>
            <select id="b-skill" className="select" value={form.skillId} onChange={set("skillId")}>
              {skills.map((s) => <option key={s._id} value={s.skill._id}>{s.skill.name} ({s.proficiency})</option>)}
            </select>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="b-when">Date & time</label>
              <input id="b-when" type="datetime-local" className="input" min={minDate} value={form.when} onChange={set("when")} required />
              <span className="field-hint">Your time zone: {userTimeZone()}</span>
            </div>
            <div className="field">
              <label htmlFor="b-dur">Duration</label>
              <select id="b-dur" className="select" value={form.durationMinutes} onChange={set("durationMinutes")}>
                {[30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutes</option>)}
              </select>
            </div>
          </div>
          <div className="field mb-0">
            <label htmlFor="b-desc">What would you like to cover?</label>
            <textarea id="b-desc" className="textarea" maxLength={600} value={form.description} onChange={set("description")} placeholder="e.g. React hooks and state management basics" />
          </div>
        </form>
      )}
    </Modal>
  );
}
