import { Link } from "react-router-dom"
import { FiArrowLeft, FiArrowRight, FiCheck } from "react-icons/fi"
import { Crumbs } from "./PageHeader.jsx"

export function WizardHead({ to, section, title, labels, step, onJump }) {
  const progress = `${((step + 1) / labels.length) * 100}%`
  return (
    <div className="wizard-head">
      <Crumbs to={to} section={section} current={title} />
      <div className="wizard-title-row">
        <h1>{title}</h1>
        <span className="step-count">Step {step + 1} of {labels.length}<span className="step-count-label"> · {labels[step]}</span></span>
      </div>
      <ol className="stepper" aria-label="Progress">
        {labels.map((label, index) => {
          const state = index === step ? "on" : index < step ? "done" : ""
          return (
            <li key={label} className={state} aria-current={index === step ? "step" : undefined}>
              {index < step && onJump ? (
                <button type="button" onClick={() => onJump(index)} aria-label={`Go back to ${label}`}>
                  <i><FiCheck aria-hidden="true" /></i>
                  <span>{label}</span>
                </button>
              ) : (
                <span className="stepper-item">
                  <i>{index < step ? <FiCheck aria-hidden="true" /> : index + 1}</i>
                  <span>{label}</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
      <div className="step-progress" aria-hidden="true"><span style={{ width: progress }} /></div>
    </div>
  )
}

export function StepIntro({ title }) {
  return (
    <div className="step-intro">
      <h2>{title}</h2>
    </div>
  )
}

export function WizardActions({ back, step, last, finishLabel, nextLabel = "Continue", onBack, onNext }) {
  return (
    <div className="act">
      <Link className="btn g" to={back}>Cancel</Link>
      <div className="act-right">
        {step > 0 && (
          <button className="btn back" type="button" aria-label="Back" onClick={onBack}>
            <FiArrowLeft aria-hidden="true" />
            <span className="back-label">Back</span>
          </button>
        )}
        <button className="btn p" type="button" onClick={onNext}>
          {last ? finishLabel : nextLabel}
          {last ? <FiCheck aria-hidden="true" /> : <FiArrowRight aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
