import { useState } from "react";
import Modal from "./Modal";
import { reportService } from "../services";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";

const REASONS = [
  ["spam", "Spam or advertising"],
  ["harassment", "Harassment or bullying"],
  ["inappropriate", "Inappropriate content"],
  ["fake_profile", "Fake profile"],
  ["plagiarism", "Plagiarism / copyright"],
  ["other", "Something else"],
];

export default function ReportModal({ targetType, targetId, label, onClose }) {
  const toast = useToast();
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await reportService.create({ targetType, targetId, reason, details });
      toast.success(r.message);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`Report ${label || targetType}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" form="report-form" disabled={busy}>Submit report</button>
        </>
      }
    >
      <form id="report-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="reason">Reason</label>
          <select id="reason" className="select" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="field mb-0">
          <label htmlFor="details">Details (optional)</label>
          <textarea id="details" className="textarea" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Tell the admins what happened" />
        </div>
      </form>
    </Modal>
  );
}
