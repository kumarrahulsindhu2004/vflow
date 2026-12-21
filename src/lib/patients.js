

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"]

export const CONDITIONS = [
  ["diabetes", "Diabetes"],
  ["bp", "BP"],
  ["asthma", "Asthma"],
  ["heart", "Heart disease"],
  ["thyroid", "Thyroid"],
  ["kidney", "Kidney issues"],
  ["other", "Other"],
]

export function emptyPatient() {
  return {
    name: "",
    phone: "",
    email: "",
    address: "",
    age: "",
    gender: "",
    blood_group: "",
    known_conditions: [],
    condition_other: "",
    emergency_name: "",
    emergency_phone: "",
    source: "admin",
  }
}

export function conditionLabel(id) {
  if (id === "none") return "None"
  return CONDITIONS.find(([key]) => key === id)?.[1] || id
}

export function conditionText(row) {
  const list = row?.known_conditions || []
  if (!list.length) return "—"
  if (list.includes("none")) return "None"
  return list.map((id) => {
    if (id === "other") return row.condition_other ? `Other: ${row.condition_other}` : "Other"
    return conditionLabel(id)
  }).join(", ")
}

export function patientPayload(values) {
  const conditions = (values.known_conditions || []).filter(Boolean)
  return {
    name: values.name?.trim() || "Unnamed patient",
    phone: values.phone,
    email: values.email,
    address: values.address,
    age: values.age === "" || values.age == null ? "" : Number(values.age),
    gender: values.gender,
    blood_group: values.blood_group,
    known_conditions: conditions,
    condition_other: conditions.includes("other") ? (values.condition_other || "") : "",
    emergency_name: values.emergency_name,
    emergency_phone: values.emergency_phone,
    source: values.source,
    status: values.status || "active",
  }
}

export function patientFromRecord(row) {
  return {
    name: row.name || "",
    phone: row.phone || "",
    email: row.email || "",
    address: row.address || "",
    age: row.age ?? "",
    gender: row.gender || "",
    blood_group: row.blood_group || "",
    known_conditions: row.known_conditions || [],
    condition_other: row.condition_other || "",
    emergency_name: row.emergency_name || "",
    emergency_phone: row.emergency_phone || "",
    source: row.source || "admin",
    status: row.status,
  }
}
