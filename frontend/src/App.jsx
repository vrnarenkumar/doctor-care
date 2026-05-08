import { startTransition, useEffect, useState } from "react";

import AppShell from "./components/AppShell";
import LoginPage from "./components/LoginPage";
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import PatientDashboard from "./pages/patient/PatientDashboard";
import {
  createAppointment,
  createPrescription,
  getDoctors,
  getAppSnapshot,
  login,
  reviewAppointment,
  selectPatientDoctor,
  signupDoctor,
  signupPatient,
  updatePrescription,
} from "./services/api";

const accents = ["#1f7a73", "#df8f67", "#f1c76a", "#7cb8a5"];
const STORAGE_KEY = "dr-care-session";


function readStoredSession() {
  try {
    const rawSession = window.localStorage.getItem(STORAGE_KEY);
    return rawSession ? JSON.parse(rawSession) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState(() => readStoredSession());
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(Boolean(readStoredSession()));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadDoctors() {
    try {
      const doctors = await getDoctors();
      setDoctorOptions(doctors);
    } catch {
      // Leave the signup panel empty if the doctor list cannot be loaded.
    }
  }

  async function loadSnapshot(nextSession = session, patientId = selectedPatientId) {
    if (!nextSession) {
      setSnapshot(null);
      setLoading(false);
      return;
    }
    if (!snapshot) {
      setLoading(true);
    }
    setError("");
    try {
      const nextSnapshot = await getAppSnapshot(nextSession, patientId);
      startTransition(() => {
        setSnapshot(nextSnapshot);
        setLoading(false);
      });
      if (
        nextSession.user.role === "doctor" &&
        nextSnapshot.selectedPatientId &&
        nextSnapshot.selectedPatientId !== patientId
      ) {
        setSelectedPatientId(nextSnapshot.selectedPatientId);
      }
    } catch (requestError) {
      setError(requestError.message);
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDoctors();
  }, []);

  useEffect(() => {
    if (session) {
      loadSnapshot(session, selectedPatientId);
    } else {
      setSnapshot(null);
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session?.user.role === "doctor" && selectedPatientId) {
      loadSnapshot(session, selectedPatientId);
    }
  }, [selectedPatientId]);

  async function handleLogin(role, email, password) {
    setBusy(true);
    setError("");
    try {
      const response = await login({ role, email, password });
      const nextSession = { token: response.access_token, user: response.user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      setSnapshot(null);
      setSelectedPatientId(response.user.role === "patient" ? response.user.id : null);
      setSession(nextSession);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handlePatientSignup(payload) {
    setBusy(true);
    setError("");
    try {
      const response = await signupPatient(payload);
      const nextSession = { token: response.access_token, user: response.user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      setSnapshot(null);
      setSelectedPatientId(response.user.id);
      setSession(nextSession);
      await loadDoctors();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDoctorSignup(payload) {
    setBusy(true);
    setError("");
    try {
      const response = await signupDoctor(payload);
      const nextSession = { token: response.access_token, user: response.user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      setSnapshot(null);
      setSelectedPatientId(null);
      setSession(nextSession);
      await loadDoctors();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectPatientDoctor(doctorId) {
    if (!session || session.user.role !== "patient") {
      return;
    }

    setBusy(true);
    setError("");
    try {
      const updatedUser = await selectPatientDoctor(doctorId, session.token);
      const nextSession = { ...session, user: updatedUser };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      await loadSnapshot(nextSession, updatedUser.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setSelectedPatientId(null);
    setSnapshot(null);
    setError("");
    setLoading(false);
  }

  async function handleScheduleAppointment(payload) {
    if (!session) {
      return;
    }
    if (!session.user.primary_doctor_id) {
      setError("Select your doctor before requesting an appointment.");
      return;
    }
    setBusy(true);
    try {
      await createAppointment({
        ...payload,
        patient_id: session.user.id,
        doctor_id: session.user.primary_doctor_id,
      }, session.token);
      await loadSnapshot();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewAppointment(appointmentId, status) {
    if (!session) {
      return;
    }
    setBusy(true);
    try {
      await reviewAppointment(appointmentId, {
        doctor_id: session.user.id,
        status,
        review_notes: status === "approved" ? "Approved from dashboard." : "Declined from dashboard.",
      }, session.token);
      await loadSnapshot();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreatePrescription(payload) {
    if (!session || !selectedPatientId) {
      return;
    }
    setBusy(true);
    try {
      await createPrescription({
        ...payload,
        patient_id: selectedPatientId,
        doctor_id: session.user.id,
      }, session.token);
      await loadSnapshot(session, selectedPatientId);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdatePrescription(prescriptionId, payload) {
    if (!session || !selectedPatientId) {
      return;
    }
    setBusy(true);
    try {
      await updatePrescription(
        prescriptionId,
        {
          ...payload,
          patient_id: selectedPatientId,
          doctor_id: session.user.id,
        },
        session.token
      );
      await loadSnapshot(session, selectedPatientId);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <LoginPage
        busy={busy}
        doctors={doctorOptions}
        error={error}
        onLogin={handleLogin}
        onDoctorSignup={handleDoctorSignup}
        onPatientSignup={handlePatientSignup}
      />
    );
  }

  const metrics = snapshot
    ? session.user.role === "doctor"
      ? [
          { label: "Pending approvals", value: snapshot.pendingAppointments.length, accent: accents[0] },
          { label: "Doctor notifications", value: snapshot.doctorNotifications.length, accent: accents[1] },
          { label: "Assigned patients", value: snapshot.patients.length, accent: accents[2] },
          { label: "History entries", value: snapshot.history ? snapshot.history.entries.length : 0, accent: accents[3] },
        ]
      : [
          { label: "Appointments", value: snapshot.history.appointments.length, accent: accents[0] },
          { label: "Updates", value: snapshot.patientNotifications.length, accent: accents[1] },
          { label: "Today’s tablets", value: snapshot.dailyPlan.items.length, accent: accents[2] },
          { label: "Lab reports", value: snapshot.history.lab_reports.length, accent: accents[3] },
        ]
    : [
        { label: "Loading", value: "--", accent: accents[0] },
        { label: "Loading", value: "--", accent: accents[1] },
        { label: "Loading", value: "--", accent: accents[2] },
        { label: "Loading", value: "--", accent: accents[3] },
      ];

  return (
    <AppShell
      activeRole={session.user.role}
      currentUser={session.user}
      onLogout={handleLogout}
      loading={loading}
      error={error}
      metrics={metrics}
    >
      {snapshot && session.user.role === "doctor" ? (
        <DoctorDashboard
          history={snapshot.history}
          patients={snapshot.patients}
          selectedPatientId={selectedPatientId}
          notifications={snapshot.doctorNotifications}
          pendingAppointments={snapshot.pendingAppointments}
          busy={busy}
          onSelectPatient={setSelectedPatientId}
          onReviewAppointment={handleReviewAppointment}
          onCreatePrescription={handleCreatePrescription}
          onUpdatePrescription={handleUpdatePrescription}
        />
      ) : null}
      {snapshot && session.user.role === "patient" ? (
        <PatientDashboard
          currentDoctorId={session.user.primary_doctor_id}
          doctors={doctorOptions}
          history={snapshot.history}
          dailyPlan={snapshot.dailyPlan}
          notifications={snapshot.patientNotifications}
          busy={busy}
          onSelectDoctor={handleSelectPatientDoctor}
          onScheduleAppointment={handleScheduleAppointment}
        />
      ) : null}
    </AppShell>
  );
}
