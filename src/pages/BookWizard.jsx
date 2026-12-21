import { useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { FiCheck, FiMapPin, FiUser, FiUserPlus, FiUsers } from "react-icons/fi"
import { DateCalendar, TimeSlots } from "../components/Availability.jsx"
import BloodField from "../components/BloodField.jsx"
import ConditionField from "../components/ConditionField.jsx"
import EmptyState from "../components/EmptyState.jsx"
import GenderField from "../components/GenderField.jsx"
import HintLine from "../components/HintLine.jsx"
import PatientSelect from "../components/PatientSelect.jsx"
import { useToast } from "../components/Toast.jsx"
import VisitReview from "../components/VisitReview.jsx"
import { StepIntro, WizardActions, WizardHead } from "../components/Wizard.jsx"
import { inr, initials } from "../lib/format.js"
import { emptyPatient, patientPayload } from "../lib/patients.js"
import { build, hintFor } from "../lib/records.js"
import { doctorsAtBranch } from "../lib/schedule.js"
import { blank, focusField, isEmail, isPhone } from "../lib/validate.js"

const SOURCES = [["admin", "Front desk"], ["whatsapp", "WhatsApp"], ["call", "Phone call"], ["website", "Website"]]

export default function BookWizard({ scope, onSaveVisit, onSaveCustomerVisit, back }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const slotsRef = useRef(null)
  const [invalid, setInvalid] = useState("")
  const [hints, setHints] = useState({})
  const [mode, setMode] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [customerQuery, setCustomerQuery] = useState("")
  const [patientOpen, setPatientOpen] = useState(false)
  const [person, setPerson] = useState(emptyPatient)
  const [visit, setVisit] = useState({
    branch_id: "",
    user_id: "",
    category_id: "",
    visit_date: "",
    start_local: "",
    booking_source: "admin",
    notes: "",
    amount: 0,
    method: "upi",
    pay_status: "pending",
    reference_no: "",
  })
  const newPatient = mode === "new"
  const labels = newPatient
    ? ["Patient", "Details", "Contact", "Blood", "Health", "Branch", "Doctor", "Time", "Visit", "Review", "Payment"]
    : ["Patient", "Choose", "Branch", "Doctor", "Time", "Visit", "Review", "Payment"]
  const branchStep = labels.indexOf("Branch")
  const doctorStep = labels.indexOf("Doctor")
  const visitStep = labels.indexOf("Visit")
  const whenStep = labels.indexOf("Time")
  const reviewStep = labels.indexOf("Review")
  const payStep = labels.indexOf("Payment")
  const branchDoctors = doctorsAtBranch(scope, visit.branch_id)
  const branchName = scope.branch.find((row) => String(row._id) === String(visit.branch_id))?.name

  function setPersonField(key, value) {
    if (invalid === key) setInvalid("")
    setPerson((current) => ({ ...current, [key]: value }))
  }

  function setVisitField(key, value) {
    if (invalid === key) setInvalid("")
    setVisit((current) => ({ ...current, [key]: value }))
  }

  function fail(message, field = "") {
    setInvalid(field)
    toast(message, { tone: "error" })
    if (field) focusField(field)
    return false
  }

  function pickBranch(branchId) {
    setInvalid("")
    setVisit((current) => {
      if (current.branch_id === branchId) return current
      return { ...current, branch_id: branchId, user_id: "", category_id: "", amount: 0, visit_date: "", start_local: "" }
    })
  }

  function pickDoctor(userId) {
    const doctor = scope.users.find((row) => String(row._id) === String(userId))
    const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
    setInvalid("")
    setVisit((current) => {
      if (current.user_id === userId) return current
      return { ...current, user_id: userId, category_id: category ? String(category._id) : "", amount: category?.price || 0, visit_date: "", start_local: "" }
    })
  }

  function check(nextMode) {
    if (step === 1 && nextMode === "existing") {
      if (!scope.customer.length) return fail("There are no patients yet", "")
      if (!customerId) return fail("Choose a patient to continue", "customer")
    }
    if (step === 1 && nextMode === "new") {
      if (person.age !== "" && (Number(person.age) < 0 || Number(person.age) > 120)) return fail("Age must be between 0 and 120", "age")
    }
    if (step === 2 && nextMode === "new") {
      if (!blank(person.phone) && !isPhone(person.phone)) return fail("Phone number should have 10 to 13 digits", "phone")
      if (!blank(person.email) && !isEmail(person.email)) return fail("Enter an email like name@example.com", "email")
    }
    if (step === branchStep && !visit.branch_id) return fail("Select a branch")
    if (step === doctorStep && !visit.user_id) return fail("Select a doctor")
    if (step === doctorStep && !visit.category_id) return fail("This doctor has no service yet. Add one from Team before booking.")
    if (step === whenStep && !visit.visit_date) return fail("Pick a date on the calendar")
    if (step === whenStep && !visit.start_local) return fail("Pick a time for the appointment")
    if (step === payStep && Number(visit.amount || 0) < 0) return fail("Enter an amount of 0 or more", "amount")
    return true
  }

  function goNext() {
    const nextMode = step === 0 && !mode ? "existing" : mode
    if (step === 0 && !mode) setMode("existing")
    setInvalid("")
    if (!check(nextMode)) return
    const last = nextMode === "new" ? 10 : 7
    if (step === last) {
      save()
      return
    }
    setStep((value) => value + 1)
  }

  function save() {
    const category = scope.category.find((row) => String(row._id) === String(visit.category_id))
    const values = { ...visit, follow_up: false, customer_id: customerId, status: "confirmed" }
    const payment = {
      amount: Number(visit.amount || category?.price || 0),
      method: visit.method,
      status: visit.pay_status,
      reference_no: visit.reference_no,
      paid_at: visit.pay_status === "paid" ? new Date().toISOString() : undefined,
    }
    const record = build("appointment", values, scope)
    if (mode === "new") onSaveCustomerVisit(patientPayload({ ...person, source: visit.booking_source }), record, payment)
    else onSaveVisit(record, payment)
    navigate(back)
  }

  return (
    <form className={`wizard book ${patientOpen ? "menu-open" : ""}`} onSubmit={(event) => event.preventDefault()}>
      <WizardHead to={back} section="Appointments" title="New appointment" labels={labels} step={step} onJump={(index) => { setInvalid(""); setStep(index) }} />
      <section className="wizard-card step-fill">
        <div className="step-body" key={`${mode}-${step}`}>
          {step === 0 && (
            <>
              <StepIntro title="Who is this appointment for?" text="Pick someone already on your patient list, or add a new patient as part of this booking." />
              <div className="dice-opts">
                <label className={`dice ${mode !== "new" ? "on" : ""}`}>
                  <input type="radio" name="who" checked={mode !== "new"} onChange={() => setMode("existing")} />
                  <span className="dice-ico"><FiUsers aria-hidden="true" /></span>
                  <b>Existing patient</b>
                  <span>{scope.customer.length} on record</span>
                </label>
                <label className={`dice ${mode === "new" ? "on" : ""}`}>
                  <input type="radio" name="who" checked={mode === "new"} onChange={() => setMode("new")} />
                  <span className="dice-ico"><FiUserPlus aria-hidden="true" /></span>
                  <b>New patient</b>
                  <span>Add details, then book</span>
                </label>
              </div>
            </>
          )}
          {step === 1 && mode === "existing" && (
            <>
              <StepIntro title="Choose the patient" text="Search by name or phone number." />
              {scope.customer.length ? (
                <PatientSelect
                  customers={scope.customer}
                  customerId={customerId}
                  query={customerQuery}
                  open={patientOpen}
                  onQuery={setCustomerQuery}
                  onToggle={() => setPatientOpen((value) => !value)}
                  onPick={(id) => { setCustomerId(id); setPatientOpen(false); setCustomerQuery(""); if (invalid === "customer") setInvalid("") }}
                  invalid={invalid === "customer"}
                />
              ) : (
                <EmptyState icon={FiUser} text="No patients are on record yet. Go back and choose New patient." />
              )}
            </>
          )}
          {step === 1 && mode === "new" && (
            <>
              <StepIntro title="Patient details" text="Age and gender help the doctor prepare." />
              <div className="grid">
                <label>Full name <span className="optional">Optional</span><input name="name" aria-invalid={invalid === "name" || undefined} value={person.name} onChange={(event) => setPersonField("name", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, name: hintFor(event.target) }))} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="e.g. Rahul Kumar" /><HintLine text={hints.name} /></label>
                <label>Age<input name="age" aria-invalid={invalid === "age" || undefined} type="number" inputMode="numeric" min="0" max="120" value={person.age} onChange={(event) => setPersonField("age", event.target.value)} placeholder="Years" /></label>
                <GenderField value={person.gender} onChange={(value) => setPersonField("gender", value)} />
              </div>
            </>
          )}
          {step === 2 && mode === "new" && (
            <>
              <StepIntro title="Contact details" text="Add a phone number so the clinic can reach the patient. It appears on the record and receipts." />
              <div className="grid book-contact">
                <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={invalid === "phone" || undefined} type="tel" inputMode="tel" autoComplete="tel" value={person.phone} onChange={(event) => setPersonField("phone", event.target.value)} enterKeyHint="next" placeholder="10-digit mobile number" /></label>
                <label>Email <span className="optional">Optional</span><input name="email" aria-invalid={invalid === "email" || undefined} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={person.email} onChange={(event) => setPersonField("email", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, email: hintFor(event.target) }))} placeholder="name@example.com" /><HintLine text={hints.email} /></label>
                <label className="full">Address <span className="optional">Optional</span><input value={person.address} onChange={(event) => setPersonField("address", event.target.value)} placeholder="House, street, area, city" /></label>
              </div>
            </>
          )}
          {step === 3 && mode === "new" && (
            <>
              <StepIntro title="Blood group" text="Choose Unknown if the patient is not sure." />
              <BloodField value={person.blood_group} onChange={(value) => setPersonField("blood_group", value)} showLabel={false} />
            </>
          )}
          {step === 4 && mode === "new" && (
            <>
              <StepIntro title="Known conditions" text="Select all that apply. The doctor sees these on the appointment." />
              <ConditionField selected={person.known_conditions} other={person.condition_other} onChange={(patch) => setPerson((current) => ({ ...current, ...patch }))} />
            </>
          )}
          {step === branchStep && (
            <>
              <StepIntro title="Which branch?" text="Doctors and open times depend on the branch." />
              {!scope.branch.length && <EmptyState icon={FiMapPin} text="No branches yet. Add a branch before booking." to="/branches/new" label="Add branch" />}
              <div className="pick-grid" role="group" aria-label="Branch">
                {scope.branch.map((row) => {
                  const on = String(row._id) === String(visit.branch_id)
                  const count = doctorsAtBranch(scope, row._id).length
                  return (
                    <button key={row._id} type="button" className={`pick-card pick-card-center tone-place${on ? " on" : ""}`} aria-pressed={on} onClick={() => pickBranch(String(row._id))}>
                      <span className="pick-ico" aria-hidden="true"><FiMapPin /></span>
                      <span className="pick-copy">
                        <b>{row.name}</b>
                        <span>{row.address || "No address yet"}</span>
                        <span className="pick-meta">{count} {count === 1 ? "doctor" : "doctors"} with hours here</span>
                      </span>
                      {on && <FiCheck className="pick-check" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </>
          )}
          {step === doctorStep && (
            <>
              <StepIntro title="Choose a doctor" text={`Only doctors with working hours at ${branchName || "this branch"} are listed.`} />
              {branchDoctors.length === 0 ? (
                <EmptyState icon={FiUsers} text="No doctor has hours at this branch yet. Go back and pick another branch, or add hours from Availability." />
              ) : (
                <div className="pick-grid pick-grid-3" role="group" aria-label="Doctor">
                  {branchDoctors.map((row) => {
                    const on = String(row._id) === String(visit.user_id)
                    const category = scope.category.find((item) => String(item._id) === String(row.category_id))
                    return (
                      <button key={row._id} type="button" className={`pick-card tone-team${on ? " on" : ""}`} aria-pressed={on} onClick={() => pickDoctor(String(row._id))}>
                        <span className="pick-ico pick-avatar" aria-hidden="true">{initials(row.name.replace(/^dr\.?\s+/i, ""))}</span>
                        <span className="pick-copy">
                          <b>{row.name}</b>
                          <span>{row.designation || "Doctor"}</span>
                          <span className="pick-meta">{category ? `${category.name} · ${category.duration_minutes} min` : "No service yet"}</span>
                        </span>
                        {category && (
                          <span className="pick-fee">
                            <small>Consultation fee</small>
                            <strong>{inr(category.price)}</strong>
                          </span>
                        )}
                        {on && <FiCheck className="pick-check" aria-hidden="true" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </>
          )}
          {step === visitStep && (
            <>
              <StepIntro title="Visit details" text="Where did this booking come from? Add anything the doctor should know." />
              <div className="grid book-visit">
                <div className="full">
                  <span className="cap">Booked via</span>
                  <div className="choice-row" role="radiogroup" aria-label="Booked via">
                    {SOURCES.map(([value, label]) => (
                      <button key={value} type="button" role="radio" aria-checked={visit.booking_source === value} className={`choice${visit.booking_source === value ? " on" : ""}`} onClick={() => setVisitField("booking_source", value)}>{label}</button>
                    ))}
                  </div>
                </div>
                <label className="full">Note for the doctor <span className="optional">Optional</span><textarea rows={3} value={visit.notes} onChange={(event) => setVisitField("notes", event.target.value)} placeholder="e.g. Follow-up on last week’s blood test" /></label>
              </div>
            </>
          )}
          {step === whenStep && (
            <>
              <StepIntro title="Pick a date and time" text="Dates with a green mark have open times. All times are in IST." />
              <div className="book-when">
                <DateCalendar
                  scope={scope}
                  userId={visit.user_id}
                  branchId={visit.branch_id}
                  categoryId={visit.category_id}
                  value={visit.visit_date}
                  onChange={(next) => {
                    setVisit((current) => ({ ...current, visit_date: next, start_local: current.visit_date === next ? current.start_local : "" }))
                    if (window.matchMedia("(max-width: 899px)").matches) {
                      window.requestAnimationFrame(() => {
                        slotsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                      })
                    }
                  }}
                />
                <div ref={slotsRef}>
                  <TimeSlots
                    scope={scope}
                    userId={visit.user_id}
                    branchId={visit.branch_id}
                    categoryId={visit.category_id}
                    day={visit.visit_date}
                    value={visit.start_local}
                    onChange={(next) => setVisitField("start_local", next)}
                  />
                </div>
              </div>
            </>
          )}
          {step === reviewStep && (
            <>
              <StepIntro title="Review the appointment" text="Check the details. Click a finished step above to change it." />
              <VisitReview scope={scope} mode={mode} person={person} customerId={customerId} visit={visit} />
            </>
          )}
          {step === payStep && (
            <>
              <StepIntro title="Payment" text="The service price is filled in. Change it if needed, or leave it pending to collect later." />
              <div className="grid">
                <label>Amount (₹)<input name="amount" aria-invalid={invalid === "amount" || undefined} type="number" inputMode="decimal" min="0" value={visit.amount} onChange={(event) => setVisitField("amount", event.target.value)} placeholder="0" /></label>
                <label>Payment method
                  <select value={visit.method} onChange={(event) => setVisitField("method", event.target.value)}>
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                  </select>
                </label>
                <label>Payment status
                  <select value={visit.pay_status} onChange={(event) => setVisitField("pay_status", event.target.value)}>
                    <option value="pending">Pending, collect later</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </label>
                <label>Reference <span className="optional">Optional</span><input value={visit.reference_no} onChange={(event) => setVisitField("reference_no", event.target.value)} placeholder="UPI or receipt number" /></label>
              </div>
            </>
          )}
        </div>
        <WizardActions
          back={back}
          step={step}
          last={step === payStep}
          finishLabel="Book appointment"
          nextLabel={step === reviewStep ? "Continue to payment" : "Continue"}
          onBack={() => { setInvalid(""); setStep((value) => value - 1) }}
          onNext={goNext}
        />
      </section>
    </form>
  )
}
