import MetricCard from "./MetricCard";

export default function AppShell({
  activeRole,
  onRoleChange,
  currentUser,
  onLogout,
  loading,
  error,
  metrics,
  children,
}) {
  return (
    <div className="app-shell">
      <header className="hero-card">
        <div className="hero-copy">
          <span className="eyebrow">Care coordination platform</span>
          <h1>Dr Care keeps the clinic workflow clear for doctors and reassuring for patients.</h1>
          <p>
            Track history, review appointment requests, manage prescriptions, and present day-wise medication guidance in one place.
          </p>
          {onRoleChange ? (
            <div className="role-switch">
              <button
                className={activeRole === "doctor" ? "toggle-chip active" : "toggle-chip"}
                onClick={() => onRoleChange("doctor")}
                type="button"
              >
                Doctor view
              </button>
              <button
                className={activeRole === "patient" ? "toggle-chip active" : "toggle-chip"}
                onClick={() => onRoleChange("patient")}
                type="button"
              >
                Patient view
              </button>
            </div>
          ) : null}
          {currentUser ? (
            <div className="session-row">
              <div className="session-badge">
                <span className="mini-label">Signed in</span>
                <strong>{currentUser.full_name}</strong>
                <span>{currentUser.role}</span>
              </div>
              {onLogout ? (
                <button className="ghost-button" onClick={onLogout} type="button">
                  Log out
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="hero-metrics">
          {metrics.map((metric) => (
            <MetricCard key={metric.label} label={metric.label} value={metric.value} accent={metric.accent} />
          ))}
        </div>
      </header>

      {error ? <div className="banner error">{error}</div> : null}
      {loading ? <div className="banner">Loading live clinic snapshot...</div> : null}

      <main className="dashboard-grid">{children}</main>
    </div>
  );
}
