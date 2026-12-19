import { Link, useParams } from "react-router-dom"
import EmptyState from "../components/EmptyState.jsx"
import Pill from "../components/Pill.jsx"
import { inr } from "../lib/format.js"

export default function ServiceView({ rows }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  if (!row) return <EmptyState text="That service is not on this business." to="/services" label="Back to services" />
  const chips = [
    ["Name", row.name],
    ["Type", row.type],
    ["Duration", `${row.duration_minutes} min`],
    ["Price", inr(row.price)],
    ["Status", row.status],
  ]
  return (
    <div className="visit">
      <p className="crumb"><Link to="/services">Service</Link> / {row.name}</p>
      <header className="visit-head">
        <div>
          <h1>{row.name}</h1>
          <p className="visit-meta">{row.type} · {row.duration_minutes} min</p>
        </div>
        <div className="visit-actions">
          <Pill value={row.status} />
          <Link className="btn back" to="/services">Back</Link>
          <Link className="btn" to={`/services/${row._id}/edit`}>Edit</Link>
        </div>
      </header>
      <div className="view-chips">
        {chips.map(([label, value]) => (
          <article key={label} className="view-chip">
            <span>{label}</span>
            {label === "Status" ? <Pill value={value} /> : <strong>{value}</strong>}
          </article>
        ))}
      </div>
    </div>
  )
}
