import { FiCheck, FiChevronDown, FiSearch } from "react-icons/fi"
import { initials } from "../lib/format.js"

export default function PatientSelect({ customers, customerId, query, open, onQuery, onToggle, onPick, invalid }) {
  const selected = customers.find((row) => String(row._id) === String(customerId))
  const visible = customers.filter((row) => `${row.name} ${row.phone}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className="patient-drop">
      <span className="cap">Patient</span>
      <button type="button" name="customer" className={`patient-drop-btn${open ? " open" : ""}`} aria-expanded={open} aria-invalid={invalid || undefined} onClick={onToggle}>
        <span className="avatar sm" aria-hidden="true">{selected ? initials(selected.name) : "?"}</span>
        <span className="patient-drop-copy">
          <b>{selected ? selected.name : "Choose a patient"}</b>
          <span>{selected ? selected.phone || "No phone on record" : `${customers.length} patients on record`}</span>
        </span>
        <FiChevronDown className="patient-drop-caret" aria-hidden="true" />
      </button>
      {open && (
        <div className="patient-drop-panel">
          <div className="search">
            <FiSearch className="search-ico" aria-hidden="true" />
            <input
              className="finder"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Search by name or phone"
              aria-label="Search patients"
              autoFocus
            />
          </div>
          <div className="combo-list" role="listbox" aria-label="Patients">
            {visible.map((row) => {
              const on = String(row._id) === String(customerId)
              return (
                <button
                  key={row._id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={on ? "on" : ""}
                  onClick={() => onPick(String(row._id))}
                >
                  <span className="avatar sm" aria-hidden="true">{initials(row.name)}</span>
                  <span className="combo-copy">
                    <b>{row.name}</b>
                    <span>{row.phone || "No phone"}</span>
                  </span>
                  {on && <FiCheck className="combo-tick" aria-hidden="true" />}
                </button>
              )
            })}
            {!visible.length && <p className="empty compact" role="status">No patient matches “{query}”. Try another name or number, or go back and choose New patient.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
