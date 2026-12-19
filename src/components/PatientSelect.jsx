

export default function PatientSelect({ customers, customerId, query, open, onQuery, onToggle, onPick }) {
  const selected = customers.find((row) => String(row._id) === String(customerId))
  const visible = customers.filter((row) => `${row.name} ${row.phone}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className="patient-drop">
      <span className="cap">Select patient</span>
      <button type="button" className="patient-drop-btn" aria-expanded={open} onClick={onToggle}>
        {selected ? <b>{selected.name}</b> : <b>Choose a patient</b>}
        <span>{selected ? selected.phone : "Open to search"}</span>
      </button>
      {open && (
        <div className="patient-drop-panel">
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Search name or phone"
            aria-label="Search patients"
            autoFocus
          />
          <div className="combo-list" role="listbox" aria-label="Patients">
            {visible.map((row) => (
              <button
                key={row._id}
                type="button"
                role="option"
                aria-selected={String(row._id) === String(customerId)}
                className={String(row._id) === String(customerId) ? "on" : ""}
                onClick={() => onPick(String(row._id))}
              >
                <b>{row.name}</b>
                <span>{row.phone}</span>
              </button>
            ))}
            {!visible.length && <p className="empty" role="status">No patient matches that search. Try another name or phone, or add a patient from the Patients list.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
