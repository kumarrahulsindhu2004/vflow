import { Link, useParams } from "react-router-dom"
import { FiCalendar, FiEdit2, FiPlus } from "react-icons/fi"
import { ScheduleList } from "../components/DashBlocks.jsx"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { Details } from "../components/RecordView.jsx"
import { inr } from "../lib/format.js"
import { conditionText } from "../lib/patients.js"
import { personInitials } from "./TeamPage.jsx"

const SOURCE = { whatsapp: "WhatsApp", call: "Phone call", website: "Website", admin: "Front desk" }

export default function PatientView({ rows, visits = [], nameOf, canEdit = true }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  if (!row) return <div className="page"><EmptyState title="Patient not found" text="That patient is not on this business." to="/customers" label="Back to patients" /></div>
  const history = visits
    .filter((visit) => String(visit.customer_id) === String(row._id))
    .sort((a, b) => b.start_time.localeCompare(a.start_time))
  const spent = history.filter((visit) => visit.status !== "cancelled").reduce((sum, visit) => sum + Number(visit.price || 0), 0)
  const gender = row.gender ? row.gender.charAt(0).toUpperCase() + row.gender.slice(1) : ""
  const emergency = row.emergency_name || row.emergency_phone ? `${row.emergency_name || "Contact"}${row.emergency_phone ? ` · ${row.emergency_phone}` : ""}` : ""

  return (
    <div className="page detail-page">
      <PageHeader
        crumbs={<Crumbs to="/customers" section="Patients" current={row.name} />}
        lead={<span className="avatar lg" aria-hidden="true">{personInitials(row.name)}</span>}
        title={row.name}
        badge={row.status && row.status !== "active" ? <Pill value={row.status} /> : null}
        sub={[row.phone, row.email].filter(Boolean).join(" · ") || "No contact details"}
        actions={canEdit ? (
          <>
            <Link className="btn light" to={`/customers/${row._id}/edit`}><FiEdit2 aria-hidden="true" />Edit</Link>
            <Link className="btn" to="/appointments/new"><FiPlus aria-hidden="true" />Book appointment</Link>
          </>
        ) : null}
      />
      <section className="summary-strip" aria-label="Patient summary">
        <div><span>Age</span><strong>{row.age === 0 || row.age ? `${row.age} yrs` : "—"}</strong></div>
        <div><span>Gender</span><strong>{gender || "—"}</strong></div>
        <div><span>Blood group</span><strong>{row.blood_group || "—"}</strong></div>
        <div><span>Visits</span><strong>{history.length}<small>{history.length ? ` · ${inr(spent)}` : ""}</small></strong></div>
      </section>
      <div className="detail-grid">
        <section className="panel">
          <div className="panel-head"><h2>Profile</h2></div>
          <Details fields={[
            ["Phone", row.phone],
            ["Email", row.email],
            ["Address", row.address, true],
            ["Known conditions", conditionText(row) === "—" ? "" : conditionText(row), true],
            ["Emergency contact", emergency, true],
            ["First booked via", SOURCE[row.source] || row.source],
          ]} />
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
            describe={(visit) => ({ title: nameOf ? nameOf.category(visit.category_id) : "Visit", line: nameOf ? `${nameOf.user(visit.user_id)} · ${nameOf.branch(visit.branch_id)}` : "", aside: visit.follow_up ? "Follow-up" : inr(visit.price) })}
            hrefFor={(visit) => `/appointments/${visit._id}`}
            empty={<EmptyState icon={FiCalendar} compact text="No appointments yet." />}
          />
        </section>
      </div>
    </div>
  )
}
