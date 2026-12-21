import { useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { FiCheck } from "react-icons/fi"
import { AvailabilityField } from "../components/Availability.jsx"
import ConditionField from "../components/ConditionField.jsx"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import { useToast } from "../components/Toast.jsx"
import { indiaDate, inr } from "../lib/format.js"
import { BLOOD_GROUPS, emptyPatient, patientPayload } from "../lib/patients.js"
import { build, defaults, fromRecord, hintFor, titles } from "../lib/records.js"
import { categoriesForDoctor, doctorsAtBranch, leaveBack } from "../lib/schedule.js"
import { blank, firstProblem, focusField, isEmail, isPhone } from "../lib/validate.js"

export function EditRecord({ collection, kind, scope, business, onUpdate, back, lockUserId, lockLeave }) {
  const { id } = useParams()
  const row = scope[collection]?.find((item) => String(item._id) === String(id))
  if (!row) return <div className="page"><EmptyState title="Not found" text="That record is not on this business." to={back} label="Go back" /></div>
  return (
    <RecordForm
      kind={kind}
      initial={row}
      scope={scope}
      business={business}
      back={back}
      lockUserId={lockUserId}
      lockLeave={lockLeave}
      onSave={(_, record) => onUpdate(collection, row._id, record)}
    />
  )
}

const crumbSections = {
  branch: "Branches",
  category: "Services",
  users: "Team",
  customer: "Patients",
  leave_management: "Availability",
  appointment: "Appointments",
  payment: "Payments",
}

const editTitles = {
  branch: "Edit branch",
  category: "Edit service",
  users: "Edit team member",
  customer: "Edit patient",
  leave_management: "Edit entry",
  appointment: "Edit appointment",
  payment: "Edit payment",
}

const SOURCES = [["admin", "Front desk"], ["whatsapp", "WhatsApp"], ["call", "Phone call"], ["website", "Website"]]
const METHODS = [["upi", "UPI"], ["cash", "Cash"], ["card", "Card"]]
const PAY_STATES = [["pending", "Pending"], ["paid", "Paid"], ["failed", "Failed"], ["refunded", "Refunded"]]
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
const LEAVE_TYPES = ["casual", "sick", "annual", "unpaid"]
const cap = (text) => String(text || "").replace(/^./, (letter) => letter.toUpperCase())

function problemsFor(kind, values) {
  if (kind === "branch") return [[!blank(values.phone) && !isPhone(values.phone), "phone", "Phone number should have 10 to 13 digits"]]
  if (kind === "category") {
    return [
      [!(Number(values.duration_minutes) >= 5), "duration_minutes", "Length must be at least 5 minutes"],
      [values.price !== "" && Number(values.price) < 0, "price", "Enter a price of 0 or more"],
    ]
  }
  if (kind === "users") {
    return [
      [!blank(values.email) && !isEmail(values.email), "email", "Enter an email like name@example.com"],
      [!blank(values.phone) && !isPhone(values.phone), "phone", "Phone number should have 10 to 13 digits"],
    ]
  }
  if (kind === "customer") {
    return [
      [!blank(values.phone) && !isPhone(values.phone), "phone", "Phone number should have 10 to 13 digits"],
      [!blank(values.email) && !isEmail(values.email), "email", "Enter an email like name@example.com"],
      [values.age !== "" && values.age != null && (Number(values.age) < 0 || Number(values.age) > 120), "age", "Age must be between 0 and 120"],
      [!blank(values.emergency_phone) && !isPhone(values.emergency_phone), "emergency_phone", "Emergency phone should have 10 to 13 digits"],
    ]
  }
  if (kind === "leave_management") {
    if (values.entry_type === "availability") {
      return [
        [!values.user_id, "user_id", "Choose a person"],
        [!values.branch_id, "branch_id", "Choose a branch"],
        [!values.start_time || !values.end_time || values.end_time <= values.start_time, "end_time", "End time must be after the start time"],
      ]
    }
    return [
      [!values.user_id, "user_id", "Choose a person"],
      [!values.start_date, "start_date", "Choose the first day of leave"],
      [!values.end_date || values.end_date < values.start_date, "end_date", "The last day cannot be before the first day"],
    ]
  }
  if (kind === "appointment") {
    const newPatient = values.customer_mode === "new"
    return [
      [!values.branch_id, "branch_id", "Choose a branch"],
      [!values.user_id, "user_id", "Choose a doctor"],
      [!values.category_id, "category_id", "This doctor has no service yet"],
      [!newPatient && !values.customer_id, "customer_id", "Choose a patient"],
      [newPatient && !blank(values.new_phone) && !isPhone(values.new_phone), "new_phone", "Phone number should have 10 to 13 digits"],
      [newPatient && !blank(values.new_email) && !isEmail(values.new_email), "new_email", "Enter an email like name@example.com"],
      [!values.start_local, "start_local", "Pick a date and time"],
    ]
  }
  return [
    [!values.appointment_id, "appointment_id", "Choose the appointment"],
    [!(Number(values.amount) > 0), "amount", "Amount must be more than 0"],
  ]
}

export function RecordForm({ kind, scope, onSave, onSaveVisit, onSaveCustomerVisit, back, initial, lockUserId, lockLeave }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const [hint, setHint] = useState("")
  const [invalid, setInvalid] = useState("")
  const [values, setValues] = useState(() => {
    if (initial) return fromRecord(kind, initial)
    const base = defaults(kind, scope)
    if (kind !== "leave_management") return base
    return {
      ...base,
      user_id: lockUserId || params.get("user") || base.user_id,
      branch_id: params.get("branch") || base.branch_id,
      entry_type: lockLeave ? "leave" : (params.get("type") === "leave" ? "leave" : (params.get("type") === "availability" ? "availability" : base.entry_type)),
    }
  })
  const exit = kind === "leave_management" ? leaveBack(values) : back
  const title = initial ? editTitles[kind] : (kind === "leave_management" ? (values.entry_type === "leave" ? "New leave" : "New working hours") : titles[kind])

  function patch(next) {
    setValues((current) => ({ ...current, ...next }))
  }

  const set = (key) => (event) => {
    if (invalid === key) setInvalid("")
    patch({ [key]: event.target.value })
  }

  const bad = (key) => (invalid === key ? true : undefined)

  function submit(event) {
    event.preventDefault()
    const problem = firstProblem(problemsFor(kind, values))
    if (problem) {
      setInvalid(problem.field)
      toast(problem.message, { tone: "error" })
      focusField(problem.field)
      return
    }
    if (initial) {
      onSave(kind, build(kind, values, scope))
      navigate(exit)
      return
    }
    if (kind === "appointment") {
      const category = scope.category.find((row) => row._id === Number(values.category_id))
      const payment = {
        amount: values.follow_up ? 0 : Number(values.amount || category?.price || 0),
        method: values.method,
        status: values.follow_up ? "paid" : values.pay_status,
        reference_no: values.follow_up ? "follow-up" : values.reference_no,
        paid_at: values.follow_up || values.pay_status === "paid" ? new Date().toISOString() : undefined,
      }
      const visit = build("appointment", values, scope)
      if (values.customer_mode === "new") {
        onSaveCustomerVisit(patientPayload({
          ...emptyPatient(),
          name: values.new_name,
          phone: values.new_phone,
          email: values.new_email,
          source: values.booking_source,
        }), visit, payment)
      } else {
        onSaveVisit(visit, payment)
      }
    } else {
      onSave(kind, build(kind, values, scope))
    }
    navigate(exit)
  }

  return (
    <form
      className="screen-form page"
      onSubmit={submit}
      noValidate
      onBlur={(event) => setHint(hintFor(event.target))}
      onInput={(event) => { if (!hintFor(event.target)) setHint("") }}
    >
      <PageHeader crumbs={<Crumbs to={exit} section={crumbSections[kind]} current={title} />} title={title} />
      <section className="panel form-panel">
        {kind === "branch" && (
          <fieldset className="form-section">
            <legend>Branch details</legend>
            <div className="form-grid">
              <label>Branch name <span className="optional">Optional</span><input name="name" aria-invalid={bad("name")} value={values.name} onChange={set("name")} autoCapitalize="words" placeholder="e.g. Andheri West" /></label>
              <label>City<input name="city" value={values.city} onChange={set("city")} autoCapitalize="words" placeholder="e.g. Mumbai" /></label>
              <label className="full">Address<input name="address" value={values.address} onChange={set("address")} placeholder="Building, street, area" /></label>
              <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={bad("phone")} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} placeholder="Landline or mobile" /></label>
            </div>
          </fieldset>
        )}
        {kind === "category" && (
          <fieldset className="form-section">
            <legend>Service details</legend>
            <div className="form-grid">
              <label>Name <span className="optional">Optional</span><input name="name" aria-invalid={bad("name")} value={values.name} onChange={set("name")} autoCapitalize="words" placeholder="e.g. General Physician" /></label>
              <label>Type
                <select value={values.type} onChange={set("type")}>
                  <option value="speciality">Speciality</option>
                  <option value="service">Service</option>
                  <option value="class">Class</option>
                </select>
              </label>
              <label>Length (minutes)<input name="duration_minutes" aria-invalid={bad("duration_minutes")} type="number" inputMode="numeric" min="5" step="5" value={values.duration_minutes} onChange={set("duration_minutes")} placeholder="e.g. 20" /></label>
              <label>Price (₹)<input name="price" aria-invalid={bad("price")} type="number" inputMode="decimal" min="0" value={values.price} onChange={set("price")} placeholder="e.g. 800" /></label>
            </div>
          </fieldset>
        )}
        {kind === "users" && (
          <fieldset className="form-section">
            <legend>Team member</legend>
            <div className="form-grid">
              <label>Full name <span className="optional">Optional</span><input name="name" aria-invalid={bad("name")} value={values.name} onChange={set("name")} autoCapitalize="words" placeholder="e.g. Dr. Anil Sharma" /></label>
              <label>Email <span className="optional">Optional</span><input name="email" aria-invalid={bad("email")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.email} onChange={set("email")} placeholder="name@clinic.com" /></label>
              <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={bad("phone")} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} placeholder="10-digit mobile number" /></label>
              <label>Role
                <select value={values.user_type} onChange={set("user_type")}>
                  <option value="admin">Admin</option>
                  <option value="doctor">Doctor</option>
                  <option value="staff">Staff</option>
                </select>
              </label>
              <label>Job title<input value={values.designation} onChange={set("designation")} placeholder="e.g. Consultant Physician" /></label>
              <label>Service
                <select value={values.category_id} onChange={set("category_id")}>
                  <option value="">None</option>
                  {scope.category.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </label>
            </div>
          </fieldset>
        )}
        {kind === "customer" && (
          <>
            <fieldset className="form-section">
              <legend>Personal</legend>
              <div className="form-grid">
                <label>Full name <span className="optional">Optional</span><input name="name" aria-invalid={bad("name")} value={values.name} onChange={set("name")} autoComplete="name" autoCapitalize="words" placeholder="e.g. Rahul Kumar" /></label>
                <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={bad("phone")} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} placeholder="10-digit mobile number" /></label>
                <label>Email <span className="optional">Optional</span><input name="email" aria-invalid={bad("email")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.email} onChange={set("email")} placeholder="name@example.com" /></label>
                <label>Age<input name="age" aria-invalid={bad("age")} type="number" inputMode="numeric" min="0" max="120" value={values.age} onChange={set("age")} placeholder="Years" /></label>
                <label>Gender
                  <select value={values.gender} onChange={set("gender")}>
                    <option value="">Not specified</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label>How they found you
                  <select value={values.source} onChange={set("source")}>
                    {SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="full">Address <span className="optional">Optional</span><input value={values.address} onChange={set("address")} placeholder="House, street, area, city" /></label>
              </div>
            </fieldset>
            <fieldset className="form-section">
              <legend>Emergency contact</legend>
              <div className="form-grid">
                <label>Name <span className="optional">Optional</span><input value={values.emergency_name} onChange={set("emergency_name")} placeholder="e.g. Anita Kumar" /></label>
                <label>Phone <span className="optional">Optional</span><input name="emergency_phone" aria-invalid={bad("emergency_phone")} type="tel" inputMode="tel" autoComplete="tel" value={values.emergency_phone} onChange={set("emergency_phone")} placeholder="10-digit mobile number" /></label>
              </div>
            </fieldset>
            <fieldset className="form-section">
              <legend>Health</legend>
              <div className="form-grid">
                <label>Blood group
                  <select value={values.blood_group} onChange={set("blood_group")}>
                    <option value="">Not specified</option>
                    {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
                  </select>
                </label>
                <ConditionField showLabel selected={values.known_conditions} other={values.condition_other} onChange={patch} />
              </div>
            </fieldset>
          </>
        )}
        {kind === "leave_management" && (
          <fieldset className="form-section">
            <legend>{values.entry_type === "leave" ? "Leave" : "Working hours"}</legend>
            <div className="form-grid">
              <label>Person
                <select name="user_id" aria-invalid={bad("user_id")} value={values.user_id} onChange={set("user_id")} disabled={!!lockUserId}>
                  {scope.users.filter((row) => row.user_type !== "admin").map((row) => (
                    <option key={row._id} value={row._id}>{row.name}</option>
                  ))}
                </select>
              </label>
              <label>Entry
                <select value={values.entry_type} onChange={set("entry_type")} disabled={!!lockLeave}>
                  <option value="availability">Working hours</option>
                  <option value="leave">Leave</option>
                </select>
              </label>
              {values.entry_type === "availability" ? (
                <>
                  <label>Branch
                    <select name="branch_id" aria-invalid={bad("branch_id")} value={values.branch_id} onChange={set("branch_id")}>
                      {scope.branch.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                    </select>
                  </label>
                  <label>Day
                    <select value={values.day_of_week} onChange={set("day_of_week")}>
                      {DAYS.map((day) => <option key={day} value={day}>{cap(day)}</option>)}
                    </select>
                  </label>
                  <label>From<input name="start_time" type="time" value={values.start_time} onChange={set("start_time")} /></label>
                  <label>To<input name="end_time" aria-invalid={bad("end_time")} type="time" value={values.end_time} onChange={set("end_time")} /></label>
                  <p className="form-note full">This repeats every {cap(values.day_of_week)}. Times are in IST.</p>
                </>
              ) : (
                <>
                  <label>Leave type
                    <select value={values.leave_type} onChange={set("leave_type")}>
                      {LEAVE_TYPES.map((type) => <option key={type} value={type}>{cap(type)}</option>)}
                    </select>
                  </label>
                  <label>Reason <span className="optional">Optional</span><input value={values.reason} onChange={set("reason")} placeholder="e.g. Family function" /></label>
                  <label>First day<input name="start_date" aria-invalid={bad("start_date")} type="date" value={values.start_date} onChange={set("start_date")} /></label>
                  <label>Last day<input name="end_date" aria-invalid={bad("end_date")} type="date" min={values.start_date} value={values.end_date} onChange={set("end_date")} /></label>
                  {values.start_date && values.end_date >= values.start_date && (
                    <p className="form-note full">{values.start_date === values.end_date ? `One day, ${indiaDate(values.start_date)}` : `${indiaDate(values.start_date)} to ${indiaDate(values.end_date)}`}. No bookings can be made on leave days once approved.</p>
                  )}
                </>
              )}
            </div>
          </fieldset>
        )}
        {kind === "appointment" && (
          <>
            <fieldset className="form-section">
              <legend>Who and where</legend>
              <div className="form-grid">
                <label>Branch
                  <select name="branch_id" aria-invalid={bad("branch_id")} value={values.branch_id} onChange={(event) => {
                    const branchId = event.target.value
                    const doctor = doctorsAtBranch(scope, branchId)[0]
                    const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
                    patch({ branch_id: branchId, user_id: doctor?._id || "", category_id: category?._id || "", amount: category?.price ?? values.amount, start_local: "" })
                  }}>
                    {scope.branch.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                  </select>
                </label>
                <label>Doctor
                  <select name="user_id" aria-invalid={bad("user_id")} value={values.user_id} onChange={(event) => {
                    const doctor = scope.users.find((row) => String(row._id) === event.target.value)
                    const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
                    setInvalid("")
                    patch({ user_id: event.target.value, category_id: category?._id || "", amount: category?.price ?? values.amount, start_local: "" })
                  }}>
                    {!doctorsAtBranch(scope, values.branch_id).length && <option value="">No doctor has hours here</option>}
                    {doctorsAtBranch(scope, values.branch_id).map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                  </select>
                </label>
                <label>Service
                  <select name="category_id" aria-invalid={bad("category_id")} value={values.category_id} onChange={set("category_id")}>
                    {categoriesForDoctor(scope, values.user_id).map((row) => <option key={row._id} value={row._id}>{row.name} · {row.duration_minutes} min</option>)}
                  </select>
                </label>
                {!initial && (
                  <label>Patient
                    <select value={values.customer_mode} onChange={set("customer_mode")}>
                      <option value="existing">Already on record</option>
                      <option value="new">New patient</option>
                    </select>
                  </label>
                )}
                {values.customer_mode === "new" ? (
                  <>
                    <label>Patient name <span className="optional">Optional</span><input name="new_name" aria-invalid={bad("new_name")} value={values.new_name} onChange={set("new_name")} autoCapitalize="words" placeholder="e.g. Rahul Kumar" /></label>
                    <label>Phone <span className="optional">Optional</span><input name="new_phone" aria-invalid={bad("new_phone")} type="tel" inputMode="tel" autoComplete="tel" value={values.new_phone} onChange={set("new_phone")} placeholder="10-digit mobile number" /></label>
                    <label>Email <span className="optional">Optional</span><input name="new_email" aria-invalid={bad("new_email")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.new_email} onChange={set("new_email")} placeholder="name@example.com" /></label>
                  </>
                ) : (
                  <label>{initial ? "Patient" : "Choose patient"}
                    <select name="customer_id" aria-invalid={bad("customer_id")} value={values.customer_id} onChange={set("customer_id")}>
                      {scope.customer.map((row) => <option key={row._id} value={row._id}>{row.name}{row.phone ? ` · ${row.phone}` : ""}</option>)}
                    </select>
                  </label>
                )}
              </div>
            </fieldset>
            <fieldset className="form-section">
              <legend>Time and visit</legend>
              <div className="form-grid">
                <div className="field-block">
                  <span className="cap">Date and time</span>
                  <AvailabilityField
                    value={values.start_local}
                    scope={scope}
                    userId={values.user_id}
                    branchId={values.branch_id}
                    categoryId={values.category_id}
                    onChange={(next) => { if (invalid === "start_local") setInvalid(""); patch({ start_local: next }) }}
                  />
                </div>
                <label>Visit type
                  <select value={values.follow_up ? "follow_up" : "new"} onChange={(event) => {
                    const follow = event.target.value === "follow_up"
                    const category = scope.category.find((row) => String(row._id) === String(values.category_id))
                    patch({ follow_up: follow, amount: follow ? 0 : (category?.price || 0) })
                  }}>
                    <option value="new">New visit, charge the service price</option>
                    <option value="follow_up">Follow-up, no fee</option>
                  </select>
                </label>
                <label>Booked via
                  <select value={values.booking_source} onChange={set("booking_source")}>
                    {SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="full">Note for the doctor <span className="optional">Optional</span><input value={values.notes} onChange={set("notes")} placeholder="e.g. Follow-up on last week’s blood test" /></label>
              </div>
            </fieldset>
            {!initial && (
              <fieldset className="form-section">
                <legend>Payment</legend>
                <div className="form-grid">
                  <label>Amount (₹)<input type="number" inputMode="decimal" min="0" value={values.follow_up ? 0 : values.amount} onChange={set("amount")} readOnly={!!values.follow_up} placeholder="0" /></label>
                  <label>Method
                    <select value={values.method} onChange={set("method")}>
                      {METHODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label>Status
                    <select value={values.pay_status} onChange={set("pay_status")}>
                      {PAY_STATES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label>Reference <span className="optional">Optional</span><input value={values.reference_no} onChange={set("reference_no")} placeholder="UPI or receipt number" /></label>
                </div>
              </fieldset>
            )}
          </>
        )}
        {kind === "payment" && (
          <fieldset className="form-section">
            <legend>Payment</legend>
            <div className="form-grid">
              <label>Appointment
                <select name="appointment_id" aria-invalid={bad("appointment_id")} value={values.appointment_id} onChange={set("appointment_id")}>
                  {scope.appointment.map((row) => {
                    const patient = scope.customer.find((item) => item._id === row.customer_id)
                    return <option key={row._id} value={row._id}>#{row._id} · {patient?.name || "Patient"} · {inr(row.price)}</option>
                  })}
                </select>
              </label>
              <label>Amount (₹)<input name="amount" aria-invalid={bad("amount")} type="number" inputMode="decimal" min="1" value={values.amount} onChange={set("amount")} placeholder="e.g. 800" /></label>
              <label>Method
                <select value={values.method} onChange={set("method")}>
                  {METHODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label>Status
                <select value={values.status} onChange={set("status")}>
                  {PAY_STATES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="full">Reference <span className="optional">Optional</span><input value={values.reference_no} onChange={set("reference_no")} placeholder="UPI or receipt number" /></label>
            </div>
          </fieldset>
        )}
        {hint && <p className="field-error" role="alert">{hint}</p>}
        <div className="form-actions">
          <Link className="btn g" to={exit}>Cancel</Link>
          <button className="btn p" type="submit"><FiCheck aria-hidden="true" />{initial ? "Save changes" : "Save"}</button>
        </div>
      </section>
    </form>
  )
}
