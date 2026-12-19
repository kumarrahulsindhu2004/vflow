import { Link } from "react-router-dom"

export default function EmptyState({ text, to, label }) {
  return (
    <div className="empty" role="status">
      <p>{text}</p>
      {to && <Link className="btn" to={to}>{label}</Link>}
    </div>
  )
}
