import { useEffect, useState } from "react";

import SectionCard from "../../components/SectionCard";
import StatusPill from "../../components/StatusPill";

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function PatientDashboard({
  currentDoctorId,
  doctors,
  history,
  dailyPlan,
  notifications,
  busy,
  onSelectDoctor,
  onScheduleAppointment,
}) {
  const [formState, setFormState] = useState({
    requestedTime: "",
    reason: "",
  });
  const [selectedDoctorId, setSelectedDoctorId] = useState(currentDoctorId ? String(currentDoctorId) : "");

  useEffect(() => {
    setSelectedDoctorId(currentDoctorId ? String(currentDoctorId) : "");
  }, [currentDoctorId]);

  async function handleDoctorSubmit(event) {
    event.preventDefault();
    if (!selectedDoctorId) {
      return;
    }
    await onSelectDoctor(Number(selectedDoctorId));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await onScheduleAppointment({
      requested_time: new Date(formState.requestedTime).toISOString(),
      reason: formState.reason,
    });
    setFormState({ requestedTime: "", reason: "" });
  }

  return (
    <>
      <SectionCard
        title="Book an appointment"
        subtitle="Requests go straight to your doctor for approval."
        className="span-5"
      >
        <form className="stack-form" onSubmit={handleDoctorSubmit}>
          <label className="select-label">
            Assigned doctor
            <select
              required
              value={selectedDoctorId}
              onChange={(event) => setSelectedDoctorId(event.target.value)}
            >
              <option value="">Select a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.full_name}
                </option>
              ))}
            </select>
          </label>
          <button className="ghost-button" disabled={busy || !selectedDoctorId} type="submit">
            {busy ? "Saving doctor..." : "Save doctor"}
          </button>
        </form>
        <form className="stack-form" onSubmit={handleSubmit}>
          <label>
            Preferred time
            <input
              required
              type="datetime-local"
              value={formState.requestedTime}
              onChange={(event) => setFormState((current) => ({ ...current, requestedTime: event.target.value }))}
            />
          </label>
          <label>
            Reason for visit
            <textarea
              required
              minLength={5}
              rows={4}
              placeholder="Describe the concern or follow-up reason."
              value={formState.reason}
              onChange={(event) => setFormState((current) => ({ ...current, reason: event.target.value }))}
            />
          </label>
          <button className="primary-button" disabled={busy || !currentDoctorId} type="submit">
            {busy ? "Submitting..." : currentDoctorId ? "Request appointment" : "Select a doctor first"}
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Today’s tablets"
        subtitle="Day-wise medication guidance from the doctor."
        className="span-3"
      >
        <div className="list-grid compact">
          {dailyPlan.items.length === 0 ? <p className="empty-copy">No tablets scheduled for today.</p> : null}
          {dailyPlan.items.map((item) => (
            <article className="medication-card" key={`${item.medication_name}-${item.time_slot}`}>
              <span className="mini-label">{item.time_slot}</span>
              <strong>{item.medication_name}</strong>
              <span>{item.dosage}</span>
              <p>{item.instruction}</p>
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Recent history"
        subtitle="Clinical notes and diagnoses from recent visits."
        className="span-5"
      >
        <div className="timeline-list">
          {history.entries.map((entry) => (
            <article className="timeline-item" key={entry.id}>
              <div>
                <span className="mini-label">{entry.entry_type}</span>
                <h3>{entry.title}</h3>
                <p>{entry.details}</p>
              </div>
              <span className="timestamp">{formatDate(entry.occurred_on)}</span>
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Allergies and files" subtitle="Critical reference items for care" className="span-3">
        <div className="list-stack">
          {history.allergies.map((allergy) => (
            <article className="detail-row" key={allergy.id}>
              <div>
                <strong>{allergy.allergen}</strong>
                <p>{allergy.reaction}</p>
              </div>
              <StatusPill status={allergy.severity} />
            </article>
          ))}
          {history.lab_reports.map((report) => (
            <article className="detail-row" key={report.id}>
              <div>
                <strong>{report.file_name}</strong>
                <p>{report.notes || "Lab report uploaded"}</p>
              </div>
              <span className="timestamp">{formatDate(report.uploaded_at)}</span>
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Appointments" subtitle="Your booking history" className="span-4">
        <div className="list-stack">
          {history.appointments.map((appointment) => (
            <article className="detail-row" key={appointment.id}>
              <div>
                <strong>{formatDate(appointment.requested_time)}</strong>
                <p>{appointment.reason}</p>
              </div>
              <StatusPill status={appointment.status} />
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Prescription history" subtitle="Read-only timeline of doctor instructions and changes" className="span-4">
        <div className="list-stack">
          {history.prescriptions.length === 0 ? <p className="empty-copy">No prescriptions have been shared yet.</p> : null}
          {history.prescriptions.map((prescription) => (
            <article className="detail-row" key={prescription.id}>
              <div>
                <strong>{prescription.items.map((item) => `${item.medication_name} (${item.dosage})`).join(", ")}</strong>
                <p>{prescription.notes || "No additional notes."}</p>
              </div>
              <span className="timestamp">{formatDate(prescription.created_at)}</span>
            </article>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Updates" subtitle="Notifications sent to your account" className="span-4">
        <div className="notification-list">
          {notifications.map((notification) => (
            <article className="notification-card" key={notification.id}>
              <div>
                <strong>{notification.title}</strong>
                <p>{notification.message}</p>
              </div>
              <StatusPill status={notification.is_read ? "read" : "new"} />
            </article>
          ))}
        </div>
      </SectionCard>
    </>
  );
}
