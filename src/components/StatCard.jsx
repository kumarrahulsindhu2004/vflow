import { Link } from "react-router-dom"

export default function StatCard({ to, label, value, hint, Icon }) {
  return (
    <Link className="stat" to={to} aria-label={hint ? `${label}: ${value}. ${hint}` : `${label}: ${value}`}>
      <span className="stat-ico" aria-hidden="true">{Icon && <Icon />}</span>
      <span className="stat-label">{label}</span>
      <b>{value}</b>
      {hint && <small>{hint}</small>}
    </Link>
  )
}
