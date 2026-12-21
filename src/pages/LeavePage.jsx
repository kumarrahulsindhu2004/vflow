import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { FiCalendar, FiMapPin, FiPlus, FiSun, FiUser } from "react-icons/fi"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import EmptyState from "../components/EmptyState.jsx"
import MonthBar, { Legend } from "../components/MonthBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { dateOnly, indiaClock, indiaDate, initials, istStamp, minutesLabel, toMinutes, ymdWeekday } from "../lib/format.js"
import { WEEK_ORDER } from "../lib/schedule.js"

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function branchIdsFor(doctorId, rows, branches) {
  const mine = rows.filter((row) => String(row.user_id) === String(doctorId))
  const linked = [...new Set(mine.filter((row) => row.entry_type === "availability" && row.branch_id).map((row) => String(row.branch_id)))]
  return linked.length ? linked : branches.map((row) => String(row._id))
}

export default function LeavePage({ rows, users, branches, categories, visits, nameOf, onStatus, lockedUserId, canApprove = true, canAddHours = true, canEdit = true }) {
  const [params, setParams] = useSearchParams()
  const people = users.filter((user) => user.user_type !== "admin")
  const doctorId = lockedUserId ? String(lockedUserId) : (params.get("user") || "")
  const branchId = params.get("branch") || ""
  const today = istStamp(new Date()).ymd
  const [cursor, setCursor] = useState(() => {
    const [year, month] = today.split("-").map(Number)
    return { year, month }
  })
  const [picked, setPicked] = useState(null)
  const [menu, setMenu] = useActionMenu()
  const mine = rows.filter((row) => String(row.user_id) === String(doctorId))
  const branchIds = branchIdsFor(doctorId, rows, branches)
  const person = people.find((item) => String(item._id) === String(doctorId))
  const weekHours = mine
    .filter((row) => row.entry_type === "availability" && String(row.branch_id) === String(branchId))
    .sort((a, b) => WEEK_ORDER.indexOf(a.day_of_week) - WEEK_ORDER.indexOf(b.day_of_week) || String(a.start_time).localeCompare(String(b.start_time)))
  const personLeave = mine.filter((row) => row.entry_type === "leave")
  const pendingAll = rows.filter((row) => row.entry_type === "leave" && row.status === "pending").length
  const category = categories.find((item) => String(item._id) === String(person?.category_id))
  const duration = Number(category?.duration_minutes || 20)
  const startPad = new Date(Date.UTC(cursor.year, cursor.month - 1, 1, 12)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const weekday = picked ? ymdWeekday(picked) : ""
  const shifts = picked ? mine.filter((row) => row.entry_type === "availability" && row.status === "active" && row.day_of_week === weekday && String(row.branch_id) === String(branchId)) : []
  const dayLeave = picked ? mine.filter((row) => row.entry_type === "leave" && picked >= dateOnly(row.start_date) && picked <= dateOnly(row.end_date)) : []
  const ready = Boolean(doctorId && branchId)
  const place = branches.find((row) => String(row._id) === String(branchId))
  const placeName = place?.name || nameOf.branch(branchId)
  const weeklyMinutes = weekHours.filter((row) => row.status === "active").reduce((sum, row) => sum + Math.max(0, (toMinutes(row.end_time) || 0) - (toMinutes(row.start_time) || 0)), 0)

  useEffect(() => {
    const firstDoctor = lockedUserId ? String(lockedUserId) : (params.get("user") || (people[0] ? String(people[0]._id) : ""))
    if (!firstDoctor) return
    const ids = branchIdsFor(firstDoctor, rows, branches)
    const currentBranch = params.get("branch") || ""
    const firstBranch = ids.includes(currentBranch) ? currentBranch : (ids[0] || "")
    const next = new URLSearchParams()
    if (!lockedUserId) next.set("user", firstDoctor)
    if (firstBranch) next.set("branch", firstBranch)
    if ((lockedUserId || params.get("user") === firstDoctor) && params.get("branch") === firstBranch) return
    setParams(next, { replace: true })
  }, [lockedUserId, params, people, rows, branches, setParams])

  function chooseDoctor(id) {
    if (lockedUserId) return
    const next = new URLSearchParams()
    if (id) next.set("user", id)
    const ids = branchIdsFor(id, rows, branches)
    if (ids[0]) next.set("branch", ids[0])
    setParams(next)
    setPicked(null)
  }

  function chooseBranch(id) {
    const next = new URLSearchParams()
    if (doctorId && !lockedUserId) next.set("user", doctorId)
    if (id) next.set("branch", id)
    setParams(next)
    setPicked(null)
  }

  function pickDate(ymd) {
    setPicked(ymd)
    requestAnimationFrame(() => {
      if (window.matchMedia("(max-width: 1023px)").matches) document.querySelector(".leave-day")?.scrollIntoView({ block: "start", behavior: "smooth" })
    })
  }

  function toneFor(ymd) {
    const away = mine.some((row) => row.entry_type === "leave" && row.status === "approved" && ymd >= dateOnly(row.start_date) && ymd <= dateOnly(row.end_date))
    if (away) return "leave"
    const dayName = ymdWeekday(ymd)
    const open = mine.some((row) => row.entry_type === "availability" && row.status === "active" && row.day_of_week === dayName && String(row.branch_id) === String(branchId))
    return open ? "free" : "busy"
  }

  function slotsFor(shift) {
    const open = toMinutes(shift.start_time)
    const close = toMinutes(shift.end_time)
    const step = Math.max(duration, 15)
    const list = []
    for (let start = open; start + duration <= close; start += step) {
      const taken = (visits || []).some((row) => {
        if (String(row.user_id) !== String(doctorId)) return false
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
    setPicked(null)
  }

  function leaveActions(row, prefix) {
    return (
      <span className="row leave-actions">
        <Pill value={row.status} />
        {canApprove && row.status === "pending" && (
          <>
            <RowAction className="btn sm green" label="Approve" onClick={() => onStatus(row._id, "approved")} />
            <RowAction className="btn sm light" label="Reject" onClick={() => onStatus(row._id, "rejected")} />
          </>
        )}
        <ActionMenu
          id={`${prefix}-${row._id}`}
          menu={menu}
          setMenu={setMenu}
          options={[
            { label: "View", to: `/leave/${row._id}` },
            ...(canEdit ? [{ label: "Edit", to: `/leave/${row._id}/edit` }] : []),
          ]}
        />
      </span>
    )
  }

  const pickedLabel = picked ? new Date(`${picked}T12:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : ""

  return (
    <div className="page leave-page">
      <PageHeader
        section
        title="Availability"
        sub={ready ? `${person?.name || "Doctor"} at ${placeName} · ${Math.round(weeklyMinutes / 6) / 10} hours a week${canApprove && pendingAll ? ` · ${pendingAll} leave ${pendingAll === 1 ? "request" : "requests"} waiting` : ""}` : "Working hours and leave for each doctor and branch"}
        actions={ready ? (
          <>
            <Link className="btn light" to={`/leave/new?user=${doctorId}&type=leave`}><FiSun aria-hidden="true" />{lockedUserId ? "Request leave" : "Add leave"}</Link>
            {canAddHours && <Link className="btn" to={`/leave/new?user=${doctorId}&branch=${branchId}&type=availability`}><FiPlus aria-hidden="true" />Add hours</Link>}
          </>
        ) : null}
      />
      <section className={`leave-picks${lockedUserId ? " is-single" : ""}`} aria-label="Doctor and branch">
        {!lockedUserId && (
          <div className="leave-pick">
            <span className="leave-pick-cap"><FiUser aria-hidden="true" />Doctor</span>
            <div className="leave-pick-card">
              <span className="avatar sm" aria-hidden="true">{person ? initials(person.name.replace(/^dr\.?\s+/i, "")) : "?"}</span>
              <span className="leave-pick-copy">
                <b>{person?.name || "No doctor selected"}</b>
                <span>{person?.designation || (people.length ? "Choose a doctor below" : "No doctors on the team yet")}</span>
              </span>
            </div>
            <select className="filter-select leave-pick-select" aria-label="Choose doctor" value={doctorId} onChange={(event) => chooseDoctor(event.target.value)}>
              {!people.length && <option value="">No doctors yet</option>}
              {people.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
            </select>
          </div>
        )}
        <div className="leave-pick">
          <span className="leave-pick-cap"><FiMapPin aria-hidden="true" />Branch</span>
          <div className="leave-pick-card">
            <span className="leave-pick-ico" aria-hidden="true"><FiMapPin /></span>
            <span className="leave-pick-copy">
              <b>{place?.name || "No branch selected"}</b>
              <span>{place?.address || (doctorId ? "Choose a branch below" : "Pick a doctor first")}</span>
            </span>
          </div>
          <select className="filter-select leave-pick-select" aria-label="Choose branch" value={branchId} onChange={(event) => chooseBranch(event.target.value)} disabled={!doctorId}>
            {branchIds.map((id) => {
              const item = branches.find((row) => String(row._id) === String(id))
              return <option key={id} value={id}>{item ? `${item.name}${item.address ? ` · ${item.address}` : ""}` : nameOf.branch(id)}</option>
            })}
          </select>
        </div>
      </section>
      {!ready ? (
        <EmptyState
          icon={FiCalendar}
          text={lockedUserId ? "Select a branch to open your calendar." : people.length ? "Select a doctor and a branch to open the calendar." : "Add a doctor to the team first. Their hours and leave appear here."}
          to={!lockedUserId && !people.length ? "/team/new" : undefined}
          label={!lockedUserId && !people.length ? "Add team member" : undefined}
        />
      ) : (
        <>
          <section className="cal-layout">
            <article className="panel cal-card">
              <MonthBar year={cursor.year} month={cursor.month} onShift={shiftMonth} />
              <div className="month-grid big">
                {DOW.map((name) => <span key={name} className="dow">{name}</span>)}
                {cells.map((date, index) => {
                  if (!date) return <span key={`e-${index}`} />
                  const ymd = `${cursor.year}-${String(cursor.month).padStart(2, "0")}-${String(date).padStart(2, "0")}`
                  return (
                    <button key={ymd} type="button" className={`cal-day ${toneFor(ymd)} ${picked === ymd ? "picked" : ""} ${ymd === today ? "today" : ""}`} aria-label={ymd} aria-pressed={picked === ymd} onClick={() => pickDate(ymd)}>{date}</button>
                  )
                })}
              </div>
              <Legend items={[["free", "Working"], ["busy", "Not working"], ["leave", "On leave"]]} />
            </article>
            <article className="panel leave-day">
              <div className="panel-head">
                <div>
                  <h2>{picked ? pickedLabel : "Pick a date"}</h2>
                  <p>{picked ? `${placeName} · ${duration} min slots · IST` : `See open and booked times at ${placeName}`}</p>
                </div>
              </div>
              {!picked && <EmptyState icon={FiCalendar} compact text="Choose a date on the calendar. Green dates are working days." />}
              {dayLeave.map((row) => (
                <div key={row._id} className="day-body leave-note">
                  <div className="day-body-head">
                    <strong>{(row.leave_type || "leave").replace(/^./, (letter) => letter.toUpperCase())} leave</strong>
                    <span>{indiaDate(row.start_date)} to {indiaDate(row.end_date)}{row.reason ? ` · ${row.reason}` : ""}</span>
                  </div>
                  {leaveActions(row, "day")}
                </div>
              ))}
              {picked && !dayLeave.some((row) => row.status === "approved") && !shifts.length && <p className="empty compact" role="status">Not working at {placeName} on this day.</p>}
              {picked && !dayLeave.some((row) => row.status === "approved") && shifts.map((row) => {
                const slots = slotsFor(row)
                const open = slots.filter((slot) => slot.tone === "free").length
                return (
                  <div key={row._id} className="day-body">
                    <div className="day-body-head">
                      <strong>{indiaClock(row.start_time)} – {indiaClock(row.end_time)}</strong>
                      <span>{open} of {slots.length} open</span>
                      {canAddHours && <Link className="table-link" to={`/leave/${row._id}/edit`}>Edit hours</Link>}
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
          <section className="panel leave-week" aria-label="Weekly hours">
            <div className="panel-head">
              <div>
                <h2>Weekly hours at {placeName}</h2>
                <p>{weekHours.length ? "This pattern repeats every week and drives the calendar" : "No hours at this branch yet"}</p>
              </div>
            </div>
            <div className="leave-week-grid">
              {WEEK_ORDER.map((day) => {
                const dayShifts = weekHours.filter((row) => row.day_of_week === day)
                return (
                  <article key={day} className={`leave-week-day ${dayShifts.length ? "on" : ""}`}>
                    <strong>{day.slice(0, 3)}</strong>
                    {dayShifts.length ? dayShifts.map((row) => (
                      <span key={row._id} className="leave-week-shift">
                        <em>{indiaClock(row.start_time)} – {indiaClock(row.end_time)}</em>
                        {canAddHours && <Link to={`/leave/${row._id}/edit`} aria-label={`Edit ${day} hours`}>Edit</Link>}
                      </span>
                    )) : <span className="off">Off</span>}
                  </article>
                )
              })}
            </div>
          </section>
          <section className="panel leave-list" aria-label="Leave">
            <div className="panel-head">
              <div>
                <h2>Leave</h2>
                <p>{personLeave.length ? `${personLeave.length} ${personLeave.length === 1 ? "entry" : "entries"} for ${person?.name || "this person"}` : "No leave recorded"}</p>
              </div>
              <Link className="panel-link" to={`/leave/new?user=${doctorId}&type=leave`}>{lockedUserId ? "Request leave" : "Add leave"}</Link>
            </div>
            {personLeave.length > 0 && (
              <ul className="leave-week-leave">
                {personLeave.map((row) => (
                  <li key={row._id} className="leave-hour">
                    <div>
                      <strong>{(row.leave_type || "leave").replace(/^./, (letter) => letter.toUpperCase())} leave</strong>
                      <span className="sub">{indiaDate(row.start_date)} to {indiaDate(row.end_date)}{row.reason ? ` · ${row.reason}` : ""}</span>
                    </div>
                    {leaveActions(row, "week")}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
