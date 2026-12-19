import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiCheck, FiClock, FiCreditCard, FiPhone, FiUser, FiUsers } from "react-icons/fi"
import { AvailabilityField } from "../components/Availability.jsx"
import ConditionField from "../components/ConditionField.jsx"
import HintLine from "../components/HintLine.jsx"
import PatientSelect from "../components/PatientSelect.jsx"
import VisitReview from "../components/VisitReview.jsx"
import { branchAddress, inr } from "../lib/format.js"
import { BLOOD_GROUPS, emptyPatient, patientPayload } from "../lib/patients.js"
import { build, hintFor } from "../lib/records.js"
import { categoriesForDoctor, doctorsAtBranch } from "../lib/schedule.js"

export default function BookWizard({ scope, onSaveVisit, onSaveCustomerVisit, back }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [error, setError] = useState("")
  const [hints, setHints] = useState({})
  const [mode, setMode] = useState("")
  const [customerId, setCustomerId] = useState(scope.customer[0] ? String(scope.customer[0]._id) : "")
  const [customerQuery, setCustomerQuery] = useState("")
  const [patientOpen, setPatientOpen] = useState(false)
  const [person, setPerson] = useState(emptyPatient)
  const branch0 = scope.branch[0]
  const doctors0 = branch0 ? doctorsAtBranch(scope, branch0._id) : []
  const category0 = scope.category.find((row) => String(row._id) === String(doctors0[0]?.category_id))
  const [visit, setVisit] = useState({
    branch_id: branch0 ? String(branch0._id) : "",
    user_id: doctors0[0] ? String(doctors0[0]._id) : "",
    category_id: category0 ? String(category0._id) : "",
    start_local: "",
    booking_source: "admin",
    notes: "",
    amount: category0?.price || 0,
    method: "upi",
    pay_status: "pending",
    reference_no: "",
  })
  const newPatient = mode === "new"
  const labels = newPatient
    ? ["Patient", "Basics", "Contact", "Health", "Visit", "Review", "Pay"]
    : ["Patient", "Details", "Visit", "Review", "Pay"]
  const icons = newPatient
    ? [FiUser, FiUsers, FiPhone, FiUsers, FiClock, FiCheck, FiCreditCard]
    : [FiUser, FiUsers, FiClock, FiCheck, FiCreditCard]
  const StepIcon = icons[step] || FiUser
  const visitStep = newPatient ? 4 : 2
  const reviewStep = newPatient ? 5 : 3
  const payStep = newPatient ? 6 : 4

  function setPersonField(key, value) {
    setPerson((current) => ({ ...current, [key]: value }))
  }

  function setVisitField(key, value) {
    setVisit((current) => ({ ...current, [key]: value }))
  }

  function pickBranch(branchId) {
    const doctors = doctorsAtBranch(scope, branchId)
    const doctor = doctors[0]
    const category = scope.category.find((row) => String(row._id) === String(doctor?.category_id))
    setVisit((current) => ({
      ...current,
      branch_id: branchId,
      user_id: doctor ? String(doctor._id) : "",
      category_id: category ? String(category._id) : "",
      amount: category?.price || 0,
      start_local: "",
    }))
  }

  function pickDoctor(userId) {
    const category = scope.category.find((row) => String(row._id) === String(scope.users.find((row) => String(row._id) === userId)?.category_id))
    setVisit((current) => ({
      ...current,
      user_id: userId,
      category_id: category ? String(category._id) : "",
      amount: category?.price || 0,
      start_local: "",
    }))
  }

  function goNext() {
    const nextMode = step === 0 && !mode ? "existing" : mode
    if (step === 0 && !mode) setMode("existing")
    setError("")
    const last = nextMode === "new" ? 6 : 4
    if (step === last) {
      save()
      return
    }
    setStep((value) => value + 1)
  }

  function save() {
    const category = scope.category.find((row) => String(row._id) === String(visit.category_id))
    const values = {
      ...visit,
      follow_up: false,
      customer_id: customerId,
      status: "confirmed",
    }
    const payment = {
      amount: Number(visit.amount || category?.price || 0),
      method: visit.method,
      status: visit.pay_status,
      reference_no: visit.reference_no,
      paid_at: visit.pay_status === "paid" ? new Date().toISOString() : undefined,
    }
    const record = build("appointment", values, scope)
    if (mode === "new") {
      onSaveCustomerVisit(patientPayload({ ...person, source: visit.booking_source }), record, payment)
    } else {
      onSaveVisit(record, payment)
    }
    navigate(back)
  }

  return (
    <form className={`wizard book ${patientOpen ? "menu-open" : ""}`} onSubmit={(event) => event.preventDefault()}>
      <div className="wizard-title">
        <h1>Book a visit</h1>
      </div>
      <ol className="stepper">
        {labels.map((label, index) => (
          <li key={label} className={index === step ? "on" : index < step ? "done" : ""} aria-current={index === step ? "step" : undefined}>
            <i>{index < step ? <FiCheck /> : index + 1}</i>
            <span>{label}</span>
          </li>
        ))}
      </ol>
      <p className="step-now">Step {step + 1} of {labels.length}: {labels[step]}</p>
      <section className="wizard-card step-fill">
        <div className="wizard-ico" aria-hidden="true"><StepIcon /></div>
        {step === 0 && (
          <>
            <h2>Who is the visit for?</h2>
            <div className="dice-opts">
              <label className={`dice ${mode === "existing" ? "on" : ""}`}>
                <input type="radio" name="who" checked={mode === "existing"} onChange={() => setMode("existing")} />
                <FiUsers />
                <b>Existing patient</b>
              </label>
              <label className={`dice ${mode === "new" ? "on" : ""}`}>
                <input type="radio" name="who" checked={mode === "new"} onChange={() => setMode("new")} />
                <FiUser />
                <b>New patient</b>
              </label>
            </div>
          </>
        )}
        {step === 1 && mode === "existing" && (
          <>
            <h2>Which patient?</h2>
            <PatientSelect
              customers={scope.customer}
              customerId={customerId}
              query={customerQuery}
              open={patientOpen}
              onQuery={setCustomerQuery}
              onToggle={() => setPatientOpen((value) => !value)}
              onPick={(id) => { setCustomerId(id); setPatientOpen(false); setCustomerQuery("") }}
            />
          </>
        )}
        {step === 1 && mode === "new" && (
          <>
            <h2>Who is the patient?</h2>
            <div className="grid">
              <label className="full">Name<input value={person.name} onChange={(event) => setPersonField("name", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, name: hintFor(event.target) }))} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="Rahul Kumar" /><HintLine text={hints.name} /></label>
              <div className="pair">
                <label>Age<input type="number" inputMode="numeric" min="0" max="120" value={person.age} onChange={(event) => setPersonField("age", event.target.value)} placeholder="32" /></label>
                <label>Gender
                  <select value={person.gender} onChange={(event) => setPersonField("gender", event.target.value)}>
                    <option value="">—</option>
                    <option value="female">female</option>
                    <option value="male">male</option>
                    <option value="other">other</option>
                  </select>
                </label>
              </div>
            </div>
          </>
        )}
        {step === 2 && mode === "new" && (
          <>
            <h2>How can the clinic reach them?</h2>
            <div className="grid book-contact">
              <label className="full">Phone<input type="tel" inputMode="tel" autoComplete="tel" value={person.phone} onChange={(event) => setPersonField("phone", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, phone: hintFor(event.target) }))} enterKeyHint="next" placeholder="9876500101" /><HintLine text={hints.phone} /></label>
              <label className="full">Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={person.email} onChange={(event) => setPersonField("email", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, email: hintFor(event.target) }))} placeholder="rahul@email.com" /><HintLine text={hints.email} /></label>
              <label className="full">Address<input value={person.address} onChange={(event) => setPersonField("address", event.target.value)} placeholder="Street, area, city" /></label>
            </div>
          </>
        )}
        {step === 3 && mode === "new" && (
          <>
            <h2>What should the doctor know?</h2>
            <div className="grid">
              <label>Blood group
                <select value={person.blood_group} onChange={(event) => setPersonField("blood_group", event.target.value)}>
                  <option value="">—</option>
                  {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
                </select>
              </label>
              <ConditionField
                selected={person.known_conditions}
                other={person.condition_other}
                onChange={(patch) => setPerson((current) => ({ ...current, ...patch }))}
              />
            </div>
          </>
        )}
        {step === visitStep && (
          <>
            <h2>Appointment</h2>
            <div className="grid book-visit">
              <label className="full book-branch">Branch
                <select value={visit.branch_id} onChange={(event) => pickBranch(event.target.value)}>
                  {scope.branch.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
                <span className="field-hint">{branchAddress(scope.branch, visit.branch_id) || "This branch has no address yet."}</span>
              </label>
              <label>Doctor
                <select value={visit.user_id} onChange={(event) => pickDoctor(event.target.value)}>
                  {doctorsAtBranch(scope, visit.branch_id).map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
                </select>
              </label>
              <label>Category
                <select value={visit.category_id} onChange={(event) => setVisitField("category_id", event.target.value)}>
                  {categoriesForDoctor(scope, visit.user_id).map((row) => <option key={row._id} value={row._id}>{row.name} · {row.duration_minutes} min · {inr(row.price)}</option>)}
                </select>
              </label>
              <label>Source
                <select value={visit.booking_source} onChange={(event) => setVisitField("booking_source", event.target.value)}>
                  {["admin", "whatsapp", "website", "call"].map((source) => <option key={source} value={source}>{source}</option>)}
                </select>
              </label>
              <label className="full">Time
                <AvailabilityField
                  value={visit.start_local}
                  scope={scope}
                  userId={visit.user_id}
                  branchId={visit.branch_id}
                  categoryId={visit.category_id}
                  onChange={(next) => setVisitField("start_local", next)}
                />
              </label>
              <label className="full">Notes<input value={visit.notes} onChange={(event) => setVisitField("notes", event.target.value)} placeholder="Any note for the visit" /></label>
            </div>
          </>
        )}
        {step === reviewStep && (
          <VisitReview scope={scope} mode={mode} person={person} customerId={customerId} visit={visit} />
        )}
        {step === payStep && (
          <>
            <h2>Payment</h2>
            <p className="sub">Charge the category price, or change the amount.</p>
            <div className="grid">
              <label>Amount<input type="number" inputMode="decimal" min="0" value={visit.amount} onChange={(event) => setVisitField("amount", event.target.value)} placeholder="800" /></label>
              <label>Pay by
                <select value={visit.method} onChange={(event) => setVisitField("method", event.target.value)}>
                  <option value="cash">cash</option>
                  <option value="upi">upi</option>
                  <option value="card">card</option>
                </select>
              </label>
              <label>Payment
                <select value={visit.pay_status} onChange={(event) => setVisitField("pay_status", event.target.value)}>
                  {["pending", "paid", "failed", "refunded"].map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
              </label>
              <label>Reference<input value={visit.reference_no} onChange={(event) => setVisitField("reference_no", event.target.value)} placeholder="UPI or receipt number" /></label>
            </div>
          </>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="act">
          <Link className="btn g" to={back}>Cancel</Link>
          <div className="act-right">
            {step > 0 && <button className="btn back" type="button" onClick={() => { setError(""); setStep((value) => value - 1) }}>Back</button>}
            <button className="btn p" type="button" onClick={goNext}>{step === payStep ? "Save visit" : step === reviewStep ? "Continue to payment" : "Continue"}</button>
          </div>
        </div>
      </section>
    </form>
  )
}
