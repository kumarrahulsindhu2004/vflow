import { Link } from "react-router-dom"
import EmptyState from "./EmptyState.jsx"
import Pill from "./Pill.jsx"

export default function RecordView({ missing, back, backLabel, crumb, title, meta, status, editTo, fields, canEdit = true }) {
  if (missing) return <EmptyState text={missing} to={back} label={backLabel} />
  return (
    <div className="visit">
      <p className="crumb"><Link to={back}>{crumb}</Link> / {title}</p>
      <header className="visit-head">
        <div>
          <h1>{title}</h1>
          {meta && <p className="visit-meta">{meta}</p>}
        </div>
        <div className="visit-actions">
          {status ? <Pill value={status} /> : null}
          <Link className="btn back" to={back}>Back</Link>
          {canEdit && editTo ? <Link className="btn" to={editTo}>Edit</Link> : null}
        </div>
      </header>
      <article className="visit-card">
        <dl>
          {fields.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value === 0 || value ? value : "—"}</dd></div>
          ))}
        </dl>
      </article>
    </div>
  )
}
