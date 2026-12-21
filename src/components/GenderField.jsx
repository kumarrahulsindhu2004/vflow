import { FaFemale, FaMale, FaUser } from "react-icons/fa"
import { FiCheck } from "react-icons/fi"

const GENDERS = [
  ["male", "Male", FaMale],
  ["female", "Female", FaFemale],
  ["other", "Other", FaUser],
]

export default function GenderField({ value, onChange }) {
  return (
    <div className="gender-pick">
      <span className="cap">Gender</span>
      <div className="gender-opts" role="radiogroup" aria-label="Gender">
        {GENDERS.map(([id, label, Icon]) => (
          <label key={id} className={`tone-${id}${value === id ? " on" : ""}`}>
            <input type="radio" name="gender" checked={value === id} onChange={() => onChange(id)} />
            <span className="gender-ico" aria-hidden="true"><Icon /></span>
            {label}
            {value === id && <FiCheck className="pick-tick" aria-hidden="true" />}
          </label>
        ))}
      </div>
    </div>
  )
}
