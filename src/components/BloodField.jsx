import { FiCheck } from "react-icons/fi"
import { GiWaterDrop } from "react-icons/gi"
import { BLOOD_GROUPS } from "../lib/patients.js"

function toneFor(group) {
  if (group === "Unknown") return "unknown"
  if (group.startsWith("AB")) return "ab"
  return group[0].toLowerCase()
}

export default function BloodField({ value, onChange, showLabel = true }) {
  return (
    <div className="blood-pick full">
      {showLabel && <span className="cap">Blood group</span>}
      <div className="blood-opts" role="radiogroup" aria-label="Blood group">
        {BLOOD_GROUPS.map((group) => (
          <label key={group} className={`tone-${toneFor(group)}${value === group ? " on" : ""}`}>
            <input type="radio" name="blood_group" checked={value === group} onChange={() => onChange(group)} />
            <span className="blood-ico" aria-hidden="true"><GiWaterDrop /></span>
            <b>{group === "Unknown" ? "Unknown" : group}</b>
            {value === group && <FiCheck className="pick-tick" aria-hidden="true" />}
          </label>
        ))}
      </div>
    </div>
  )
}
