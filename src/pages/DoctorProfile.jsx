import { useRef, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { FiCalendar, FiEdit2 } from "react-icons/fi"
import EmptyState from "../components/EmptyState.jsx"
import MonthBar, { Legend } from "../components/MonthBar.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { dateOnly, indiaClock, istStamp, minutesLabel, toMinutes, ymdWeekday } from "../lib/format.js"
import { branchNames } from "../lib/schedule.js"
import { personInitials } from "./TeamPage.jsx"

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export default function DoctorProfile({ rows, categories, branches, hours, visits, personId, backTo = "/team", canEdit = true }) {
  const { id } = useParams()
  const person = rows.find((row) => String(row._id) === String(personId || id))
  const today = istStamp(new Date()).ymd
  const [cursor, setCursor] = useState(() => {
    const [year, month] = today.split("-").map(Number)
    return { year, month }
  })
  const [picked, setPicked] = useState(null)
  const timesRef = useRef(null)
  const [params] = useSearchParams()
  const branchFilter = params.get("branch") || ""
  if (!person) return <div className="page"><EmptyState title="Not found" text="That person is not on this team." to={backTo} label="Back to team" /></div>
  const category = categories.find((item) => item._id === person.category_id)
  const duration = Number(category?.duration_minutes || 20)
  const mine = hours.filter((row) => String(row.user_id) === String(person._id))
  const canCheck = person.user_type === "doctor" || mine.some((row) => row.entry_type === "availability")
  const startPad = new Date(Date.UTC(cursor.year, cursor.month - 1, 1, 12)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const weekday = picked ? ymdWeekday(picked) : ""
  const shifts = picked ? mine.filter((row) => row.entry_type === "availability" && row.status === "active" && row.day_of_week === weekday && (!branchFilter || String(row.branch_id) === branchFilter)) : []
  const leave = picked ? mine.find((row) => row.entry_type === "leave" && row.status === "approved" && picked >= dateOnly(row.start_date) && picked <= dateOnly(row.end_date)) : null
  const places = branchNames(hours, branches, person._id, person.branch_ids || [])
  const ownVisits = (visits || []).filter((row) => String(row.user_id) === String(person._id))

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

  function pickDate(ymd) {
    setPicked(ymd)
    requestAnimationFrame(() => {
      if (window.matchMedia("(max-width: 1023px)").matches) {
        timesRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })
      }
    })
  }

  const pickedLabel = picked ? new Date(`${picked}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : ""

  return (
    <div className="page detail-page profile">
      <PageHeader
        crumbs={personId ? null : <Crumbs to={backTo} section="Team" current={person.name} />}
        lead={<span className={`avatar lg tone-${person.user_type}`} aria-hidden="true">{personInitials(person.name)}</span>}
        title={person.name}
        badge={person.status !== "active" ? <Pill value={person.status} /> : null}
        sub={`${person.designation || person.user_type}${category ? ` · ${category.name}` : ""}`}
        actions={canEdit ? <Link className="btn" to={personId ? "/profile/edit" : `/team/${person._id}/edit`}><FiEdit2 aria-hidden="true" />Edit profile</Link> : null}
      />
      <section className="summary-strip" aria-label="Contact and work">
        <div><span>Phone</span><strong className="mono">{person.phone || "—"}</strong></div>
        <div><span>Email</span><strong className="wrap">{person.email || "—"}</strong></div>
        <div><span>Branches</span><strong>{places === "—" ? "None yet" : places}</strong></div>
        <div><span>{canCheck ? "Appointments" : "Role"}</span><strong>{canCheck ? ownVisits.length : person.user_type}</strong></div>
      </section>
      {canCheck && (
        <section className="cal-layout">
          <article className="panel cal-card">
            <div className="panel-head">
              <div>
                <h2>Availability</h2>
                <p>Pick a date to see which times patients can book</p>
              </div>
            </div>
            <MonthBar year={cursor.year} month={cursor.month} onShift={shiftMonth} />
            <div className="month-grid big">
              {DOW.map((name) => <span key={name} className="dow">{name}</span>)}
              {cells.map((date, index) => {
                if (!date) return <span key={`e-${index}`} />
                const ymd = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(date).padStart(2, "0")}`
                return (
                  <button key={ymd} type="button" className={`cal-day ${toneFor(ymd)} ${picked === ymd ? "picked" : ""} ${ymd === today ? "today" : ""}`} aria-label={ymd} aria-pressed={picked === ymd} onClick={() => pickDate(ymd)}>
                    {date}
                  </button>
                )
              })}
            </div>
            <Legend items={[["free", "Works this day"], ["busy", "Not working"], ["leave", "On leave"]]} />
          </article>
          <article className="panel leave-day" ref={timesRef}>
            <div className="panel-head">
              <div>
                <h2>{picked ? pickedLabel : "Pick a date"}</h2>
                {picked && <p>{duration} min slots · times in IST</p>}
              </div>
            </div>
            {!picked && <EmptyState icon={FiCalendar} compact text="Choose a green date on the calendar to see open times." />}
            {leave && <p className="empty compact" role="status">On {leave.leave_type || ""} leave. No times this day.</p>}
            {picked && !leave && !shifts.length && <p className="empty compact" role="status">Not working on this day.</p>}
            {picked && !leave && shifts.map((row) => {
              const branch = branches.find((item) => item._id === row.branch_id)
              const slots = slotsFor(row)
              const open = slots.filter((slot) => slot.tone === "free").length
              return (
                <div key={row._id} className="day-body">
                  <div className="day-body-head">
                    <strong>{branch?.name || "Branch"}</strong>
                    <span>{indiaClock(row.start_time)} – {indiaClock(row.end_time)} · {open} open</span>
                  </div>
                  <div className="slot-grid">
                    {slots.map((slot) => (
                      <span key={slot.start} className={`slot ${slot.tone}`}>{indiaClock(minutesLabel(slot.start))}</span>
                    ))}
                  </div>
                </div>
              )
            })}
          </article>
        </section>
      )}
      {!canCheck && (
        <EmptyState
          icon={FiCalendar}
          text={person.user_type === "admin" ? "Clinic admins run the desk. They are not booked, so there is no schedule to check." : "This person is not booked, so there is no schedule to check."}
        />
      )}
    </div>
  )
}
