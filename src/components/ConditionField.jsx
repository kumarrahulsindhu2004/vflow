import { useState } from "react"
import { FiActivity, FiDroplet, FiHeart, FiPlus, FiSlash, FiThermometer, FiWind, FiX } from "react-icons/fi"

const OPTIONS = [
  ["none", "None", FiSlash, "none"],
  ["diabetes", "Diabetes", FiActivity, "diabetes"],
  ["bp", "BP", FiThermometer, "bp"],
  ["asthma", "Asthma", FiWind, "asthma"],
  ["heart", "Heart disease", FiHeart, "heart"],
  ["thyroid", "Thyroid", FiActivity, "thyroid"],
  ["kidney", "Kidney issues", FiDroplet, "kidney"],
  ["other", "Other", FiPlus, "other"],
]

function parseOthers(text) {
  return String(text || "").split(",").map((item) => item.trim()).filter(Boolean)
}

export default function ConditionField({ selected = [], other = "", onChange, showLabel = false }) {
  const [draft, setDraft] = useState("")
  const showOther = selected.includes("other")
  const items = parseOthers(other)

  function toggle(id) {
    if (id === "none") {
      setDraft("")
      onChange({ known_conditions: selected.includes("none") ? [] : ["none"], condition_other: "" })
      return
    }
    if (selected.includes(id)) {
      if (id === "other") setDraft("")
      onChange({
        known_conditions: selected.filter((item) => item !== id),
        condition_other: id === "other" ? "" : other,
      })
      return
    }
    onChange({
      known_conditions: [...selected.filter((item) => item !== "none"), id],
      condition_other: other,
    })
  }

  function addOther() {
    const value = draft.trim()
    if (!value) return
    const exists = items.some((item) => item.toLowerCase() === value.toLowerCase())
    const next = exists ? items : [...items, value]
    onChange({
      known_conditions: selected.includes("other") ? selected : [...selected.filter((item) => item !== "none"), "other"],
      condition_other: next.join(", "),
    })
    setDraft("")
  }

  function removeOther(target) {
    const next = items.filter((item) => item !== target)
    onChange({
      known_conditions: selected,
      condition_other: next.join(", "),
    })
  }

  return (
    <div className="cond-field full">
      {showLabel && <span className="cap">Known conditions</span>}
      <div className="cond-opts" role="group" aria-label="Known conditions">
        {OPTIONS.map(([id, label, Icon, tone]) => {
          const order = selected.indexOf(id) + 1
          return (
            <button
              key={id}
              type="button"
              className={`tone-${tone}${order ? " on" : ""}`}
              aria-pressed={order > 0}
              onClick={() => toggle(id)}
            >
              <span className="cond-ico" aria-hidden="true"><Icon /></span>
              <b>{label}</b>
              {order > 0 && <span className="cond-num" aria-hidden="true">{order}</span>}
            </button>
          )
        })}
      </div>
      {showOther && (
        <div className="cond-other">
          <label htmlFor="cond-other-input">Other condition or disease</label>
          <div className="cond-other-row">
            <input
              id="cond-other-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  addOther()
                }
              }}
              placeholder="For example, migraine or PCOS"
            />
            <button type="button" className="btn light" onClick={addOther} disabled={!draft.trim()}>
              <FiPlus aria-hidden="true" />
              Add
            </button>
          </div>
          {items.length > 0 && (
            <ul className="cond-chips" aria-label="Added conditions">
              {items.map((item) => (
                <li key={item}>
                  <span>{item}</span>
                  <button type="button" aria-label={`Remove ${item}`} onClick={() => removeOther(item)}>
                    <FiX aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
