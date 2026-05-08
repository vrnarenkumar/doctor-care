import { useEffect, useMemo, useRef, useState } from "react";

import SectionCard from "../../components/SectionCard";
import StatusPill from "../../components/StatusPill";

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function parseScheduleLines(scheduleText) {
  return scheduleText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [dayOffset, timeSlot, instruction] = line.split("|").map((item) => item.trim());
      if (!dayOffset || !timeSlot || !instruction) {
        throw new Error("Schedule lines must use dayOffset|timeSlot|instruction format.");
      }
      return {
        day_offset: Number(dayOffset),
        time_slot: timeSlot,
        instruction,
      };
    });
}

function createDefaultFormState() {
  return {
    notes: "Take after meals. Review after 1 week.",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    medicationName: "Azithromycin",
    dosage: "500 mg",
    instructions: "Take with water.",
    frequencyPerDay: 1,
    scheduleText: "0|Morning|Take one tablet after breakfast\n1|Morning|Take one tablet after breakfast\n2|Morning|Take one tablet after breakfast",
  };
}

function prescriptionToFormState(prescription) {
  const firstItem = prescription.items[0];
  return {
    notes: prescription.notes ?? "",
    startDate: prescription.start_date,
    endDate: prescription.end_date,
    medicationName: firstItem?.medication_name ?? "",
    dosage: firstItem?.dosage ?? "",
    instructions: firstItem?.instructions ?? "",
    frequencyPerDay: firstItem?.frequency_per_day ?? 1,
    scheduleText: (firstItem?.schedule_rules ?? [])
      .map((rule) => `${rule.day_offset}|${rule.time_slot}|${rule.instruction}`)
      .join("\n"),
  };
}

export default function DoctorDashboard({
  history,
  patients,
  selectedPatientId,
  notifications,
  pendingAppointments,
  busy,
  onSelectPatient,
  onReviewAppointment,
  onCreatePrescription,
  onUpdatePrescription,
}) {
  const [formState, setFormState] = useState(createDefaultFormState);
  const [formError, setFormError] = useState("");
  const [editingPrescriptionId, setEditingPrescriptionId] = useState(null);
  const [viewedPatientId, setViewedPatientId] = useState(null);
  const snapshotRef = useRef(null);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications]
  );
  const patientNameById = useMemo(
    () => Object.fromEntries(patients.map((patient) => [patient.id, patient.full_name])),
    [patients]
  );
  const hasActivePatient = Boolean(selectedPatientId && history);
  const hasAcceptedAppointment = Boolean(
    history?.appointments.some((appointment) => appointment.status === "approved")
  );

  useEffect(() => {
    setEditingPrescriptionId(null);
    setFormError("");
    setFormState(createDefaultFormState());
  }, [selectedPatientId]);

  useEffect(() => {
    if (history && viewedPatientId === selectedPatientId) {
      requestAnimationFrame(() => {
        snapshotRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [history, selectedPatientId, viewedPatientId]);

  useEffect(() => {
    if (!hasActivePatient) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onSelectPatient(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasActivePatient, onSelectPatient]);

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setFormError("");
      const scheduleRules = parseScheduleLines(formState.scheduleText);
      const payload = {
        notes: formState.notes,
        start_date: formState.startDate,
        end_date: formState.endDate,
        items: [
          {
            medication_name: formState.medicationName,
            dosage: formState.dosage,
            instructions: formState.instructions,
            frequency_per_day: Number(formState.frequencyPerDay),
            schedule_rules: scheduleRules,
          },
        ],
      };
      if (editingPrescriptionId) {
        await onUpdatePrescription(editingPrescriptionId, payload);
      } else {
        await onCreatePrescription(payload);
      }
      setEditingPrescriptionId(null);
      setFormState(createDefaultFormState());
    } catch (error) {
      setFormError(error.message);
    }
  }

  function handleViewPatient(patientId) {
    setViewedPatientId(patientId);
    onSelectPatient(patientId);
  }

  function handleEditPrescription(prescription) {
    setEditingPrescriptionId(prescription.id);
    setFormError("");
    setFormState(prescriptionToFormState(prescription));
    requestAnimationFrame(() => {
      snapshotRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handleCloseOverlay() {
    setViewedPatientId(null);
    setEditingPrescriptionId(null);
    setFormError("");
    onSelectPatient(null);
  }

  return (
    <>
      <SectionCard
        title="Doctor notifications"
        subtitle={`${unreadCount} unread items need attention.`}
        className="span-4"
      >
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

      <SectionCard title="Pending appointments" subtitle="Review new patient requests" className="span-4">
        <div className="list-stack">
          {pendingAppointments.length === 0 ? <p className="empty-copy">No appointments are waiting for review.</p> : null}
          {pendingAppointments.map((appointment) => (
            <article className="detail-row elevated appointment-row" key={appointment.id}>
              <div className="appointment-main">
                <div className="appointment-primary-line">
                  <span className="mini-label">{patientNameById[appointment.patient_id] ?? "Patient"}</span>
                  <strong>{formatDate(appointment.requested_time)}</strong>
                </div>
                <p>{appointment.reason}</p>
              </div>
              <div className="button-row appointment-actions">
                <button
                  className="toggle-chip"
                  disabled={busy}
                  onClick={() => handleViewPatient(appointment.patient_id)}
                  type="button"
                >
                  View
                </button>
                <button
                  className="ghost-button"
                  disabled={busy}
                  onClick={() => onReviewAppointment(appointment.id, "rejected")}
                  type="button"
                >
                  Reject
                </button>
                <button
                  className="primary-button"
                  disabled={busy}
                  onClick={() => onReviewAppointment(appointment.id, "approved")}
                  type="button"
                >
                  Approve
                </button>
              </div>
            </article>
          ))}
        </div>
      </SectionCard>

      {hasActivePatient ? (
        <div className="overlay-shell" role="dialog" aria-modal="true" aria-label="Patient details">
          <button className="overlay-backdrop" aria-label="Close patient details" onClick={handleCloseOverlay} type="button" />
          <div className="overlay-panel">
            <div className="overlay-header">
              <div>
                <span className="eyebrow">Patient review</span>
                <h2>{history ? history.patient.full_name : "Patient details"}</h2>
              </div>
              <button className="ghost-button" onClick={handleCloseOverlay} type="button">
                Close
              </button>
            </div>

            <div className="overlay-grid" ref={snapshotRef}>
              <SectionCard title="Patient snapshot" subtitle={history ? history.patient.full_name : "No patient assigned yet"} className={viewedPatientId === selectedPatientId ? "snapshot-focus" : ""}>
                <div className="patient-picker-row">
                  <label className="select-label">
                    Current patient
                    <select value={selectedPatientId ?? ""} onChange={(event) => onSelectPatient(Number(event.target.value))}>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.full_name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {history ? (
                  <>
                    <div className="summary-grid">
                      <article className="summary-panel">
                        <span className="mini-label">Allergies</span>
                        <strong>{history.allergies.length}</strong>
                      </article>
                      <article className="summary-panel">
                        <span className="mini-label">Prescriptions</span>
                        <strong>{history.prescriptions.length}</strong>
                      </article>
                      <article className="summary-panel">
                        <span className="mini-label">History entries</span>
                        <strong>{history.entries.length}</strong>
                      </article>
                    </div>
                    <div className="timeline-list compact-list">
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
                    <div className="list-stack section-block">
                      <h3 className="subsection-title">Visit history</h3>
                      {history.appointments.length === 0 ? <p className="empty-copy">No recorded visits yet.</p> : null}
                      {history.appointments.slice(0, 5).map((appointment) => (
                        <article className="detail-row" key={appointment.id}>
                          <div>
                            <strong>{formatDate(appointment.requested_time)}</strong>
                            <p>{appointment.reason}</p>
                          </div>
                          <StatusPill status={appointment.status} />
                        </article>
                      ))}
                    </div>
                    <div className="list-stack section-block">
                      <h3 className="subsection-title">Prescriptions</h3>
                      {history.prescriptions.length === 0 ? <p className="empty-copy">No prescriptions have been recorded yet.</p> : null}
                      {history.prescriptions.slice(0, 5).map((prescription) => (
                        <article className="detail-row" key={prescription.id}>
                          <div>
                            <strong>{formatDate(prescription.created_at)}</strong>
                            <p>
                              {prescription.items.map((item) => `${item.medication_name} (${item.dosage})`).join(", ")}
                            </p>
                          </div>
                          <span className="timestamp">
                            {prescription.start_date} to {prescription.end_date}
                          </span>
                        </article>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="empty-copy">No patient is assigned to this doctor yet.</p>
                )}
              </SectionCard>

              <SectionCard
                title={history ? `Prescriptions for ${history.patient.full_name}` : "Prescriptions"}
                subtitle={
                  hasAcceptedAppointment
                    ? "Create or edit patient prescriptions after an approved appointment."
                    : "Prescriptions unlock only after an appointment has been approved."
                }
              >
                {history ? (
                  <div className="list-stack section-block">
                    <h3 className="subsection-title">Existing prescriptions</h3>
                    {history.prescriptions.length === 0 ? <p className="empty-copy">No prescriptions have been recorded yet.</p> : null}
                    {history.prescriptions.map((prescription) => (
                      <article className="detail-row" key={prescription.id}>
                        <div>
                          <strong>{prescription.items.map((item) => `${item.medication_name} (${item.dosage})`).join(", ")}</strong>
                          <p>{prescription.notes || "No additional prescription notes."}</p>
                        </div>
                        <div className="button-row">
                          <span className="timestamp">{prescription.start_date} to {prescription.end_date}</span>
                          <button
                            className="toggle-chip"
                            disabled={busy || !hasAcceptedAppointment}
                            onClick={() => handleEditPrescription(prescription)}
                            type="button"
                          >
                            Edit
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
                <form className="stack-form two-column" onSubmit={handleSubmit}>
                  <label>
                    Prescription notes
                    <textarea
                      rows={3}
                      value={formState.notes}
                      onChange={(event) => setFormState((current) => ({ ...current, notes: event.target.value }))}
                    />
                  </label>
                  <label>
                    Medication
                    <input
                      required
                      value={formState.medicationName}
                      onChange={(event) => setFormState((current) => ({ ...current, medicationName: event.target.value }))}
                    />
                  </label>
                  <label>
                    Dosage
                    <input
                      required
                      value={formState.dosage}
                      onChange={(event) => setFormState((current) => ({ ...current, dosage: event.target.value }))}
                    />
                  </label>
                  <label>
                    Frequency per day
                    <input
                      min="1"
                      max="6"
                      required
                      type="number"
                      value={formState.frequencyPerDay}
                      onChange={(event) => setFormState((current) => ({ ...current, frequencyPerDay: event.target.value }))}
                    />
                  </label>
                  <label>
                    Start date
                    <input
                      required
                      type="date"
                      value={formState.startDate}
                      onChange={(event) => setFormState((current) => ({ ...current, startDate: event.target.value }))}
                    />
                  </label>
                  <label>
                    End date
                    <input
                      required
                      type="date"
                      value={formState.endDate}
                      onChange={(event) => setFormState((current) => ({ ...current, endDate: event.target.value }))}
                    />
                  </label>
                  <label className="full-span">
                    General instructions
                    <textarea
                      rows={3}
                      value={formState.instructions}
                      onChange={(event) => setFormState((current) => ({ ...current, instructions: event.target.value }))}
                    />
                  </label>
                  <label className="full-span">
                    Schedule lines
                    <textarea
                      rows={6}
                      value={formState.scheduleText}
                      onChange={(event) => setFormState((current) => ({ ...current, scheduleText: event.target.value }))}
                    />
                  </label>
                  <p className="helper-copy full-span">Use one line per dose in the format dayOffset|timeSlot|instruction.</p>
                  {!hasAcceptedAppointment ? (
                    <p className="inline-error full-span">Approve at least one appointment for this patient before creating or editing prescriptions.</p>
                  ) : null}
                  {formError ? <p className="inline-error full-span">{formError}</p> : null}
                  <div className="full-span button-row">
                    <button className="primary-button" disabled={busy || !history || !hasAcceptedAppointment} type="submit">
                      {busy ? "Saving..." : editingPrescriptionId ? "Update prescription" : "Save prescription"}
                    </button>
                    {editingPrescriptionId ? (
                      <button
                        className="ghost-button"
                        disabled={busy}
                        onClick={() => {
                          setEditingPrescriptionId(null);
                          setFormError("");
                          setFormState(createDefaultFormState());
                        }}
                        type="button"
                      >
                        Cancel edit
                      </button>
                    ) : null}
                  </div>
                </form>
              </SectionCard>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
