import { Link } from "react-router-dom"
import { FiArrowLeft, FiInbox, FiPlus } from "react-icons/fi"

export default function EmptyState({ text, title, to, label, icon: Icon = FiInbox, compact = false }) {
  return (
    <div className={`empty${compact ? " compact" : ""}`} role="status">
      {!compact && <span className="empty-ico" aria-hidden="true"><Icon /></span>}
      {title && <strong>{title}</strong>}
      <p>{text}</p>
      {to && label && (
        <Link className="btn light" to={to}>
          {/^back\b/i.test(label) ? <FiArrowLeft aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
          {label}
        </Link>
      )}
    </div>
  )
}
