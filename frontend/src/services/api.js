const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

async function request(path, options = {}) {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
    ...rest,
  });

  if (!response.ok) {
    let detail = "Request failed";
    try {
      const payload = await response.json();
      detail = payload.detail ?? detail;
    } catch {
      detail = await response.text();
    }
    throw new Error(detail || "Request failed");
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function login(payload) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function signupPatient(payload) {
  return request("/auth/signup/patient", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function signupDoctor(payload) {
  return request("/auth/signup/doctor", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function selectPatientDoctor(doctorId, token) {
  return request("/auth/patient/doctor", {
    method: "POST",
    body: JSON.stringify({ doctor_id: doctorId }),
    token,
  });
}

export function getDoctors() {
  return request("/auth/doctors");
}

export function getDoctorPatients(token) {
  return request("/auth/doctor/patients", { token });
}

export function getPatientHistory(patientId, token) {
  return request(`/history/patient/${patientId}`, { token });
}

export function getDailyMedicationPlan(patientId, onDate, token) {
  return request(`/prescriptions/patient/${patientId}/calendar?date=${onDate}`, { token });
}

export function getDoctorAppointments(doctorId, token, status = "pending") {
  return request(`/appointments/doctor/${doctorId}?status=${status}`, { token });
}

export function getNotifications(userId, token) {
  return request(`/notifications/user/${userId}`, { token });
}

export function createAppointment(payload, token) {
  return request("/appointments/", {
    method: "POST",
    body: JSON.stringify(payload),
    token,
  });
}

export function reviewAppointment(appointmentId, payload, token) {
  return request(`/appointments/${appointmentId}/decision`, {
    method: "POST",
    body: JSON.stringify(payload),
    token,
  });
}

export function createPrescription(payload, token) {
  return request("/prescriptions/", {
    method: "POST",
    body: JSON.stringify(payload),
    token,
  });
}

export function updatePrescription(prescriptionId, payload, token) {
  return request(`/prescriptions/${prescriptionId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
    token,
  });
}

export async function getAppSnapshot(session, selectedPatientId = null) {
  const { user, token } = session;
  const today = new Date().toISOString().slice(0, 10);
  if (user.role === "doctor") {
    const [patients, pendingAppointments, doctorNotifications] = await Promise.all([
      getDoctorPatients(token),
      getDoctorAppointments(user.id, token),
      getNotifications(user.id, token),
    ]);
    const effectivePatientId = selectedPatientId ?? null;
    const history = effectivePatientId ? await getPatientHistory(effectivePatientId, token) : null;

    return {
      patients,
      selectedPatientId: effectivePatientId,
      history,
      dailyPlan: null,
      pendingAppointments,
      doctorNotifications,
      patientNotifications: [],
      today,
    };
  }

  const [history, dailyPlan, patientNotifications] = await Promise.all([
    getPatientHistory(user.id, token),
    getDailyMedicationPlan(user.id, today, token),
    getNotifications(user.id, token),
  ]);

  return {
    patients: [],
    selectedPatientId: user.id,
    history,
    dailyPlan,
    pendingAppointments: [],
    doctorNotifications: [],
    patientNotifications,
    today,
  };
}
