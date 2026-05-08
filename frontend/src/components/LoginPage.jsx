import { useEffect, useState } from "react";

const authModes = {
  doctor: {
    label: "Doctor sign in",
    eyebrow: "Doctor access",
    title: "Doctor login",
    subtitle: "Review requests, approve appointments, and manage patient care.",
  },
  patient: {
    label: "Patient sign in",
    eyebrow: "Patient access",
    title: "Patient login",
    subtitle: "View records, request appointments, and follow treatment plans.",
  },
  doctorSignup: {
    label: "Doctor sign up",
    eyebrow: "Doctor onboarding",
    title: "Create doctor account",
    subtitle: "Open a doctor account and start managing appointments and patient care.",
  },
  patientSignup: {
    label: "Patient sign up",
    eyebrow: "New patient",
    title: "Create patient account",
    subtitle: "Create a patient profile and get linked to a doctor immediately.",
  },
};

const initialForms = {
  doctor: {
    email: "doctor@example.com",
    password: "doctor123",
  },
  patient: {
    email: "patient@example.com",
    password: "patient123",
  },
  doctorSignup: {
    full_name: "",
    email: "",
    password: "",
    specialization: "General Medicine",
  },
  patientSignup: {
    full_name: "",
    email: "",
    password: "",
    doctor_id: "",
  },
};

function PortalCard({ role, title, subtitle, form, busy, onChange, onSubmit }) {
  return (
    <article className={`auth-panel ${role}`}>
      <span className="eyebrow">{role} portal</span>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <form
        className="stack-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(role, form.email, form.password);
        }}
      >
        <label>
          Email
          <input
            autoComplete="username"
            required
            type="email"
            value={form.email}
            onChange={(event) => onChange(role, "email", event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="current-password"
            minLength={6}
            required
            type="password"
            value={form.password}
            onChange={(event) => onChange(role, "password", event.target.value)}
          />
        </label>
        <button className="primary-button" disabled={busy} type="submit">
          {busy ? "Signing in..." : `Sign in as ${role}`}
        </button>
      </form>
      <p className="helper-copy">Demo credentials are prefilled for local development.</p>
    </article>
  );
}

function DoctorSignupCard({ form, busy, onChange, onSubmit }) {
  return (
    <article className="auth-panel signup">
      <span className="eyebrow">doctor signup</span>
      <h2>Create doctor account</h2>
      <p>Create a doctor account and sign in immediately.</p>
      <form
        className="stack-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit({
            full_name: form.full_name,
            email: form.email,
            password: form.password,
            specialization: form.specialization,
          });
        }}
      >
        <label>
          Full name
          <input
            required
            value={form.full_name}
            onChange={(event) => onChange("doctorSignup", "full_name", event.target.value)}
          />
        </label>
        <label>
          Specialization
          <input
            required
            value={form.specialization}
            onChange={(event) => onChange("doctorSignup", "specialization", event.target.value)}
          />
        </label>
        <label>
          Email
          <input
            autoComplete="username"
            required
            type="email"
            value={form.email}
            onChange={(event) => onChange("doctorSignup", "email", event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="new-password"
            minLength={6}
            required
            type="password"
            value={form.password}
            onChange={(event) => onChange("doctorSignup", "password", event.target.value)}
          />
        </label>
        <button className="primary-button" disabled={busy} type="submit">
          {busy ? "Creating account..." : "Create doctor account"}
        </button>
      </form>
      <p className="helper-copy">Use this if you are joining the platform as a doctor.</p>
    </article>
  );
}

function PatientSignupCard({ doctors, form, busy, onChange, onSubmit }) {
  void doctors;
  return (
    <article className="auth-panel signup">
      <span className="eyebrow">patient signup</span>
      <h2>Create patient account</h2>
      <p>Create your patient account first. You can choose your doctor right after you log in.</p>
      <form
        className="stack-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit({
            full_name: form.full_name,
            email: form.email,
            password: form.password,
          });
        }}
      >
        <label>
          Full name
          <input
            required
            value={form.full_name}
            onChange={(event) => onChange("patientSignup", "full_name", event.target.value)}
          />
        </label>
        <label>
          Email
          <input
            autoComplete="username"
            required
            type="email"
            value={form.email}
            onChange={(event) => onChange("patientSignup", "email", event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="new-password"
            minLength={6}
            required
            type="password"
            value={form.password}
            onChange={(event) => onChange("patientSignup", "password", event.target.value)}
          />
        </label>
        <button className="primary-button" disabled={busy} type="submit">
          {busy ? "Creating account..." : "Create patient account"}
        </button>
      </form>
      <p className="helper-copy">You will choose your doctor after signing in.</p>
    </article>
  );
}

export default function LoginPage({ busy, doctors, error, onLogin, onDoctorSignup, onPatientSignup }) {
  const [forms, setForms] = useState(initialForms);
  const [activeMode, setActiveMode] = useState("doctor");

  useEffect(() => {
    if (doctors.length > 0) {
      setForms((current) => ({
        ...current,
        patientSignup: {
          ...current.patientSignup,
          doctor_id: current.patientSignup.doctor_id || String(doctors[0].id),
        },
      }));
    }
  }, [doctors]);

  function updateField(role, field, value) {
    setForms((current) => ({
      ...current,
      [role]: role in current ? { ...current[role], [field]: value } : current[role],
    }));
  }

  const activeDoctorName = doctors[0]?.full_name ?? "your assigned doctor";

  return (
    <div className="auth-shell">
      <section className="auth-hero hero-card">
        <div className="hero-copy">
          <span className="eyebrow">Doctor and patient sign-in</span>
          <h1>Choose the right portal and sign in to Dr Care.</h1>
          <p>
            Doctors can review pending appointments, notifications, and prescriptions. Patients can view history, request appointments, and follow day-wise tablet guidance.
          </p>
        </div>
        <div className="hero-metrics auth-notes">
          <article className="metric-card">
            <span className="metric-accent" style={{ background: "#1f7a73" }} />
            <span className="metric-label">Doctor flow</span>
            <strong className="metric-value">Review</strong>
            <p className="support-copy">Approve appointments, check notifications, and assign prescriptions.</p>
          </article>
          <article className="metric-card">
            <span className="metric-accent" style={{ background: "#df8f67" }} />
            <span className="metric-label">Patient flow</span>
            <strong className="metric-value">Follow</strong>
            <p className="support-copy">Track visits, receive updates, and see medication day by day.</p>
          </article>
        </div>
      </section>

      {error ? <div className="banner error">{error}</div> : null}

      <section className="role-switch auth-mode-switch" aria-label="Choose sign-in flow">
        {Object.entries(authModes).map(([mode, config]) => (
          <button
            key={mode}
            className={`toggle-chip ${activeMode === mode ? "active" : ""}`}
            onClick={() => setActiveMode(mode)}
            type="button"
          >
            {config.label}
          </button>
        ))}
      </section>

      <section className="auth-split">
        {activeMode === "doctor" ? (
          <PortalCard
            role="doctor"
            title={authModes.doctor.title}
            subtitle={authModes.doctor.subtitle}
            form={forms.doctor}
            busy={busy}
            onChange={updateField}
            onSubmit={onLogin}
          />
        ) : null}
        {activeMode === "patient" ? (
          <PortalCard
            role="patient"
            title={authModes.patient.title}
            subtitle={authModes.patient.subtitle}
            form={forms.patient}
            busy={busy}
            onChange={updateField}
            onSubmit={onLogin}
          />
        ) : null}
        {activeMode === "doctorSignup" ? (
          <DoctorSignupCard
            form={forms.doctorSignup}
            busy={busy}
            onChange={updateField}
            onSubmit={onDoctorSignup}
          />
        ) : null}
        {activeMode === "patientSignup" ? (
          <PatientSignupCard
            doctors={doctors}
            form={forms.patientSignup}
            busy={busy}
            onChange={updateField}
            onSubmit={onPatientSignup}
          />
        ) : null}

        <aside className="auth-secondary">
          <article className={`auth-side-card ${activeMode}`}>
            <span className="eyebrow">{authModes[activeMode].eyebrow}</span>
            <h3>{authModes[activeMode].title}</h3>
            <p>{authModes[activeMode].subtitle}</p>
          </article>
          <article className="auth-side-card auth-side-list">
            <span className="eyebrow">Quick guide</span>
            <h3>Use the right entry point</h3>
            <ul className="auth-list">
              <li>Doctors sign in with the doctor portal to review appointments and prescribe medication.</li>
              <li>Patients sign in with the patient portal to view records and request appointments.</li>
              <li>Doctors and patients can both create an account from this page.</li>
              <li>New patients can create an account and get linked to {activeDoctorName}.</li>
            </ul>
          </article>
        </aside>
      </section>
    </div>
  );
}