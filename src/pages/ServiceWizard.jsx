import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { FiCheck, FiGrid, FiTag, FiUsers } from "react-icons/fi"
import { useToast } from "../components/Toast.jsx"
import { StepIntro, WizardActions, WizardHead } from "../components/Wizard.jsx"
import { inr } from "../lib/format.js"
import { build } from "../lib/records.js"
import { blank, focusField } from "../lib/validate.js"

const TYPES = [
  ["speciality", "Speciality", "A doctor’s area of care, like General Physician", FiGrid],
  ["service", "Service", "A treatment or visit people book", FiTag],
  ["class", "Class", "A group session with several people", FiUsers],
]

export default function ServiceWizard({ business, onSave, back }) {
  const navigate = useNavigate()
  const toast = useToast()
  const clinic = business?.type !== "salon"
  const [step, setStep] = useState(0)
  const [invalid, setInvalid] = useState("")
  const [values, setValues] = useState({
    name: "",
    type: clinic ? "speciality" : "service",
    duration_minutes: 30,
    price: 500,
  })
  const labels = ["Type", "Name", "Length and price", "Review"]
  const typeName = TYPES.find(([value]) => value === values.type)?.[1] || values.type

  function setField(key, value) {
    if (invalid === key) setInvalid("")
    setValues((current) => ({ ...current, [key]: value }))
  }

  function fail(message, field) {
    setInvalid(field)
    toast(message, { tone: "error" })
    focusField(field)
    return false
  }

  function goNext() {
    if (step === 2 && !(Number(values.duration_minutes) >= 5)) return fail("Length must be at least 5 minutes", "duration_minutes")
    if (step === 2 && values.price !== "" && Number(values.price) < 0) return fail("Enter a price of 0 or more", "price")
    if (step === labels.length - 1) {
      onSave("category", build("category", values))
      navigate(back)
      return
    }
    setStep((value) => value + 1)
  }

  return (
    <form className="wizard book" onSubmit={(event) => event.preventDefault()}>
      <WizardHead to={back} section="Services" title="New service" labels={labels} step={step} onJump={(index) => { setInvalid(""); setStep(index) }} />
      <section className="wizard-card step-fill">
        <div className="step-body" key={step}>
          {step === 0 && (
            <>
              <StepIntro title="What kind of service is this?" text="This decides how it is shown when booking." />
              <div className="opts">
                {TYPES.map(([value, title, text, Icon]) => (
                  <label key={value} className={`opt big ${values.type === value ? "on" : ""}`}>
                    <input type="radio" name="type" checked={values.type === value} onChange={() => setField("type", value)} />
                    <span className="opt-ico" aria-hidden="true"><Icon /></span>
                    <b>{title}</b>
                    <span>{text}</span>
                    {values.type === value && <FiCheck className="pick-tick" aria-hidden="true" />}
                  </label>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <StepIntro title="What is it called?" text="Patients and the team see this name when booking." />
              <div className="grid">
                <label className="full">Name <span className="optional">Optional</span><input name="name" aria-invalid={invalid === "name" || undefined} value={values.name} onChange={(event) => setField("name", event.target.value)} autoCapitalize="words" enterKeyHint="next" placeholder={clinic ? "e.g. General Physician" : "e.g. Haircut and styling"} /></label>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <StepIntro title="How long is it, and what does it cost?" text="The length sets the size of each booking slot. The price is filled in when booking." />
              <div className="grid">
                <label>Length (minutes)<input name="duration_minutes" aria-invalid={invalid === "duration_minutes" || undefined} type="number" inputMode="numeric" min="5" step="5" value={values.duration_minutes} onChange={(event) => setField("duration_minutes", event.target.value)} placeholder="e.g. 20" /></label>
                <label>Price (₹)<input name="price" aria-invalid={invalid === "price" || undefined} type="number" inputMode="decimal" min="0" value={values.price} onChange={(event) => setField("price", event.target.value)} placeholder="e.g. 800" /></label>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <StepIntro title="Review and save" text="Click a finished step above to change anything." />
              <div className="review-grid">
                <article>
                  <h3>Service</h3>
                  <strong>{values.name || "—"}</strong>
                  <span>{typeName}</span>
                </article>
                <article>
                  <h3>Length and price</h3>
                  <strong>{values.duration_minutes || "—"} min</strong>
                  <span>{inr(values.price)}</span>
                </article>
              </div>
            </>
          )}
        </div>
        <WizardActions back={back} step={step} last={step === labels.length - 1} finishLabel="Save service" onBack={() => { setInvalid(""); setStep((value) => value - 1) }} onNext={goNext} />
      </section>
    </form>
  )
}
