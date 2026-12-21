import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useToast } from "../components/Toast.jsx"
import { StepIntro, WizardActions, WizardHead } from "../components/Wizard.jsx"
import { build } from "../lib/records.js"
import { blank, focusField, isPhone } from "../lib/validate.js"

export default function BranchWizard({ onSave, back }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [invalid, setInvalid] = useState("")
  const [values, setValues] = useState({ name: "", city: "", address: "", phone: "" })
  const labels = ["Name", "Place", "Contact", "Review"]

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
    if (step === 2 && !blank(values.phone) && !isPhone(values.phone)) return fail("Phone number should have 10 to 13 digits", "phone")
    if (step === labels.length - 1) {
      onSave("branch", build("branch", values))
      navigate(back)
      return
    }
    setStep((value) => value + 1)
  }

  return (
    <form className="wizard book" onSubmit={(event) => event.preventDefault()}>
      <WizardHead to={back} section="Branches" title="New branch" labels={labels} step={step} onJump={(index) => { setInvalid(""); setStep(index) }} />
      <section className="wizard-card step-fill">
        <div className="step-body" key={step}>
          {step === 0 && (
            <>
              <StepIntro title="What is the branch called?" text="Use the name patients know it by, usually the area." />
              <div className="grid">
                <label className="full">Branch name <span className="optional">Optional</span><input name="name" aria-invalid={invalid === "name" || undefined} value={values.name} onChange={(event) => setField("name", event.target.value)} autoCapitalize="words" enterKeyHint="next" placeholder="e.g. Andheri West" /></label>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <StepIntro title="Where is it?" text="The address is shown on receipts and when booking." />
              <div className="grid">
                <label>City<input name="city" value={values.city} onChange={(event) => setField("city", event.target.value)} autoCapitalize="words" enterKeyHint="next" placeholder="e.g. Mumbai" /></label>
                <label className="full">Address<input name="address" value={values.address} onChange={(event) => setField("address", event.target.value)} enterKeyHint="next" placeholder="Building, street, area" /></label>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <StepIntro title="Branch phone" text="Optional. The number patients call to reach this branch." />
              <div className="grid">
                <label className="full">Phone <span className="optional">Optional</span><input name="phone" aria-invalid={invalid === "phone" || undefined} type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(event) => setField("phone", event.target.value)} enterKeyHint="next" placeholder="Landline or mobile" /></label>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <StepIntro title="Review and save" text="Click a finished step above to change anything." />
              <div className="review-grid">
                <article>
                  <h3>Branch</h3>
                  <strong>{values.name || "—"}</strong>
                  <span>{values.city || "City not added"}</span>
                </article>
                <article>
                  <h3>Address and phone</h3>
                  <strong>{values.address || "No address"}</strong>
                  <span>{values.phone || "No phone"}</span>
                </article>
              </div>
            </>
          )}
        </div>
        <WizardActions back={back} step={step} last={step === labels.length - 1} finishLabel="Save branch" onBack={() => { setInvalid(""); setStep((value) => value - 1) }} onNext={goNext} />
      </section>
    </form>
  )
}
