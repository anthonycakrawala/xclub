export function StatCard({ label, value, helper, tone = 'cyan' }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      {helper ? <span>{helper}</span> : null}
    </div>
  );
}
