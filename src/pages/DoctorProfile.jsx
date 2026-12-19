import { useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import EmptyState from "../components/EmptyState.jsx"
import { dateOnly, indiaClock, initials, istStamp, minutesLabel, toMinutes, ymdWeekday } from "../lib/format.js"

export default function DoctorProfile({ rows, categories, branches, hours, visits, personId, backTo = "/team", backLabel = "Back", canEdit = true }) {
  const { id } = useParams()
  const person = rows.find((row) => String(row._id) === String(personId || id))
  const today = istStamp(new Date()).ymd
  const [cursor, setCursor] = useState(() => {
    const [year, month] = today.split("-").map(Number)
    return { year, month }
  })
  const [picked, setPicked] = useState(null)
  const [params] = useSearchParams()
  const branchFilter = params.get("branch") || ""
  if (!person) return <EmptyState text="That person is not on this team." to={backTo} label={backLabel} />
  const category = categories.find((item) => item._id === person.category_id)
  const duration = Number(category?.duration_minutes || 20)
  const mine = hours.filter((row) => String(row.user_id) === String(person._id))
  const canCheck = person.user_type !== "admin"
  const startPad = new Date(Date.UTC(cursor.year, cursor.month - 1, 1, 12)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const weekday = picked ? ymdWeekday(picked) : ""
  const shifts = picked ? mine.filter((row) => row.entry_type === "availability" && row.status === "active" && row.day_of_week === weekday && (!branchFilter || String(row.branch_id) === branchFilter)) : []
  const leave = picked ? mine.find((row) => row.entry_type === "leave" && row.status === "approved" && picked >= dateOnly(row.start_date) && picked <= dateOnly(row.end_date)) : null

  function toneFor(ymd) {
    const away = mine.some((row) => row.entry_type === "leave" && row.status === "approved" && ymd >= dateOnly(row.start_date) && ymd <= dateOnly(row.end_date))
    if (away) return "leave"
    const dayName = ymdWeekday(ymd)
    const open = mine.some((row) => row.entry_type === "availability" && row.status === "active" && row.day_of_week === dayName && (!branchFilter || String(row.branch_id) === branchFilter))
    return open ? "free" : "busy"
  }

  function slotsFor(shift) {
    const open = toMinutes(shift.start_time)
    const close = toMinutes(shift.end_time)
    const step = Math.max(duration, 15)
    const list = []
    for (let start = open; start + duration <= close; start += step) {
      const taken = (visits || []).some((row) => {
        if (String(row.user_id) !== String(person._id)) return false
        if (!["requested", "confirmed"].includes(row.status)) return false
        const stamp = istStamp(new Date(row.start_time))
        if (stamp.ymd !== picked) return false
        const end = stamp.minutes + Number(row.duration_minutes || duration)
        return start < end && stamp.minutes < start + duration
      })
      const now = istStamp(new Date())
      const past = picked < now.ymd || (picked === now.ymd && start < now.minutes)
      list.push({ start, tone: past || taken ? "busy" : "free" })
    }
    return list
  }

  function shiftMonth(step) {
    const next = new Date(Date.UTC(cursor.year, cursor.month - 1 + step, 1))
    setCursor({ year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 })
  }

  return (
    <div className="profile">
      <div className="page-head">
        <div className="who">
          <span className="avatar lg">{initials(person.name)}</span>
          <div>
            <h1>{person.name}</h1>
            <p>{person.designation || person.user_type}{category ? ` · ${category.name}` : ""} · {person.email}</p>
          </div>
        </div>
        <span className="row">
          <Link className="btn back" to={backTo}>{backLabel}</Link>
          {canEdit && <Link className="btn" to={`/team/${person._id}/edit`}>Edit profile</Link>}
        </span>
      </div>
      {canCheck && (
        <section className="cal-layout">
          <article className="card cal-card">
            <div className="month-bar">
              <button type="button" className="btn light" aria-label="Previous month" onClick={() => shiftMonth(-1)}>Prev</button>
              <strong>{new Date(Date.UTC(cursor.year, cursor.month - 1, 1)).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</strong>
              <button type="button" className="btn light" aria-label="Next month" onClick={() => shiftMonth(1)}>Next</button>
            </div>
            <div className="month-grid big">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => <span key={name} className="dow">{name}</span>)}
              {cells.map((date, index) => {
                if (!date) return <span key={`e-${index}`} />
                const ymd = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(date).padStart(2, "0")}`
                return (
                  <button key={ymd} type="button" className={`cal-day ${toneFor(ymd)} ${picked === ymd ? "picked" : ""}`} aria-label={ymd} aria-pressed={picked === ymd} onClick={() => setPicked(ymd)}>
                    {date}
                  </button>
                )
              })}
            </div>
            <p className="legend"><i className="free" /> Available <i className="busy" /> Not available <i className="leave" /> Leave</p>
          </article>
          <article className="card">
            <h2>{picked ? `${picked} · ${weekday}` : "Pick a date"}</h2>
            {!picked && <p className="empty" role="status">Click a green date to see the times the patient can book.</p>}
            {leave && <p className="empty" role="status">On leave ({leave.leave_type || "leave"}). No times this day.</p>}
            {picked && !leave && !shifts.length && <p className="empty" role="status">Not available this day.</p>}
            {picked && !leave && shifts.map((row) => {
              const branch = branches.find((item) => item._id === row.branch_id)
              return (
                <div key={row._id} className="day-body">
                  <strong>{branch?.name || "Branch"}</strong>
                  <div className="slot-grid">
                    {slotsFor(row).map((slot) => (
                      <span key={slot.start} className={`slot ${slot.tone}`}>{indiaClock(minutesLabel(slot.start))}</span>
                    ))}
                  </div>
                </div>
              )
            })}
          </article>
        </section>
      )}
      {!canCheck && <p className="empty" role="status">Clinic admins run the desk. They are not booked, so there is no schedule to check.</p>}
    </div>
  )
}
