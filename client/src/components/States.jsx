import { AlertTriangle, Inbox } from "lucide-react";

export const Spinner = ({ small }) => <span className={`spinner ${small ? "spinner-sm" : ""}`} role="status" aria-label="Loading" />;

export const PageLoader = () => (
  <div className="center-screen">
    <Spinner />
  </div>
);

export const SkeletonList = ({ rows = 3, height = 72 }) => (
  <div className="stack" aria-hidden="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="skeleton" style={{ height }} />
    ))}
  </div>
);

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="state">
      <Icon aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state" role="alert">
      <AlertTriangle aria-hidden="true" style={{ color: "var(--danger)" }} />
      <h3>Couldn't load this</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn btn-outline btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Alert({ type = "info", children }) {
  return <div className={`alert alert-${type}`} role={type === "error" ? "alert" : "status"}>{children}</div>;
}
