import { useEffect, useState } from "react"
import { clockLabel, indiaClock, istStamp, minutesLabel, toMinutes } from "../lib/format.js"
import { dayWindows, slotTone } from "../lib/schedule.js"

export function AvailabilityField({ value, scope, userId, branchId, categoryId, onChange }) {
  const [open, setOpen] = useState(false)
  const category = scope.category.find((row) => String(row._id) === String(categoryId))
  const duration = Number(category?.duration_minutes || 20)
  const shown = value ? `${value.slice(0, 10)} ${clockLabel(value.slice(11, 16))}` : "Check availability"
  return (
    <>
      <button className="btn light slot-open" type="button" onClick={() => setOpen(true)}>{shown}</button>
      <input type="hidden" value={value || ""} readOnly />
      {open && (
        <AvailabilityPopup
          scope={scope}
          userId={userId}
          branchId={branchId}
          duration={duration}
          value={value}
          onClose={() => setOpen(false)}
          onPick={(next) => {
            onChange(next)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

export function AvailabilityPopup({ scope, userId, branchId, duration, value, onClose, onPick }) {
  const today = istStamp(new Date()).ymd
  const [cursor, setCursor] = useState(() => {
    const ymd = value ? value.slice(0, 10) : today
    const [year, month] = ymd.split("-").map(Number)
    return { year, month }
  })
  const [day, setDay] = useState(value ? value.slice(0, 10) : today)
  const startPad = new Date(Date.UTC(cursor.year, cursor.month - 1, 1, 12)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const windows = dayWindows(scope, userId, branchId, day)
  const slots = []
  const step = Math.max(duration, 15)
  windows.forEach((row) => {
    const open = toMinutes(row.start_time)
    const close = toMinutes(row.end_time)
    if (open == null || close == null) return
    for (let minute = open; minute + duration <= close; minute += step) {
      if (!slots.includes(minute)) slots.push(minute)
    }
  })
  slots.sort((a, b) => a - b)
  const ready = userId && branchId

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  function shift(step) {
    const next = new Date(Date.UTC(cursor.year, cursor.month - 1 + step, 1))
    setCursor({ year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 })
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal calendar-pop" role="dialog" aria-modal="true" aria-labelledby="availability-title" onClick={(event) => event.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <header>
          <h3 id="availability-title">Availability</h3>
          <button className="icon-x" type="button" aria-label="Close" onClick={onClose}>×</button>
        </header>
        {!ready && <p className="empty" role="status">Choose the branch and the doctor first.</p>}
        {ready && (
          <div className="calendar-body">
            <div className="month-bar">
              <button type="button" className="btn light" aria-label="Previous month" onClick={() => shift(-1)}>Prev</button>
              <strong>{new Date(Date.UTC(cursor.year, cursor.month - 1, 1)).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</strong>
              <button type="button" className="btn light" aria-label="Next month" onClick={() => shift(1)}>Next</button>
            </div>
            <div className="month-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => <span key={name} className="dow">{name}</span>)}
              {cells.map((date, index) => {
                if (!date) return <span key={`e-${index}`} />
                const ymd = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(date).padStart(2, "0")}`
                const tone = slotTone({ ymd, start: 10 * 60, duration, userId, branchId, scope })
                const dayTone = tone === "leave" ? "leave" : tone === "free" ? "has-free" : ""
                return (
                  <button key={ymd} type="button" className={`day ${day === ymd ? "picked" : ""} ${dayTone}`} aria-label={ymd} aria-pressed={day === ymd} onClick={() => setDay(ymd)}>{date}</button>
                )
              })}
            </div>
            <p className="hours-used">
              {windows.length
                ? windows.map((row) => `${row.day_of_week} ${indiaClock(minutesLabel(toMinutes(row.start_time)))} – ${indiaClock(minutesLabel(toMinutes(row.end_time)))}`).join(" · ")
                : "No hours saved for this doctor at this branch on this day."}
            </p>
            <p className="legend"><i className="free" /> Free <i className="busy" /> Past or booked <i className="leave" /> Leave</p>
            <div className="slot-grid">
              {!slots.length && <p className="empty" role="status">No times in this day’s hours.</p>}
              {slots.map((start) => {
                const tone = slotTone({ ymd: day, start, duration, userId, branchId, scope })
                const hhmm = minutesLabel(start)
                return (
                  <button
                    key={start}
                    type="button"
                    className={`slot ${tone}`}
                    disabled={tone !== "free"}
                    onClick={() => onPick(`${day}T${hhmm}`)}
                  >
                    {clockLabel(hhmm)}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
