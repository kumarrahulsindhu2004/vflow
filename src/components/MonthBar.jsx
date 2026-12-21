import { FiChevronLeft, FiChevronRight } from "react-icons/fi"

export function monthLabel(year, month) {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })
}

export function Legend({ items }) {
  return (
    <p className="legend">
      {items.map(([tone, label]) => <span key={tone}><i className={tone} aria-hidden="true" />{label}</span>)}
    </p>
  )
}

export default function MonthBar({ year, month, onShift }) {
  return (
    <div className="month-bar">
      <strong>{monthLabel(year, month)}</strong>
      <div className="month-nav">
        <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => onShift(-1)}><FiChevronLeft aria-hidden="true" /></button>
        <button type="button" className="icon-btn" aria-label="Next month" onClick={() => onShift(1)}><FiChevronRight aria-hidden="true" /></button>
      </div>
    </div>
  )
}
