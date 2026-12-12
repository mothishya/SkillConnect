import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock, MessageSquare, UserPlus, X } from "lucide-react";
import { chatService, connectionService } from "../services";
import { useToast } from "../context/ToastContext";
import { errorMessage } from "../api";
import { Spinner } from "./States";

// Shows the right action for the current connection state with a student.
export default function ConnectButton({ userId, connection, onChange, size = "sm" }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const cls = `btn btn-${size}`;

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const res = await fn();
      if (success) toast.success(success);
      onChange?.(res);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (busy) return <button className={`${cls} btn-outline`} disabled><Spinner small /></button>;

  if (!connection || connection.status === "rejected") {
    return (
      <button className={`${cls} btn-primary`} onClick={() => run(async () => { const r = await connectionService.send(userId); return { id: r.connection._id, status: "pending", outgoing: true }; }, "Connection request sent")}>
        <UserPlus /> Connect
      </button>
    );
  }
  if (connection.status === "pending" && connection.outgoing) {
    return (
      <button className={`${cls} btn-outline`} title="Cancel request" onClick={() => run(async () => { await connectionService.remove(connection.id); return null; }, "Request cancelled")}>
        <Clock /> Requested
      </button>
    );
  }
  if (connection.status === "pending") {
    return (
      <span className="row">
        <button className={`${cls} btn-teal`} onClick={() => run(async () => { await connectionService.accept(connection.id); return { ...connection, status: "accepted" }; }, "Connection accepted")}>
          <Check /> Accept
        </button>
        <button className={`${cls} btn-outline`} aria-label="Decline" onClick={() => run(async () => { await connectionService.reject(connection.id); return null; }, "Request declined")}>
          <X />
        </button>
      </span>
    );
  }
  return (
    <button
      className={`${cls} btn-outline`}
      onClick={() => run(async () => { const r = await chatService.start(userId); navigate(`/messages/${r.conversation._id}`); return connection; })}
    >
      <MessageSquare /> Message
    </button>
  );
}
