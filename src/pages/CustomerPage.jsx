import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiChevronRight, FiEdit2, FiUser, FiUserPlus } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { Segmented, SearchField } from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { activateRow } from "../lib/nav.js"
import { conditionText } from "../lib/patients.js"
import { personInitials } from "./TeamPage.jsx"

const SOURCE = { whatsapp: "WhatsApp", call: "Phone call", website: "Website", admin: "Front desk" }

function hasConditions(row) {
  const list = row.known_conditions || []
  return list.length > 0 && !list.includes("none")
}

function ageLabel(row) {
  return row.age === 0 || row.age ? `${row.age} yrs` : ""
}

function genderLabel(value) {
  if (!value) return ""
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export default function CustomerPage({ rows, query, setQuery, canAdd = true, canEdit = true }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const [filter, setFilter] = useState("")
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => `${row.name} ${row.phone} ${row.email || ""} ${row.blood_group || ""} ${conditionText(row)}`.toLowerCase().includes(needle))
  const shown = visible.filter((row) => filter !== "conditions" || hasConditions(row))
  const flagged = rows.filter(hasConditions).length
  const filters = [
    { id: "", label: "All", count: visible.length },
    { id: "conditions", label: "Known conditions", count: visible.filter(hasConditions).length },
  ]
  const filtered = Boolean(needle || filter)
  const empty = (
    <EmptyState
      icon={FiUser}
      text={filtered ? "No patient matches. Try a different name or phone number." : canAdd ? "No patients yet. Add the first patient, or book an appointment for someone new." : "No patients have booked with you yet."}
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
      <div className="list-bar">
        <SearchField value={query} onChange={setQuery} placeholder="Search name, phone, blood group or condition" />
        <Segmented items={filters} value={filter} onChange={setFilter} label="Filter patients" />
      </div>
      <article className="card patient-desk">
        {!shown.length ? empty : (
          <table className="stack-table">
            <thead>
              <tr><th>Name</th><th>Phone</th><th>Age</th><th>Blood group</th><th>Known conditions</th><th>Source</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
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
                  <td data-label="Age">{row.age === 0 || row.age ? row.age : <span className="muted">—</span>}</td>
                  <td data-label="Blood group">{row.blood_group ? <span className="tag">{row.blood_group}</span> : <span className="muted">—</span>}</td>
                  <td data-label="Known conditions">{hasConditions(row) ? <span className="cond-text">{conditionText(row)}</span> : <span className="muted">{conditionText(row) === "None" ? "None" : "—"}</span>}</td>
                  <td data-label="Source">{SOURCE[row.source] || row.source || "—"}</td>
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
