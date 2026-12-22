import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiChevronRight, FiEdit2, FiUser, FiUserPlus } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { SearchField } from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { activateRow } from "../lib/nav.js"
import { BLOOD_GROUPS, CONDITIONS, conditionText } from "../lib/patients.js"
import { personInitials } from "./TeamPage.jsx"

const SOURCE = { whatsapp: "WhatsApp", call: "Phone call", website: "Website", admin: "Front desk" }
const AGE_FILTERS = [
  ["", "All ages"],
  ["0-17", "Under 18"],
  ["18-40", "18 to 40"],
  ["41-60", "41 to 60"],
  ["61+", "61 and over"],
  ["unset", "Age not set"],
]

function hasConditions(row) {
  const list = row.known_conditions || []
  return list.length > 0 && !list.includes("none")
}

function ageValue(row) {
  if (row.age === 0 || row.age) return Number(row.age)
  return null
}

function ageBucket(row) {
  const age = ageValue(row)
  if (age == null || Number.isNaN(age)) return "unset"
  if (age < 18) return "0-17"
  if (age <= 40) return "18-40"
  if (age <= 60) return "41-60"
  return "61+"
}

function ageLabel(row) {
  const age = ageValue(row)
  return age == null ? "" : `${age} yrs`
}

function genderLabel(value) {
  if (!value) return ""
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function matchesCondition(row, condition) {
  if (!condition) return true
  if (condition === "any") return hasConditions(row)
  if (condition === "none") return !hasConditions(row)
  return (row.known_conditions || []).includes(condition)
}

export default function CustomerPage({ rows, query, setQuery, canAdd = true, canEdit = true }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const [ageFilter, setAgeFilter] = useState("")
  const [bloodFilter, setBloodFilter] = useState("")
  const [conditionFilter, setConditionFilter] = useState("")
  const needle = query.trim().toLowerCase()
  const shown = rows.filter((row) => {
    if (ageFilter && ageBucket(row) !== ageFilter) return false
    if (bloodFilter === "unset") {
      if (row.blood_group) return false
    } else if (bloodFilter && row.blood_group !== bloodFilter) return false
    if (!matchesCondition(row, conditionFilter)) return false
    const text = `${row.name} ${row.phone} ${row.email || ""} ${ageValue(row) ?? ""} ${row.blood_group || ""} ${conditionText(row)} ${SOURCE[row.source] || row.source || ""}`.toLowerCase()
    return text.includes(needle)
  })
  const flagged = rows.filter(hasConditions).length
  const filtered = Boolean(needle || ageFilter || bloodFilter || conditionFilter)
  const empty = (
    <EmptyState
      icon={FiUser}
      text={filtered ? "No patient matches. Try a different name, age, blood group or condition." : canAdd ? "No patients yet. Add the first patient, or book an appointment for someone new." : "No patients have booked with you yet."}
      to={filtered || !canAdd ? undefined : "/customers/new"}
      label={filtered || !canAdd ? undefined : "Add patient"}
    />
  )

  return (
    <div className="page list-page patient-page">
      <PageHeader
        section
        title="Patients"
        sub={`${rows.length} on record · ${flagged} with known conditions`}
        actions={canAdd ? <Link className="btn" to="/customers/new"><FiUserPlus aria-hidden="true" />Add patient</Link> : null}
      />
      <div className="list-bar visit-bar">
        <SearchField value={query} onChange={setQuery} placeholder="Search name, phone, blood group or condition" />
        <select className="filter-select" aria-label="Filter by age" value={ageFilter} onChange={(event) => setAgeFilter(event.target.value)}>
          {AGE_FILTERS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
        </select>
        <select className="filter-select" aria-label="Filter by blood group" value={bloodFilter} onChange={(event) => setBloodFilter(event.target.value)}>
          <option value="">All blood groups</option>
          {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
          <option value="unset">Blood group not set</option>
        </select>
        <select className="filter-select" aria-label="Filter by known conditions" value={conditionFilter} onChange={(event) => setConditionFilter(event.target.value)}>
          <option value="">All conditions</option>
          <option value="any">Has a condition</option>
          <option value="none">None</option>
          {CONDITIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <article className="card patient-desk">
        {!shown.length ? empty : (
          <table className="stack-table">
            <thead>
              <tr><th>Name</th><th>Phone</th><th>Age</th><th>Blood group</th><th>Conditions</th><th>Came via</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/customers/${row._id}`)} onKeyDown={activateRow(navigate, `/customers/${row._id}`)}>
                  <td data-label="Name">
                    <span className="cell-person">
                      <span className="avatar xs" aria-hidden="true">{personInitials(row.name)}</span>
                      <span><strong>{row.name}</strong><span className="sub">{row.email || genderLabel(row.gender) || "No email"}</span></span>
                    </span>
                  </td>
                  <td data-label="Phone" className="mono">{row.phone || <span className="muted">None</span>}</td>
                  <td data-label="Age">{ageValue(row) == null ? <span className="muted">—</span> : ageValue(row)}</td>
                  <td data-label="Blood group">{row.blood_group ? <span className="tag">{row.blood_group}</span> : <span className="muted">—</span>}</td>
                  <td data-label="Conditions">{hasConditions(row) ? <span className="cond-text">{conditionText(row)}</span> : <span className="muted">{conditionText(row) === "None" ? "None" : "—"}</span>}</td>
                  <td data-label="Came via">{SOURCE[row.source] || row.source || "—"}</td>
                  <td data-label="Status"><Pill value={row.status} /></td>
                  <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                      id={row._id}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "View", to: `/customers/${row._id}` },
                        ...(canEdit ? [{ label: "Edit", to: `/customers/${row._id}/edit` }] : []),
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
      <section className="patient-mobile" aria-label="Patient directory">
        <ul>
          {shown.map((row) => {
            const chips = [ageLabel(row), genderLabel(row.gender), row.blood_group].filter(Boolean)
            const conditions = hasConditions(row) ? conditionText(row) : ""
            return (
              <li key={row._id}>
                <article className={`patient-card${canEdit ? "" : " no-edit"}`}>
                  <Link className="patient-card-main" to={`/customers/${row._id}`}>
                    <span className="avatar patient-avatar" aria-hidden="true">{personInitials(row.name)}</span>
                    <span className="patient-card-copy">
                      <strong>{row.name}</strong>
                      <span>{row.phone || "No phone"}</span>
                      {chips.length > 0 && (
                        <span className="patient-meta">
                          {chips.map((chip) => <em key={chip}>{chip}</em>)}
                        </span>
                      )}
                      {conditions && <span className="patient-conditions">{conditions}</span>}
                    </span>
                    {row.status && row.status !== "active" && <Pill value={row.status} />}
                    <FiChevronRight className="patient-go" aria-hidden="true" />
                  </Link>
                  {canEdit && (
                    <Link className="patient-card-edit" to={`/customers/${row._id}/edit`} aria-label={`Edit ${row.name}`}>
                      <FiEdit2 aria-hidden="true" />
                    </Link>
                  )}
                </article>
              </li>
            )
          })}
        </ul>
        {!shown.length && empty}
      </section>
    </div>
  )
}
