import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import Pill from "../components/Pill.jsx"
import { dateOnly, indiaClock, indiaDate, istStamp, minutesLabel, toMinutes, ymdWeekday } from "../lib/format.js"
import { WEEK_ORDER } from "../lib/schedule.js"

export default function LeavePage({ rows, users, branches, categories, visits, nameOf, onStatus, lockedUserId, canApprove = true, canAddHours = true, canEdit = true }) {
  const [params, setParams] = useSearchParams()
  const doctorId = lockedUserId ? String(lockedUserId) : (params.get("user") || "")
  const branchId = params.get("branch") || ""
  const today = istStamp(new Date()).ymd
  const [cursor, setCursor] = useState(() => {
    const [year, month] = today.split("-").map(Number)
    return { year, month }
  })
  const [picked, setPicked] = useState(null)
  const [menu, setMenu] = useActionMenu()
  const people = users.filter((user) => user.user_type !== "admin")
  const mine = rows.filter((row) => String(row.user_id) === String(doctorId))
  const linked = [...new Set(mine.filter((row) => row.entry_type === "availability" && row.branch_id).map((row) => String(row.branch_id)))]
  const branchIds = linked.length ? linked : branches.map((row) => String(row._id))
  const person = people.find((item) => String(item._id) === String(doctorId))
  const weekHours = mine
    .filter((row) => row.entry_type === "availability" && String(row.branch_id) === String(branchId))
    .sort((a, b) => WEEK_ORDER.indexOf(a.day_of_week) - WEEK_ORDER.indexOf(b.day_of_week) || String(a.start_time).localeCompare(String(b.start_time)))
  const personLeave = mine.filter((row) => row.entry_type === "leave")
  const category = categories.find((item) => String(item._id) === String(person?.category_id))
  const duration = Number(category?.duration_minutes || 20)
  const startPad = new Date(Date.UTC(cursor.year, cursor.month - 1, 1, 12)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const weekday = picked ? ymdWeekday(picked) : ""
  const shifts = picked ? mine.filter((row) => row.entry_type === "availability" && row.status === "active" && row.day_of_week === weekday && String(row.branch_id) === String(branchId)) : []
  const dayLeave = picked ? mine.filter((row) => row.entry_type === "leave" && picked >= dateOnly(row.start_date) && picked <= dateOnly(row.end_date)) : []

  function chooseDoctor(id) {
    if (lockedUserId) return
    const next = new URLSearchParams()
    if (id) next.set("user", id)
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

  return (
    <>
      <div className="leave-picks">
        {!lockedUserId && (
        <label>Doctor
          <select value={doctorId} onChange={(event) => chooseDoctor(event.target.value)}>
            <option value="">Select doctor</option>
            {people.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </label>
        )}
        <label>Branch
          <select value={branchId} onChange={(event) => chooseBranch(event.target.value)} disabled={!doctorId}>
            <option value="">Select branch</option>
            {branchIds.map((id) => {
              const place = branches.find((row) => String(row._id) === String(id))
              return <option key={id} value={id}>{place ? `${place.name} · ${place.address}` : nameOf.branch(id)}</option>
            })}
          </select>
        </label>
      </div>
      {doctorId && branchId && (
        <section className="leave-manage">
          <div className="leave-manage-head">
            <div>
              <h2>Manage availability</h2>
              <p>{person?.name} · {nameOf.branch(branchId)}</p>
            </div>
            <span className="row">
              {canAddHours && <Link className="btn" to={`/leave/new?user=${doctorId}&branch=${branchId}&type=availability`}>Add hours</Link>}
              <Link className="btn light" to={`/leave/new?user=${doctorId}&type=leave`}>Add leave</Link>
            </span>
          </div>
        </section>
      )}
      <div className="leave-board">
          {!doctorId || !branchId ? <p className="empty leave-wait" role="status">{lockedUserId ? "Select a branch. The calendar opens below." : "Select a doctor and a branch. The calendar opens below."}</p> : (
            <>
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
                      <button key={ymd} type="button" className={`cal-day ${toneFor(ymd)} ${picked === ymd ? "picked" : ""}`} aria-label={ymd} aria-pressed={picked === ymd} onClick={() => setPicked(ymd)}>{date}</button>
                    )
                  })}
                </div>
                <p className="legend"><i className="free" /> Available <i className="busy" /> Not available <i className="leave" /> Leave</p>
              </article>
              <article className="card">
                <h2>{picked ? `${picked} · ${weekday}` : "Pick a date"}</h2>
                {!picked && <p className="empty" role="status">Click a date to see hours at {nameOf.branch(branchId)}.</p>}
                {dayLeave.map((row) => (
                  <div key={row._id} className="day-body">
                    <strong>Leave · {row.leave_type || "leave"}</strong>
                    <span className="sub">{indiaDate(row.start_date)} to {indiaDate(row.end_date)}{row.reason ? ` · ${row.reason}` : ""}</span>
                    <span className="row">
                      <Pill value={row.status} />
                      <ActionMenu
                        id={`leave-${row._id}`}
                        menu={menu}
                        setMenu={setMenu}
                        options={[
                          { label: "View", to: `/leave/${row._id}` },
                          { label: "Edit", to: `/leave/${row._id}/edit` },
                        ]}
                      />
                      {canEdit && <RowAction className="btn light row-edit" label="Edit" to={`/leave/${row._id}/edit`} />}
                      {canApprove && row.status === "pending" && (
                        <>
                          <RowAction className="btn green" label="Approve" onClick={() => onStatus(row._id, "approved")} />
                          <RowAction className="btn light" label="Reject" onClick={() => onStatus(row._id, "rejected")} />
                        </>
                      )}
                    </span>
                  </div>
                ))}
                {picked && !dayLeave.some((row) => row.status === "approved") && !shifts.length && <p className="empty" role="status">Not available this day.</p>}
                {picked && !dayLeave.some((row) => row.status === "approved") && shifts.map((row) => (
                  <div key={row._id} className="day-body">
                    <strong>{indiaClock(row.start_time)} – {indiaClock(row.end_time)}</strong>
                    <div className="slot-grid">
                      {slotsFor(row).map((slot) => (
                        <span key={slot.start} className={`slot ${slot.tone}`}>{indiaClock(minutesLabel(slot.start))}</span>
                      ))}
                    </div>
                    <ActionMenu
                      id={`hours-${row._id}`}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "View", to: `/leave/${row._id}` },
                        ...(canAddHours ? [{ label: "Edit", to: `/leave/${row._id}/edit` }] : []),
                      ]}
                    />
                    {canAddHours && <RowAction className="btn light row-edit" label="Edit hours" to={`/leave/${row._id}/edit`} />}
                  </div>
                ))}
              </article>
            </section>
            <section className="leave-manage leave-hours">
              {weekHours.length ? weekHours.map((row) => (
                <div key={row._id} className="leave-hour">
                  <div>
                    <strong>{row.day_of_week}</strong>
                    <span className="sub">{indiaClock(row.start_time)} – {indiaClock(row.end_time)}</span>
                  </div>
                  <span className="row">
                    <Pill value={row.status === "inactive" ? "inactive" : "active"} />
                    <ActionMenu
                      id={`week-${row._id}`}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "View", to: `/leave/${row._id}` },
                        ...(canAddHours ? [{ label: "Edit", to: `/leave/${row._id}/edit` }] : []),
                      ]}
                    />
                    {canAddHours && <RowAction className="btn light row-edit" label="Edit" to={`/leave/${row._id}/edit`} />}
                  </span>
                </div>
              )) : <p className="empty" role="status">No hours at this branch yet. Add hours to open booking.</p>}
              {personLeave.map((row) => (
                <div key={row._id} className="leave-hour">
                  <div>
                    <strong>Leave · {row.leave_type || "leave"}</strong>
                    <span className="sub">{indiaDate(row.start_date)} to {indiaDate(row.end_date)}{row.reason ? ` · ${row.reason}` : ""}</span>
                  </div>
                  <span className="row">
                    <Pill value="inactive" />
                    <ActionMenu
                      id={`week-${row._id}`}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "View", to: `/leave/${row._id}` },
                        { label: "Edit", to: `/leave/${row._id}/edit` },
                      ]}
                    />
                    {canEdit && <RowAction className="btn light row-edit" label="Edit" to={`/leave/${row._id}/edit`} />}
                  </span>
                </div>
              ))}
            </section>
            </>
          )}
      </div>
    </>
  )
}
