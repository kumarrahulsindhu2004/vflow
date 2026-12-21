import { Link, useParams } from "react-router-dom"
import { FiEdit2 } from "react-icons/fi"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { ServiceIcon } from "../components/ServiceMark.jsx"
import { inr } from "../lib/format.js"

const TYPE = { speciality: "Speciality", service: "Service", class: "Class" }
const TYPE_HELP = {
  speciality: "A doctor’s area of care. Each visit copies this length and price.",
  service: "A bookable treatment or visit.",
  class: "A group session that several people can book.",
}

export default function ServiceView({ rows }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  if (!row) return <div className="page"><EmptyState title="Service not found" text="That service is not on this business." to="/services" label="Back to services" /></div>
  return (
    <div className="page detail-page">
      <PageHeader
        crumbs={<Crumbs to="/services" section="Services" current={row.name} />}
        lead={<ServiceIcon row={row} className="service-ico lg" />}
        title={row.name}
        badge={<Pill value={row.status} />}
        sub={TYPE_HELP[row.type] || ""}
        actions={<Link className="btn" to={`/services/${row._id}/edit`}><FiEdit2 aria-hidden="true" />Edit</Link>}
      />
      <section className="summary-strip" aria-label="Service summary">
        <div><span>Type</span><strong>{TYPE[row.type] || row.type}</strong></div>
        <div><span>Length</span><strong>{row.duration_minutes} min</strong></div>
        <div><span>Price</span><strong>{inr(row.price)}</strong></div>
        <div><span>Per hour</span><strong>{row.duration_minutes ? inr((Number(row.price) / Number(row.duration_minutes)) * 60) : "—"}</strong></div>
      </section>
    </div>
  )
}
