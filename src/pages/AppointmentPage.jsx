import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiCalendar, FiChevronRight, FiEdit2, FiPlus } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { Segmented, SearchField } from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { branchAddress, clock, indiaDate, initials, inr, ist, istStamp } from "../lib/format.js"
import { activateRow } from "../lib/nav.js"

const SOURCE = { whatsapp: "WhatsApp", call: "Phone call", website: "Website", admin: "Front desk" }

function visitDay(row) {
  return istStamp(new Date(row.start_time)).ymd
}

function dayRank(ymd, today) {
  if (ymd === today) return 0
  if (ymd > today) return 1
  return 2
}

function shortDay(iso) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).format(new Date(iso))
}

export default function AppointmentPage({ rows, branches, users = [], customers = [], nameOf, query, setQuery, canBook = true, canEdit = true }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const [filter, setFilter] = useState("")
  const [branchId, setBranchId] = useState("")
  const [doctorId, setDoctorId] = useState("")
  const [dateFilter, setDateFilter] = useState("")
  const needle = query.trim().toLowerCase()
  const today = istStamp(new Date()).ymd
  const doctors = users.filter((row) => row.user_type === "doctor" || rows.some((visit) => String(visit.user_id) === String(row._id)))
  const patientAge = (id) => {
    const person = customers.find((row) => String(row._id) === String(id))
    return person && (person.age === 0 || person.age) ? `${person.age} yrs` : ""
  }
  const visible = rows.filter((row) => {
    if (branchId && String(row.branch_id) !== branchId) return false
    if (doctorId && String(row.user_id) !== doctorId) return false
    if (dateFilter && visitDay(row) !== dateFilter) return false
    const text = `${nameOf.customer(row.customer_id)} ${nameOf.user(row.user_id)} ${nameOf.branch(row.branch_id)} ${nameOf.category(row.category_id)} ${row.status} ${ist(row.start_time)}`.toLowerCase()
    return text.includes(needle)
  })
  const counts = {
    today: visible.filter((row) => visitDay(row) === today).length,
    upcoming: visible.filter((row) => visitDay(row) > today).length,
    past: visible.filter((row) => visitDay(row) < today).length,
  }
  const filters = [
    { id: "", label: "All", count: visible.length },
    { id: "today", label: "Today", count: counts.today },
    { id: "upcoming", label: "Upcoming", count: counts.upcoming },
    { id: "past", label: "Past", count: counts.past },
  ]
  const shown = visible
    .filter((row) => {
      const ymd = visitDay(row)
      if (filter === "today") return ymd === today
      if (filter === "upcoming") return ymd > today
      if (filter === "past") return ymd < today
      return true
    })
    .slice()
    .sort((a, b) => {
      const dayA = visitDay(a)
      const dayB = visitDay(b)
      const rank = dayRank(dayA, today) - dayRank(dayB, today)
      if (rank) return rank
      if (dayA !== dayB) return dayA < today ? dayB.localeCompare(dayA) : dayA.localeCompare(dayB)
      return new Date(a.start_time) - new Date(b.start_time)
    })
  const groups = []
  for (const row of shown) {
    const ymd = visitDay(row)
    const last = groups[groups.length - 1]
    if (!last || last.ymd !== ymd) groups.push({ ymd, label: ymd === today ? `Today · ${indiaDate(row.start_time)}` : indiaDate(row.start_time), rows: [row] })
    else last.rows.push(row)
  }
  const filtered = Boolean(needle || filter || branchId || doctorId || dateFilter)
  const emptyText = filtered
    ? "No appointment matches. Try another search or switch the filter."
    : canBook ? "No appointments yet. Book the first visit to start the schedule." : "No appointments are booked with you yet."
  const emptyAction = filtered || !canBook ? undefined : "/appointments/new"
  const empty = <EmptyState icon={FiCalendar} text={emptyText} to={emptyAction} label={emptyAction ? "Book appointment" : undefined} />

  return (
    <div className="page list-page visit-page">
      <PageHeader
        section
        title="Appointments"
        sub={`${rows.length} in total · ${counts.today} today · ${counts.upcoming} upcoming`}
        actions={canBook ? <Link className="btn" to="/appointments/new"><FiPlus aria-hidden="true" />Book appointment</Link> : null}
      />
      <div className="list-bar visit-bar">
        <SearchField value={query} onChange={setQuery} placeholder="Search patient, doctor, branch or status" />
        <select className="filter-select" aria-label="Filter by branch" value={branchId} onChange={(event) => setBranchId(event.target.value)}>
          <option value="">All branches</option>
          {branches.map((row) => <option key={row._id} value={String(row._id)}>{row.name}</option>)}
        </select>
        <select className="filter-select" aria-label="Filter by doctor" value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
          <option value="">All doctors</option>
          {doctors.map((row) => <option key={row._id} value={String(row._id)}>{row.name}</option>)}
        </select>
        <input className="filter-select filter-date" type="date" aria-label="Filter by date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} />
        <Segmented items={filters} value={filter} onChange={setFilter} label="Filter appointments" />
      </div>
      <article className="card visit-desk">
        {!shown.length ? empty : (
          <table className="stack-table">
            <thead>
              <tr><th>Date &amp; time</th><th>Patient</th><th>Doctor</th><th>Branch</th><th>Source</th><th className="num">Fee</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((row) => {
                const age = patientAge(row.customer_id)
                return (
                <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/appointments/${row._id}`)} onKeyDown={activateRow(navigate, `/appointments/${row._id}`)}>
                  <td data-label="Date & time">
                    <span className={`cell-when${visitDay(row) === today ? " is-today" : ""}`}>
                      <b>{visitDay(row) === today ? "Today" : shortDay(row.start_time)}</b>
                      <small>{clock(row.start_time)} · {row.duration_minutes} min</small>
                    </span>
                  </td>
                  <td data-label="Patient">
                    <span className="cell-person">
                      <span className="avatar xs" aria-hidden="true">{initials(nameOf.customer(row.customer_id))}</span>
                      <span>
                        <strong>{nameOf.customer(row.customer_id)}</strong>
                        {age && <span className="sub">{age}</span>}
                      </span>
                    </span>
                  </td>
                  <td data-label="Doctor">{nameOf.user(row.user_id)}<span className="sub">{nameOf.category(row.category_id)}</span></td>
                  <td data-label="Branch">{nameOf.branch(row.branch_id)}<span className="sub">{branchAddress(branches, row.branch_id)}</span></td>
                  <td data-label="Source">{SOURCE[row.booking_source] || row.booking_source}</td>
                  <td data-label="Fee" className="num">{row.follow_up ? <span className="muted">Follow-up</span> : inr(row.price)}</td>
                  <td data-label="Status"><Pill value={row.status} /></td>
                  <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                      id={row._id}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "View", to: `/appointments/${row._id}` },
                        ...(canEdit ? [{ label: "Edit", to: `/appointments/${row._id}/edit` }] : []),
                      ]}
                    />
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </article>
      <section className="visit-mobile" aria-label="Appointment list">
        {groups.map((group) => (
          <div key={group.ymd} className="visit-group">
            <h2>{group.label}<span>{group.rows.length}</span></h2>
            <ul>
              {group.rows.map((row) => (
                <li key={row._id}>
                  <article className={`visit-row${canEdit ? "" : " no-edit"}`}>
                    <Link className="visit-row-main" to={`/appointments/${row._id}`}>
                      <span className="visit-time">
                        <b>{clock(row.start_time)}</b>
                        <small>{row.duration_minutes} min</small>
                      </span>
                      <span className="visit-row-copy">
                        <strong>{nameOf.customer(row.customer_id)}{patientAge(row.customer_id) ? ` · ${patientAge(row.customer_id)}` : ""}</strong>
                        <span>{nameOf.user(row.user_id)} · {nameOf.category(row.category_id)}</span>
                        <span className="visit-tags">
                          <Pill value={row.status} />
                          <em>{nameOf.branch(row.branch_id)}</em>
                          <em>{row.follow_up ? "Follow-up" : inr(row.price)}</em>
                        </span>
                      </span>
                      <FiChevronRight className="visit-go" aria-hidden="true" />
                    </Link>
                    {canEdit && (
                      <Link className="visit-row-edit" to={`/appointments/${row._id}/edit`} aria-label={`Edit appointment for ${nameOf.customer(row.customer_id)}`}>
                        <FiEdit2 aria-hidden="true" />
                      </Link>
                    )}
                  </article>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!shown.length && empty}
      </section>
    </div>
  )
}
