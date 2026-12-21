import { Link } from "react-router-dom"

export function KpiStrip({ label, children }) {
  return <section className="kpis" aria-label={label}>{children}</section>
}

export default function StatCard({ to, label, value, note, Icon, tone = "brand" }) {
  return (
    <Link className={`kpi tone-${tone}`} to={to}>
      <span className="kpi-label">
        {Icon && <span className="kpi-ico" aria-hidden="true"><Icon /></span>}
        {label}
      </span>
      <strong className="kpi-value">{value}</strong>
      {note && <span className="kpi-note">{note}</span>}
    </Link>
  )
}
