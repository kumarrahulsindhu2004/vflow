import { useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { AvailabilityField } from "../components/Availability.jsx"
import ConditionField from "../components/ConditionField.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { inr } from "../lib/format.js"
import { BLOOD_GROUPS, emptyPatient, patientPayload } from "../lib/patients.js"
import { build, defaults, fromRecord, hintFor, titles } from "../lib/records.js"
import { categoriesForDoctor, doctorsAtBranch, leaveBack } from "../lib/schedule.js"

export function EditRecord({ collection, kind, scope, business, onUpdate, back, lockUserId, lockLeave }) {
  const { id } = useParams()
  const row = scope[collection]?.find((item) => String(item._id) === String(id))
  if (!row) return <EmptyState text="That record is not on this business." to={back} label="Back" />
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

export function RecordForm({ kind, scope, business, onSave, onSaveVisit, onSaveCustomerVisit, back, initial, lockUserId, lockLeave }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [hint, setHint] = useState("")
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
  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }))

  function submit(event) {
    event.preventDefault()
    if (initial) {
      onSave(kind, build(kind, values, scope))
      navigate(kind === "leave_management" ? leaveBack(values) : back)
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
    navigate(kind === "leave_management" ? leaveBack(values) : back)
  }

  return (
    <form className={`screen-form${kind === "appointment" && initial ? " head-actions" : ""}`} onSubmit={submit} onBlur={(event) => setHint(hintFor(event.target))} onInput={(event) => { if (!hintFor(event.target)) setHint("") }}>
      <div className={`page-head${kind === "appointment" && initial ? " head-actions" : ""}`}>
        <div>
          <h1>{initial ? titles[kind].replace("New", "Edit") : titles[kind]}</h1>
          <p>{business.name}</p>
        </div>
        {kind === "appointment" && initial ? (
          <span className="row">
            <Link className="btn back" to={back}>Back</Link>
            <button className="btn" type="submit">Save</button>
          </span>
        ) : (
          <Link className="btn back" to={kind === "leave_management" ? leaveBack(values) : back}>Back</Link>
        )}
      </div>
          {kind === "branch" && (
            <div className="form-grid">
              <label>Name<input value={values.name} onChange={set("name")} placeholder="Andheri" /></label>
              <label>City<input value={values.city} onChange={set("city")} placeholder="Mumbai" /></label>
              <label>Address<input value={values.address} onChange={set("address")} placeholder="Street, area, city" /></label>
              <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} placeholder="02240001001" /></label>
            </div>
          )}
          {kind === "category" && (
            <div className="form-grid">
              <label>Name<input value={values.name} onChange={set("name")} placeholder="General Physician" /></label>
              <label>Type
                <select value={values.type} onChange={set("type")}>
                  <option value="speciality">speciality</option>
                  <option value="service">service</option>
                  <option value="class">class</option>
                </select>
              </label>
              <label>Duration (minutes)<input type="number" inputMode="numeric" min="5" value={values.duration_minutes} onChange={set("duration_minutes")} placeholder="20" /></label>
              <label>Price<input type="number" inputMode="decimal" min="0" value={values.price} onChange={set("price")} placeholder="800" /></label>
            </div>
          )}
          {kind === "users" && (
            <div className="form-grid">
              <label>Name<input value={values.name} onChange={set("name")} placeholder="Dr. Anil Sharma" /></label>
              <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.email} onChange={set("email")} placeholder="anil@sharmaclinic.example" /></label>
              <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} placeholder="9876500101" /></label>
              <label>Type
                <select value={values.user_type} onChange={set("user_type")}>
                  <option value="admin">admin</option>
                  <option value="doctor">doctor</option>
                  <option value="staff">staff</option>
                </select>
              </label>
              <label>Designation<input value={values.designation} onChange={set("designation")} placeholder="Doctor" /></label>
              <label>Category
                <select value={values.category_id} onChange={set("category_id")}>
                  <option value="">None</option>
                  {scope.category.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </label>
            </div>
          )}
          {kind === "customer" && (
            <div className="form-grid">
              <label>Name<input value={values.name} onChange={set("name")} autoComplete="name" autoCapitalize="words" placeholder="Rahul Kumar" /></label>
              <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={set("phone")} placeholder="9876500101" /></label>
              <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.email} onChange={set("email")} placeholder="rahul@email.com" /></label>
              <label>Age<input type="number" inputMode="numeric" min="0" max="120" value={values.age} onChange={set("age")} placeholder="32" /></label>
              <label>Gender
                <select value={values.gender} onChange={set("gender")}>
                  <option value="">—</option>
                  <option value="female">female</option>
                  <option value="male">male</option>
                  <option value="other">other</option>
                </select>
              </label>
              <label>Blood group
                <select value={values.blood_group} onChange={set("blood_group")}>
                  <option value="">—</option>
                  {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
                </select>
              </label>
              <label>Address<input value={values.address} onChange={set("address")} placeholder="Street, area, city" /></label>
              <label>Emergency contact name<input value={values.emergency_name} onChange={set("emergency_name")} placeholder="Anita Kumar" /></label>
              <label>Emergency phone<input type="tel" inputMode="tel" autoComplete="tel" value={values.emergency_phone} onChange={set("emergency_phone")} placeholder="9876500191" /></label>
              <label>Source
                <select value={values.source} onChange={set("source")}>
                  {["whatsapp", "website", "call", "admin"].map((source) => (
                    <option key={source} value={source}>{source}</option>
                  ))}
                </select>
              </label>
              <ConditionField
                selected={values.known_conditions}
                other={values.condition_other}
                onChange={(patch) => setValues((current) => ({ ...current, ...patch }))}
              />
            </div>
          )}
          {kind === "leave_management" && (
            <div className="form-grid">
              <label>Person
                <select value={values.user_id} onChange={set("user_id")} disabled={!!lockUserId}>
                  {scope.users.filter((row) => row.user_type !== "admin").map((row) => (
                    <option key={row._id} value={row._id}>{row.name}</option>
                  ))}
                </select>
              </label>
              <label>Entry
                <select value={values.entry_type} onChange={set("entry_type")} disabled={!!lockLeave}>
                  <option value="availability">availability</option>
                  <option value="leave">leave</option>
                </select>
              </label>
              {values.entry_type === "availability" ? (
                <>
                  <label>Branch
                <select value={values.branch_id} onChange={set("branch_id")}>
                  {scope.branch.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </label>
              <label>Day
                    <select value={values.day_of_week} onChange={set("day_of_week")}>
                      {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </label>
                  <label>From<input type="time" value={values.start_time} onChange={set("start_time")} placeholder="09:00" /></label>
                  <label>To<input type="time" value={values.end_time} onChange={set("end_time")} placeholder="17:00" /></label>
                </>
              ) : (
                <>
                  <label>Leave type
                    <select value={values.leave_type} onChange={set("leave_type")}>
                      {["casual", "sick", "annual", "unpaid"].map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                  </label>
                  <label>Start<input type="date" value={values.start_date} onChange={set("start_date")} placeholder="Start date" /></label>
                  <label>End<input type="date" value={values.end_date} onChange={set("end_date")} placeholder="End date" /></label>
                  <label>Reason<input value={values.reason} onChange={set("reason")} placeholder="Family function" /></label>
                </>
              )}
            </div>
          )}
          {kind === "appointment" && (
            <div className="form-grid">
              <label>Branch
                <select value={values.branch_id} onChange={(event) => {
                  const branchId = event.target.value
                  const doctors = doctorsAtBranch(scope, branchId)
                  const doctor = doctors[0]
                  const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
                  setValues((current) => ({
                    ...current,
                    branch_id: branchId,
                    user_id: doctor?._id || "",
                    category_id: category?._id || "",
                    amount: category?.price ?? current.amount,
                    start_local: "",
                  }))
                }}>
                  {scope.branch.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </label>
              <label>Doctor
                <select value={values.user_id} onChange={(event) => {
                  const doctor = scope.users.find((row) => String(row._id) === event.target.value)
                  const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
                  setValues((current) => ({
                    ...current,
                    user_id: event.target.value,
                    category_id: category?._id || "",
                    amount: category?.price ?? current.amount,
                    start_local: "",
                  }))
                }}>
                  {doctorsAtBranch(scope, values.branch_id).map((row) => (
                    <option key={row._id} value={row._id}>{row.name}</option>
                  ))}
                </select>
              </label>
              <label>Category
                <select value={values.category_id} onChange={set("category_id")}>
                  {categoriesForDoctor(scope, values.user_id).map((row) => (
                    <option key={row._id} value={row._id}>{row.name}</option>
                  ))}
                </select>
              </label>
              <label>Patient
                <select value={values.customer_mode} onChange={set("customer_mode")}>
                  <option value="existing">Already on the book</option>
                  <option value="new">Create patient, then book</option>
                </select>
              </label>
              {values.customer_mode === "new" ? (
                <>
                  <label>Patient name<input value={values.new_name} onChange={set("new_name")} placeholder="Rahul Kumar" /></label>
                  <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={values.new_phone} onChange={set("new_phone")} placeholder="9876500101" /></label>
                  <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.new_email} onChange={set("new_email")} placeholder="rahul@email.com" /></label>
                </>
              ) : (
                <label>Choose patient
                  <select value={values.customer_id} onChange={set("customer_id")}>
                    {scope.customer.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                  </select>
                </label>
              )}
              <label>Visit
                <select value={values.follow_up ? "follow_up" : "new"} onChange={(event) => {
                  const follow = event.target.value === "follow_up"
                  const category = scope.category.find((row) => String(row._id) === String(values.category_id))
                  setValues((current) => ({ ...current, follow_up: follow, amount: follow ? 0 : (category?.price || 0) }))
                }}>
                  <option value="new">New visit, charge the service price</option>
                  <option value="follow_up">Follow-up, no fee</option>
                </select>
              </label>
              <label>Start
                <AvailabilityField
                  value={values.start_local}
                  scope={scope}
                  userId={values.user_id}
                  branchId={values.branch_id}
                  categoryId={values.category_id}
                  onChange={(next) => setValues((current) => ({ ...current, start_local: next }))}
                />
              </label>
              <label>Source
                <select value={values.booking_source} onChange={set("booking_source")}>
                  {["admin", "whatsapp", "website", "call"].map((source) => (
                    <option key={source} value={source}>{source}</option>
                  ))}
                </select>
              </label>
              <label>Notes<input value={values.notes} onChange={set("notes")} placeholder="Any note for the visit" /></label>
              <label>Amount<input type="number" inputMode="decimal" min="0" value={values.follow_up ? 0 : values.amount} onChange={set("amount")} readOnly={!!values.follow_up} placeholder="800" /></label>
              <label>Pay by
                <select value={values.method} onChange={set("method")}>
                  <option value="cash">cash</option>
                  <option value="upi">upi</option>
                  <option value="card">card</option>
                </select>
              </label>
              <label>Payment
                <select value={values.pay_status} onChange={set("pay_status")}>
                  {["pending", "paid", "failed", "refunded"].map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label>Reference<input value={values.reference_no} onChange={set("reference_no")} placeholder="UPI or receipt number" /></label>
            </div>
          )}
          {kind === "payment" && (
            <div className="form-grid">
              <label>Appointment
                <select value={values.appointment_id} onChange={set("appointment_id")}>
                  {scope.appointment.map((row) => (
                    <option key={row._id} value={row._id}>#{row._id} · {inr(row.price)}</option>
                  ))}
                </select>
              </label>
              <label>Amount<input type="number" inputMode="decimal" min="1" value={values.amount} onChange={set("amount")} placeholder="800" /></label>
              <label>Method
                <select value={values.method} onChange={set("method")}>
                  <option value="cash">cash</option>
                  <option value="upi">upi</option>
                  <option value="card">card</option>
                </select>
              </label>
              <label>Status
                <select value={values.status} onChange={set("status")}>
                  {["pending", "paid", "failed", "refunded"].map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label>Reference<input value={values.reference_no} onChange={set("reference_no")} placeholder="UPI or receipt number" /></label>
            </div>
          )}
      {hint && <p className="form-error" role="alert">{hint}</p>}
      {!(kind === "appointment" && initial) && (
        <div className="form-actions">
          <button className="btn" type="submit">Save</button>
        </div>
      )}
    </form>
  )
}
