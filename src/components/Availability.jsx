import { useEffect, useState } from "react"
import { FiCalendar, FiX } from "react-icons/fi"
import MonthBar, { Legend } from "./MonthBar.jsx"
import { clockLabel, indiaClock, istStamp, minutesLabel, toMinutes } from "../lib/format.js"
import { dayWindows, slotTone } from "../lib/schedule.js"

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function shownStamp(value) {
  if (!value) return "Choose date and time"
  const day = new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
  return `${day} · ${clockLabel(value.slice(11, 16))}`
}

export function AvailabilityField({ value, scope, userId, branchId, categoryId, onChange }) {
  const [open, setOpen] = useState(false)
  const category = scope.category.find((row) => String(row._id) === String(categoryId))
  const duration = Number(category?.duration_minutes || 20)
  return (
    <>
      <button className="btn light slot-open" type="button" onClick={() => setOpen(true)}>
        <FiCalendar aria-hidden="true" />
        {shownStamp(value)}
      </button>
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

function durationFor(scope, categoryId) {
  const category = scope.category.find((row) => String(row._id) === String(categoryId))
  return Number(category?.duration_minutes || 20)
}

function slotsForDay(scope, userId, branchId, day, duration) {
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
  return { windows, slots }
}

function hoursLine(windows) {
  if (!windows.length) return "No hours saved for this doctor at this branch on this day."
  return windows.map((row) => `${indiaClock(minutesLabel(toMinutes(row.start_time)))} – ${indiaClock(minutesLabel(toMinutes(row.end_time)))}`).join(" · ")
}

function monthCells(cursor) {
  const startPad = new Date(Date.UTC(cursor.year, cursor.month - 1, 1, 12)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()
  return [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
}

function shiftCursor(cursor, step) {
  const next = new Date(Date.UTC(cursor.year, cursor.month - 1 + step, 1))
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 }
}

export function DateCalendar({ scope, userId, branchId, categoryId, value, onChange }) {
  const today = istStamp(new Date()).ymd
  const duration = durationFor(scope, categoryId)
  const [cursor, setCursor] = useState(() => {
    const ymd = value || today
    const [year, month] = ymd.split("-").map(Number)
    return { year, month }
  })
  const cells = monthCells(cursor)
  const ready = userId && branchId

  if (!ready) return <p className="empty compact" role="status">Choose the branch and the doctor first.</p>

  return (
    <div className="calendar-body book-calendar book-cal">
      <MonthBar year={cursor.year} month={cursor.month} onShift={(step) => setCursor((current) => shiftCursor(current, step))} />
      <div className="month-grid">
        {DOW.map((name) => <span key={name} className="dow">{name}</span>)}
        {cells.map((date, index) => {
          if (!date) return <span key={`e-${index}`} />
          const ymd = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(date).padStart(2, "0")}`
          const tone = slotTone({ ymd, start: 10 * 60, duration, userId, branchId, scope })
          const dayTone = tone === "leave" ? "leave" : tone === "free" ? "has-free" : ""
          const past = ymd < today
          return (
            <button
              key={ymd}
              type="button"
              className={`day ${value === ymd ? "picked" : ""} ${dayTone}${past ? " past" : ""}${ymd === today ? " today" : ""}`}
              aria-label={ymd}
              aria-pressed={value === ymd}
              disabled={past}
              onClick={() => onChange(ymd)}
            >
              {date}
            </button>
          )
        })}
      </div>
      <Legend items={[["free", "Has open times"], ["leave", "On leave"]]} />
    </div>
  )
}

export function TimeSlots({ scope, userId, branchId, categoryId, day, value, onChange }) {
  if (!userId || !branchId) return <p className="empty compact" role="status">Choose the branch and the doctor first.</p>
  if (!day) {
    return (
      <div className="book-when-slots is-wait">
        <FiCalendar className="wait-ico" aria-hidden="true" />
        <p className="empty compact" role="status">Pick a date on the calendar to see open times.</p>
      </div>
    )
  }

  const duration = durationFor(scope, categoryId)
  const { windows, slots } = slotsForDay(scope, userId, branchId, day, duration)

  return (
    <div className="calendar-body book-calendar book-when-slots">
      <p className="book-when-day">
        {new Date(`${day}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
      </p>
      <p className="hours-used">{hoursLine(windows)} · {duration} min visits</p>
      <div className="slot-grid">
        {!slots.length && <p className="empty compact" role="status">No bookable times on this day. Try another date.</p>}
        {slots.map((start) => {
          const tone = slotTone({ ymd: day, start, duration, userId, branchId, scope })
          const hhmm = minutesLabel(start)
          const stamp = `${day}T${hhmm}`
          return (
            <button
              key={start}
              type="button"
              className={`slot ${tone}${value === stamp ? " picked" : ""}`}
              disabled={tone !== "free"}
              aria-pressed={value === stamp}
              onClick={() => onChange(stamp)}
            >
              {clockLabel(hhmm)}
            </button>
          )
        })}
      </div>
      {slots.length > 0 && <Legend items={[["free", "Open"], ["busy", "Booked or past"]]} />}
    </div>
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
  const cells = monthCells(cursor)
  const { windows, slots } = slotsForDay(scope, userId, branchId, day, duration)
  const ready = userId && branchId

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal calendar-pop" role="dialog" aria-modal="true" aria-labelledby="availability-title" onClick={(event) => event.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <header>
          <h3 id="availability-title">Choose date and time</h3>
          <button className="icon-x" type="button" aria-label="Close" onClick={onClose}><FiX aria-hidden="true" /></button>
        </header>
        {!ready && <p className="empty compact" role="status">Choose the branch and the doctor first.</p>}
        {ready && (
          <div className="calendar-body">
            <MonthBar year={cursor.year} month={cursor.month} onShift={(step) => setCursor((current) => shiftCursor(current, step))} />
            <div className="month-grid">
              {DOW.map((name) => <span key={name} className="dow">{name}</span>)}
              {cells.map((date, index) => {
                if (!date) return <span key={`e-${index}`} />
                const ymd = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(date).padStart(2, "0")}`
                const tone = slotTone({ ymd, start: 10 * 60, duration, userId, branchId, scope })
                const dayTone = tone === "leave" ? "leave" : tone === "free" ? "has-free" : ""
                return (
                  <button key={ymd} type="button" className={`day ${day === ymd ? "picked" : ""} ${dayTone}${ymd === today ? " today" : ""}`} aria-label={ymd} aria-pressed={day === ymd} onClick={() => setDay(ymd)}>{date}</button>
                )
              })}
            </div>
            <p className="hours-used">{hoursLine(windows)}</p>
            <div className="slot-grid">
              {!slots.length && <p className="empty compact" role="status">No bookable times on this day. Try another date.</p>}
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
            <Legend items={[["free", "Open"], ["busy", "Booked or past"], ["leave", "On leave"]]} />
          </div>
        )}
      </div>
    </div>
  )
}
