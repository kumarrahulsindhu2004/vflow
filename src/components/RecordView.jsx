import { Link } from "react-router-dom"
import { FiEdit2 } from "react-icons/fi"
import EmptyState from "./EmptyState.jsx"
import PageHeader, { Crumbs } from "./PageHeader.jsx"
import Pill from "./Pill.jsx"

export function Details({ fields }) {
  return (
    <dl className="dl-grid">
      {fields.map(([label, value, wide]) => (
        <div key={label} className={wide ? "wide" : ""}>
          <dt>{label}</dt>
          <dd>{label === "Status" && value ? <Pill value={value} /> : value === 0 || value ? value : <span className="muted">Not added</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function RecordView({ missing, back, backLabel, crumb, title, meta, status, editTo, fields, canEdit = true, heading = "Details", lead }) {
  if (missing) return <div className="page"><EmptyState title="Not found" text={missing} to={back} label={backLabel} /></div>
  return (
    <div className="page detail-page">
      <PageHeader
        crumbs={<Crumbs to={back} section={crumb} current={title} />}
        lead={lead}
        title={title}
        badge={status ? <Pill value={status} /> : null}
        sub={meta}
        actions={canEdit && editTo ? (
          <Link className="btn" to={editTo}>
            <FiEdit2 aria-hidden="true" />
            Edit
          </Link>
        ) : null}
      />
      <section className="panel">
        <div className="panel-head"><h2>{heading}</h2></div>
        <Details fields={fields.filter(([label]) => label !== "Status")} />
      </section>
    </div>
  )
}
