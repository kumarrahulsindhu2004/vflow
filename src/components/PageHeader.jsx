import { Link } from "react-router-dom"
import { FiChevronRight } from "react-icons/fi"

export function Crumbs({ to, section, current }) {
  return (
    <nav className="crumbs no-print" aria-label="Breadcrumb">
      <Link to={to}>{section}</Link>
      <FiChevronRight aria-hidden="true" />
      <span aria-current="page">{current}</span>
    </nav>
  )
}

export default function PageHeader({ title, sub, actions, crumbs, lead, badge, section = false }) {
  if (section) {
    return (
      <header className="page-header is-section">
        <div className="page-header-text">
          <div className="page-title">
            {lead}
            <h1>{title}</h1>
            {badge}
          </div>
        </div>
        {actions && <div className="page-header-actions">{actions}</div>}
      </header>
    )
  }
  return (
    <header className="page-header">
      <div className="page-header-text">
        {crumbs}
        <div className="page-title">
          {lead}
          <h1>{title}</h1>
          {badge}
        </div>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  )
}
