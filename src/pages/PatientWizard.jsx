import { useState } from "react"
import { useNavigate } from "react-router-dom"
import BloodField from "../components/BloodField.jsx"
import ConditionField from "../components/ConditionField.jsx"
import GenderField from "../components/GenderField.jsx"
import HintLine from "../components/HintLine.jsx"
import { useToast } from "../components/Toast.jsx"
import { StepIntro, WizardActions, WizardHead } from "../components/Wizard.jsx"
import { conditionText, emptyPatient, patientPayload } from "../lib/patients.js"
import { hintFor } from "../lib/records.js"
import { blank, focusField, isEmail, isPhone } from "../lib/validate.js"

const SOURCES = [["admin", "Front desk"], ["whatsapp", "WhatsApp"], ["call", "Phone call"], ["website", "Website"]]

export default function PatientWizard({ onSave, back }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [invalid, setInvalid] = useState("")
  const [hints, setHints] = useState({})
  const [person, setPerson] = useState(emptyPatient)
  const labels = ["Basics", "Contact", "Blood", "Conditions", "Review"]

  function setField(key, value) {
    if (invalid === key) setInvalid("")
    setPerson((current) => ({ ...current, [key]: value }))
  }

  function fail(message, field) {
    setInvalid(field)
    toast(message, { tone: "error" })
    focusField(field)
    return false
  }

  function check() {
    if (step === 0) {
      if (person.age !== "" && (Number(person.age) < 0 || Number(person.age) > 120)) return fail("Age must be between 0 and 120", "age")
    }
    if (step === 1) {
      if (!blank(person.phone) && !isPhone(person.phone)) return fail("Phone number should have 10 to 13 digits", "phone")
      if (!blank(person.email) && !isEmail(person.email)) return fail("Enter an email like name@example.com", "email")
    }
    return true
  }

  function goNext() {
    if (!check()) return
    if (step === labels.length - 1) {
      onSave("customer", patientPayload(person))
      navigate(back)
      return
    }
    setStep((value) => value + 1)
  }

  return (
    <form className="wizard book" onSubmit={(event) => event.preventDefault()}>
      <WizardHead to={back} section="Patients" title="New patient" labels={labels} step={step} onJump={(index) => { setInvalid(""); setStep(index) }} />
      <section className="wizard-card step-fill">
        <div className="step-body" key={step}>
          {step === 0 && (
            <>
              <StepIntro title="Who is the patient?" text="Age and gender help the doctor prepare." />
              <div className="grid">
                <label>Full name <span className="optional">Optional</span><input name="name" aria-invalid={invalid === "name" || undefined} value={person.name} onChange={(event) => setField("name", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, name: hintFor(event.target) }))} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="e.g. Rahul Kumar" /><HintLine text={hints.name} /></label>
                <label>Age<input name="age" aria-invalid={invalid === "age" || undefined} type="number" inputMode="numeric" min="0" max="120" value={person.age} onChange={(event) => setField("age", event.target.value)} placeholder="Years" /></label>
                <GenderField value={person.gender} onChange={(value) => setField("gender", value)} />
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <StepIntro title="Contact details" text="Add a phone number so the clinic can reach the patient. It appears on the record and receipts." />
              <div className="grid patient-contact">
                <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={invalid === "phone" || undefined} type="tel" inputMode="tel" autoComplete="tel" value={person.phone} onChange={(event) => setField("phone", event.target.value)} enterKeyHint="next" placeholder="10-digit mobile number" /></label>
                <label>Email <span className="optional">Optional</span><input name="email" aria-invalid={invalid === "email" || undefined} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={person.email} onChange={(event) => setField("email", event.target.value)} onBlur={(event) => setHints((current) => ({ ...current, email: hintFor(event.target) }))} placeholder="name@example.com" /><HintLine text={hints.email} /></label>
                <label className="full">Address <span className="optional">Optional</span><input value={person.address} onChange={(event) => setField("address", event.target.value)} placeholder="House, street, area, city" /></label>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <StepIntro title="Blood group" text="Choose Unknown if the patient is not sure." />
              <BloodField value={person.blood_group} onChange={(value) => setField("blood_group", value)} showLabel={false} />
            </>
          )}
          {step === 3 && (
            <>
              <StepIntro title="Known conditions" text="Select all that apply, or skip if there are none." />
              <ConditionField selected={person.known_conditions} other={person.condition_other} onChange={(patch) => setPerson((current) => ({ ...current, ...patch }))} />
            </>
          )}
          {step === 4 && (
            <>
              <StepIntro title="Review and save" text="Click a finished step above to change anything." />
              <div className="review-grid">
                <article>
                  <h3>Patient</h3>
                  <strong>{person.name || "—"}</strong>
                  <span>{[person.age === 0 || person.age ? `${person.age} yrs` : "", person.gender].filter(Boolean).join(" · ") || "Age and gender not added"}</span>
                </article>
                <article>
                  <h3>Contact</h3>
                  <strong>{person.phone || "—"}</strong>
                  <span>{[person.email, person.address].filter(Boolean).join(" · ") || "No email or address"}</span>
                </article>
                <article>
                  <h3>Health</h3>
                  <strong>{person.blood_group || "Blood group not set"}</strong>
                  <span>{conditionText(person)}</span>
                </article>
                <article>
                  <h3>How they found you</h3>
                  <select aria-label="How they found you" value={person.source} onChange={(event) => setField("source", event.target.value)}>
                    {SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </article>
              </div>
            </>
          )}
        </div>
        <WizardActions back={back} step={step} last={step === labels.length - 1} finishLabel="Save patient" onBack={() => { setInvalid(""); setStep((value) => value - 1) }} onNext={goNext} />
      </section>
    </form>
  )
}
