export default function StatCard({ icon: Icon, label, value, tone = "purple", hint }) {
  return (
    <div className="card stat">
      <div className={`stat-icon tone-${tone}`}>
        <Icon aria-hidden="true" />
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="small muted">{hint}</div>}
      </div>
    </div>
  );
}
