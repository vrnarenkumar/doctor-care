export default function MetricCard({ label, value, accent }) {
  return (
    <article className="metric-card">
      <span className="metric-accent" style={{ background: accent }} />
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
    </article>
  );
}
