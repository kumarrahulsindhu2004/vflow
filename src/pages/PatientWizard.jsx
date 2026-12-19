import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiCheck, FiPhone, FiUser, FiUsers } from "react-icons/fi"
import ConditionField from "../components/ConditionField.jsx"
import HintLine from "../components/HintLine.jsx"
import { BLOOD_GROUPS, conditionText, emptyPatient, patientPayload } from "../lib/patients.js"
import { hintFor } from "../lib/records.js"

export default function PatientWizard({ business, onSave, back }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [error, setError] = useState("")
  const [hints, setHints] = useState({})
  const [person, setPerson] = useState(emptyPatient)
  const labels = ["Basics", "Contact", "Health", "Review"]
  const icons = [FiUser, FiPhone, FiUsers, FiCheck]
  const StepIcon = icons[step]

  function setField(key, value) {
    setPerson((current) => ({ ...current, [key]: value }))
  }

  function goNext() {
    setError("")
    if (step === labels.length - 1) {
      onSave("customer", patientPayload(person))
      navigate(back)
      return
    }
    setStep((value) => value + 1)
  }

  return (
    <form className="wizard book" onSubmit={(event) => event.preventDefault()}>
      <p className="crumb"><Link to={back}>Patients</Link> / New patient</p>
      <div className="wizard-title">
        <h1>Add patient</h1>
        <p>{business.name}. You can change these details later.</p>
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
            <h2>Who is the patient?</h2>
            <div className="grid">
              <label className="full">Name<input value={person.name} onChange={(event) => setField("name", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, name: hintFor(event.target) }))} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="Rahul Kumar" /><HintLine text={hints.name} /></label>
              <div className="pair">
                <label>Age<input type="number" inputMode="numeric" min="0" max="120" value={person.age} onChange={(event) => setField("age", event.target.value)} placeholder="32" /></label>
                <label>Gender
                  <select value={person.gender} onChange={(event) => setField("gender", event.target.value)}>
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
        {step === 1 && (
          <>
            <h2>How can the clinic reach them?</h2>
            <div className="grid patient-contact">
              <div className="pair contact-pair">
                <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={person.phone} onChange={(event) => setField("phone", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, phone: hintFor(event.target) }))} enterKeyHint="next" placeholder="9876500101" /><HintLine text={hints.phone} /></label>
                <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={person.email} onChange={(event) => setField("email", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, email: hintFor(event.target) }))} placeholder="rahul@email.com" /><HintLine text={hints.email} /></label>
              </div>
              <label className="full">Address<input value={person.address} onChange={(event) => setField("address", event.target.value)} placeholder="Street, area, city" /></label>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h2>What should the doctor know?</h2>
            <div className="grid">
              <label>Blood group
                <select value={person.blood_group} onChange={(event) => setField("blood_group", event.target.value)}>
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
        {step === 3 && (
          <>
            <h2>Review the patient</h2>
            <p className="sub">Check this before saving. Use Back to change anything.</p>
            <div className="grid">
              <label>Source
                <select value={person.source} onChange={(event) => setField("source", event.target.value)}>
                  {["whatsapp", "website", "call", "admin"].map((source) => (
                    <option key={source} value={source}>{source}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="review-grid">
              <article>
                <h3>Patient</h3>
                <strong>{person.name || "—"}</strong>
                <span>{person.phone || "No phone"}{person.email ? ` · ${person.email}` : ""}{person.age === 0 || person.age ? ` · ${person.age} yrs` : ""}{person.gender ? ` · ${person.gender}` : ""}</span>
              </article>
              <article>
                <h3>Address</h3>
                <strong>{person.address || "—"}</strong>
                <span>{person.source}</span>
              </article>
              <article>
                <h3>Health</h3>
                <strong>{person.blood_group || "Blood group not set"}</strong>
                <span>{conditionText(person)}</span>
              </article>
            </div>
          </>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="act">
          <Link className="btn g" to={back}>Cancel</Link>
          <div className="act-right">
            {step > 0 && <button className="btn back" type="button" onClick={() => { setError(""); setStep((value) => value - 1) }}>Back</button>}
            <button className="btn p" type="button" onClick={goNext}>{step === labels.length - 1 ? "Save patient" : "Continue"}</button>
          </div>
        </div>
      </section>
    </form>
  )
}
