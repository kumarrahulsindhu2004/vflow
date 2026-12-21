import { toIndiaInput } from "./format.js"
import { emptyPatient, patientFromRecord, patientPayload } from "./patients.js"
import { doctorsAtBranch } from "./schedule.js"

export function hintFor(field) {
  if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return ""
  if (field.disabled || field.readOnly || field.type === "hidden" || field.type === "radio" || field.type === "checkbox") return ""
  const value = String(field.value || "").trim()
  if (field.type === "email" && value && !field.checkValidity()) return "Enter an email like name@clinic.com."
  return ""
}

export const titles = {
  branch: "New branch",
  category: "New service",
  users: "New team member",
  customer: "New patient",
  leave_management: "New leave or availability",
  appointment: "New appointment",
  payment: "New payment",
}

export function fromRecord(kind, row) {
  if (kind === "branch") return { name: row.name || "", address: row.address || "", city: row.city || "", phone: row.phone || "", status: row.status }
  if (kind === "category") return { name: row.name, type: row.type, duration_minutes: row.duration_minutes, price: row.price, status: row.status }
  if (kind === "users") return { name: row.name, email: row.email, phone: row.phone || "", user_type: row.user_type, designation: row.designation || "", category_id: row.category_id || "", status: row.status }
  if (kind === "customer") return patientFromRecord(row)
  if (kind === "leave_management") {
    return {
      user_id: row.user_id,
      branch_id: row.branch_id || "",
      entry_type: row.entry_type,
      day_of_week: row.day_of_week || "monday",
      start_time: row.start_time || "10:00",
      end_time: row.end_time || "18:00",
      leave_type: row.leave_type || "casual",
      start_date: String(row.start_date || "2026-12-20").slice(0, 10),
      end_date: String(row.end_date || "2026-12-20").slice(0, 10),
      reason: row.reason || "",
      status: row.status,
    }
  }
  if (kind === "appointment") {
    return {
      branch_id: row.branch_id || "",
      customer_id: row.customer_id,
      category_id: row.category_id,
      user_id: row.user_id,
      status: row.status,
      start_local: toIndiaInput(row.start_time),
      booking_source: row.booking_source,
      notes: row.notes || "",
      follow_up: !!row.follow_up,
      customer_mode: "existing",
      new_name: "",
      new_phone: "",
      new_email: "",
      amount: row.follow_up ? 0 : row.price,
      method: "upi",
      pay_status: "pending",
      reference_no: "",
    }
  }
  return {
    appointment_id: row.appointment_id,
    amount: row.amount,
    method: row.method,
    status: row.status,
    reference_no: row.reference_no || "",
  }
}

export function defaults(kind, scope) {
  if (kind === "branch") return { name: "", address: "", city: "", phone: "" }
  if (kind === "category") return { name: "", type: "speciality", duration_minutes: 30, price: 500 }
  if (kind === "users") return { name: "", email: "", phone: "", user_type: "doctor", designation: "Doctor", category_id: "" }
  if (kind === "customer") return emptyPatient()
  if (kind === "leave_management") {
    const person = scope.users.find((row) => row.user_type !== "admin")
    return { user_id: person?._id || "", branch_id: scope.branch[0]?._id || "", entry_type: "availability", day_of_week: "monday", start_time: "10:00", end_time: "18:00", leave_type: "casual", start_date: "2026-12-20", end_date: "2026-12-20", reason: "" }
  }
  if (kind === "appointment") {
    const branchId = scope.branch[0]?._id || ""
    const doctor = doctorsAtBranch(scope, branchId)[0]
    const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
    return { branch_id: branchId, customer_mode: "existing", customer_id: scope.customer[0]?._id || "", new_name: "", new_phone: "", new_email: "", category_id: category?._id || "", user_id: doctor?._id || "", start_local: "", booking_source: "admin", notes: "", follow_up: false, amount: category?.price || 0, method: "upi", pay_status: "pending", reference_no: "" }
  }
  const appointment = scope.appointment[0]
  return { appointment_id: appointment?._id || "", amount: appointment?.price || 0, method: "upi", status: "paid", reference_no: "" }
}

export function build(kind, values, scope) {
  if (kind === "branch") {
    return { name: values.name?.trim() || "Unnamed branch", address: values.address, city: values.city, phone: values.phone, status: values.status || "active" }
  }
  if (kind === "category") {
    return { name: values.name?.trim() || "Unnamed service", type: values.type, duration_minutes: Number(values.duration_minutes), price: Number(values.price), status: values.status || "active" }
  }
  if (kind === "users") {
    return {
      name: values.name?.trim() || "Unnamed team member",
      email: values.email,
      phone: values.phone,
      user_type: values.user_type,
      designation: values.designation,
      category_id: values.category_id ? Number(values.category_id) : undefined,
      status: values.status || "active",
    }
  }
  if (kind === "customer") {
    return patientPayload(values)
  }
  if (kind === "leave_management") {
    const base = { user_id: Number(values.user_id), entry_type: values.entry_type, is_half_day: false }
    if (values.entry_type === "availability") {
      return { ...base, branch_id: Number(values.branch_id), day_of_week: values.day_of_week, start_time: values.start_time, end_time: values.end_time, status: values.status || "active" }
    }
    return { ...base, leave_type: values.leave_type, start_date: values.start_date, end_date: values.end_date, reason: values.reason, status: values.status || "pending" }
  }
  if (kind === "appointment") {
    const category = scope.category.find((row) => row._id === Number(values.category_id))
    const start = values.start_local ? new Date(values.start_local) : null
    const valid = start && !Number.isNaN(start.getTime())
    const end = valid ? new Date(start.getTime() + (category?.duration_minutes || 30) * 60000) : null
    return {
      branch_id: Number(values.branch_id) || undefined,
      customer_id: Number(values.customer_id) || undefined,
      user_id: Number(values.user_id) || undefined,
      category_id: Number(values.category_id) || undefined,
      start_time: valid ? start.toISOString() : undefined,
      end_time: end ? end.toISOString() : undefined,
      duration_minutes: category?.duration_minutes || 30,
      price: values.follow_up ? 0 : (category?.price || 0),
      follow_up: !!values.follow_up,
      status: values.status || "confirmed",
      booking_source: values.booking_source,
      notes: values.notes,
    }
  }
  const appointment = scope.appointment.find((row) => row._id === Number(values.appointment_id))
  return {
    customer_id: appointment?.customer_id,
    appointment_id: Number(values.appointment_id),
    amount: Number(values.amount),
    method: values.method,
    status: values.status,
    reference_no: values.reference_no,
    paid_at: values.status === "paid" ? new Date().toISOString() : undefined,
  }
}
