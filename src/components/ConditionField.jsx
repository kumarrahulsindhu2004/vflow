import { useState } from "react"
import { CONDITIONS, conditionLabel } from "../lib/patients.js"

export default function ConditionField({ selected = [], other = "", onChange }) {
  const [pick, setPick] = useState("")
  const showOther = pick === "other" || selected.includes("other")

  function choose(value) {
    setPick(value)
    if (!value) return
    if (value === "none") {
      onChange({ known_conditions: ["none"], condition_other: "" })
      setPick("")
      return
    }
    const next = selected.filter((item) => item !== "none" && item !== value)
    next.push(value)
    onChange({
      known_conditions: next,
      condition_other: value === "other" || selected.includes("other") ? other : "",
    })
    if (value !== "other") setPick("")
  }

  function remove(value) {
    onChange({
      known_conditions: selected.filter((item) => item !== value),
      condition_other: value === "other" ? "" : other,
    })
    if (value === "other") setPick("")
  }

  return (
    <div className="cond-field full">
      <label>Known conditions
        <select value={pick} onChange={(event) => choose(event.target.value)}>
          <option value="">Choose a condition</option>
          <option value="none">None</option>
          {CONDITIONS.map(([id, label]) => (
            <option key={id} value={id} disabled={selected.includes(id)}>{label}</option>
          ))}
        </select>
      </label>
      {selected.length > 0 && (
        <div className="cond-list">
          {selected.map((id) => (
            <button key={id} type="button" className="cond-chip" onClick={() => remove(id)}>
              {id === "other" ? (other ? `Other: ${other}` : "Other") : conditionLabel(id)}
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
      {showOther && (
        <label>Other condition or disease
          <input
            value={other}
            onChange={(event) => onChange({
              known_conditions: selected.includes("other") ? selected : [...selected.filter((item) => item !== "none"), "other"],
              condition_other: event.target.value,
            })}
            placeholder="Type the condition"
          />
        </label>
      )}
    </div>
  )
}
