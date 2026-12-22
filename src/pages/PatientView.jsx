import { Link, useParams } from "react-router-dom"
import { FaFemale, FaMale, FaUser } from "react-icons/fa"
import { FiCalendar, FiDroplet, FiEdit2, FiMail, FiPhone, FiPlus } from "react-icons/fi"
import { ScheduleList } from "../components/DashBlocks.jsx"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { Details } from "../components/RecordView.jsx"
import { clock, indiaDate, inr } from "../lib/format.js"
import { SOURCE_LABEL, ageValue, conditionLabel, hasConditions } from "../lib/patients.js"
import { personInitials } from "./TeamPage.jsx"

function genderLabel(value) {
  if (!value) return ""
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function conditionChips(row) {
  const list = row?.known_conditions || []
  if (!list.length || list.includes("none")) return []
  return list.flatMap((id) => {
    if (id !== "other") return [conditionLabel(id)]
    const extra = String(row.condition_other || "").split(",").map((item) => item.trim()).filter(Boolean)
    return extra.length ? extra : ["Other"]
  })
}

function nextVisit(history) {
  const now = Date.now()
  return history
    .filter((row) => !["cancelled", "no_show"].includes(row.status) && new Date(row.start_time).getTime() >= now)
    .slice()
    .sort((a, b) => a.start_time.localeCompare(b.start_time))[0]
}

export default function PatientView({ rows, visits = [], nameOf, canEdit = true }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  if (!row) return <div className="page"><EmptyState title="Patient not found" text="That patient is not on this business." to="/customers" label="Back to patients" /></div>
  const history = visits
    .filter((visit) => String(visit.customer_id) === String(row._id))
    .sort((a, b) => b.start_time.localeCompare(a.start_time))
  const spent = history.filter((visit) => visit.status !== "cancelled").reduce((sum, visit) => sum + Number(visit.price || 0), 0)
  const age = ageValue(row)
  const gender = genderLabel(row.gender)
  const chips = conditionChips(row)
  const upcoming = nextVisit(history)
  const GenderIco = row.gender === "female" ? FaFemale : row.gender === "male" ? FaMale : FaUser
  const sub = [
    row.phone,
    row.email,
    age == null ? "" : `${age} yrs`,
  ].filter(Boolean).join(" · ") || "No contact details"

  return (
    <div className="page detail-page">
      <PageHeader
        crumbs={<Crumbs to="/customers" section="Patients" current={row.name} />}
        lead={<span className="avatar lg" aria-hidden="true">{personInitials(row.name)}</span>}
        title={row.name}
        badge={row.status ? <Pill value={row.status} /> : null}
        sub={sub}
        actions={canEdit ? (
          <>
            <Link className="btn light" to={`/customers/${row._id}/edit`}><FiEdit2 aria-hidden="true" />Edit</Link>
            <Link className="btn" to="/appointments/new"><FiPlus aria-hidden="true" />Book appointment</Link>
          </>
        ) : null}
      />
      <section className="summary-strip visit-strip" aria-label="Patient summary">
        <div><span><FaUser aria-hidden="true" />Age</span><strong>{age == null ? "—" : `${age} yrs`}</strong></div>
        <div><span><GenderIco aria-hidden="true" />Gender</span><strong>{gender || "—"}</strong></div>
        <div><span><FiDroplet aria-hidden="true" />Blood group</span><strong>{row.blood_group || "—"}</strong></div>
        <div>
          <span><FiCalendar aria-hidden="true" />Next visit</span>
          <strong>
            {upcoming
              ? <>{indiaDate(upcoming.start_time)}<small> · {clock(upcoming.start_time)}</small></>
              : "None booked"}
          </strong>
        </div>
      </section>
      <div className="visit-detail-grid">
        <div className="visit-detail-main">
          <section className="panel">
            <div className="panel-head"><h2>Contact</h2></div>
            <Details fields={[
              ["Phone", row.phone ? <a key="p" className="table-link mono" href={`tel:${row.phone}`}><FiPhone aria-hidden="true" /> {row.phone}</a> : ""],
              ["Email", row.email ? <a key="e" className="table-link" href={`mailto:${row.email}`}><FiMail aria-hidden="true" /> {row.email}</a> : ""],
              ["Address", row.address, true],
            ]} />
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Health</h2>
              {row.blood_group && <span className="tag">{row.blood_group}</span>}
            </div>
            {chips.length > 0 ? (
              <ul className="patient-chips" aria-label="Known conditions">
                {chips.map((chip) => <li key={chip}><span className="is-alert">{chip}</span></li>)}
              </ul>
            ) : (
              <p className="muted patient-health-empty">{hasConditions(row) ? "—" : "No known conditions on this record."}</p>
            )}
          </section>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Visit history</h2>
                <p>{history.length ? `${history.length} ${history.length === 1 ? "appointment" : "appointments"}, newest first` : "Appointments for this patient appear here"}</p>
              </div>
            </div>
            <ScheduleList
              rows={history.slice(0, 8)}
              describe={(visit) => ({
                title: nameOf ? nameOf.category(visit.category_id) : "Visit",
                line: nameOf ? `${nameOf.user(visit.user_id)} · ${nameOf.branch(visit.branch_id)}` : "",
                aside: visit.follow_up ? "Follow-up" : inr(visit.price),
              })}
              hrefFor={(visit) => `/appointments/${visit._id}`}
              empty={<EmptyState icon={FiCalendar} compact text="No appointments yet." />}
            />
          </section>
        </div>
        <aside className="visit-detail-side">
          <section className="panel">
            <div className="panel-head"><h2>At this clinic</h2></div>
            <div className="visit-pay-hero">
              <div>
                <span>Visit fees so far</span>
                <strong>{inr(spent)}</strong>
              </div>
              <span className="tag">{history.length} {history.length === 1 ? "visit" : "visits"}</span>
            </div>
            <Details fields={[
              ["Came via", SOURCE_LABEL[row.source] || row.source],
              ["Next visit", upcoming ? (
                <Link key="n" className="table-link" to={`/appointments/${upcoming._id}`}>
                  {indiaDate(upcoming.start_time)} · {clock(upcoming.start_time)}
                </Link>
              ) : ""],
            ]} />
          </section>
        </aside>
      </div>
    </div>
  )
}
