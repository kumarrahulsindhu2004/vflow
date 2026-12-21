import { Link } from "react-router-dom"
import EmptyState from "./EmptyState.jsx"
import Pill from "./Pill.jsx"
import { clock } from "../lib/format.js"

function dayLabel(iso) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).format(new Date(iso))
}

export function Panel({ title, sub, link, linkLabel = "View all", children, className = "" }) {
  return (
    <article className={`panel ${className}`}>
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {link && <Link className="panel-link" to={link}>{linkLabel}</Link>}
      </div>
      {children}
    </article>
  )
}

export function ScheduleList({ rows, describe, hrefFor, onOpen, empty }) {
  if (!rows.length) return empty
  return (
    <ul className="sched">
      {rows.map((row) => {
        const info = describe(row)
        const body = (
          <>
            <span className="sched-when">
              <b>{clock(row.start_time)}</b>
              <small>{dayLabel(row.start_time)}</small>
            </span>
            <span className="sched-main">
              <strong>{info.title}</strong>
              <span>{info.line}</span>
            </span>
            <span className="sched-meta">
              {info.aside && <span className="sched-aside">{info.aside}</span>}
              <Pill value={row.status} />
            </span>
          </>
        )
        return (
          <li key={row._id}>
            {onOpen
              ? <button className="sched-row" type="button" onClick={() => onOpen(row)}>{body}</button>
              : <Link className="sched-row" to={hrefFor(row)}>{body}</Link>}
          </li>
        )
      })}
    </ul>
  )
}

export function BarList({ items, empty, valueLabel }) {
  if (!items.length) return empty || <EmptyState compact text="Nothing to show yet." />
  const max = Math.max(...items.map((item) => item.value), 1)
  return (
    <ul className="bar-list" aria-label={valueLabel}>
      {items.map((item) => {
        const body = (
          <>
            <span className="bar-list-top">
              <span className="bar-list-name">{item.label}</span>
              <b>{item.display}</b>
            </span>
            <span className="bar-track" aria-hidden="true"><span style={{ width: `${Math.max((item.value / max) * 100, item.value ? 4 : 0)}%` }} /></span>
            {item.sub && <small>{item.sub}</small>}
          </>
        )
        return (
          <li key={item.id}>
            {item.to ? <Link className="bar-list-row" to={item.to}>{body}</Link>
              : item.onOpen ? <button className="bar-list-row" type="button" onClick={item.onOpen}>{body}</button>
                : <div className="bar-list-row">{body}</div>}
          </li>
        )
      })}
    </ul>
  )
}
