import { dateOnly, indiaClock, istStamp, toMinutes, ymdWeekday } from "./format.js"

export function branchNames(hours, branches, userId, assigned = []) {
  const ids = [...new Set([
    ...hours
      .filter((row) => row.entry_type === "availability" && String(row.user_id) === String(userId) && row.branch_id)
      .map((row) => String(row.branch_id)),
    ...assigned.map((id) => String(id)),
  ])]
  const names = ids.map((id) => branches.find((branch) => String(branch._id) === id)?.name).filter(Boolean)
  return names.length ? names.join(", ") : "—"
}

export function worksAt(hours, userId, branchId, assigned = []) {
  if (branchId && assigned.map((id) => String(id)).includes(String(branchId))) return true
  return hours.some((row) => (
    row.entry_type === "availability"
    && row.status === "active"
    && String(row.user_id) === String(userId)
    && (!branchId || String(row.branch_id) === String(branchId))
  ))
}

export const WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

export const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]

export const WEEK_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

export function doctorsAtBranch(scope, branchId) {
  const ids = new Set(
    scope.leave_management
      .filter((row) => row.entry_type === "availability" && row.status === "active" && String(row.branch_id) === String(branchId))
      .map((row) => String(row.user_id))
  )
  return scope.users.filter((row) => row.user_type !== "admin" && ids.has(String(row._id)))
}

export function categoriesForDoctor(scope, userId) {
  const doctor = scope.users.find((row) => String(row._id) === String(userId))
  return scope.category.filter((row) => String(row._id) === String(doctor?.category_id))
}

export function dayWindows(scope, userId, branchId, ymd) {
  if (!ymd) return []
  const key = ymdWeekday(ymd).slice(0, 3)
  return scope.leave_management.filter((row) => {
    if (row.entry_type !== "availability" || row.status !== "active") return false
    if (String(row.user_id) !== String(userId)) return false
    if (row.branch_id && String(row.branch_id) !== String(branchId)) return false
    return String(row.day_of_week || "").toLowerCase().slice(0, 3) === key
  })
}

export function slotTone({ ymd, start, duration, userId, branchId, scope }) {
  const onLeave = scope.leave_management.some((row) => (
    row.entry_type === "leave"
    && row.status === "approved"
    && String(row.user_id) === String(userId)
    && ymd >= dateOnly(row.start_date)
    && ymd <= dateOnly(row.end_date)
  ))
  if (onLeave) return "leave"
  const now = istStamp(new Date())
  if (ymd < now.ymd || (ymd === now.ymd && start < now.minutes)) return "busy"
  const inside = dayWindows(scope, userId, branchId, ymd).some((row) => {
    const open = toMinutes(row.start_time)
    const close = toMinutes(row.end_time)
    return open != null && close != null && start >= open && start + duration <= close
  })
  const taken = scope.appointment.some((row) => {
    if (String(row.user_id) !== String(userId)) return false
    if (!["requested", "confirmed", "completed"].includes(row.status)) return false
    const stamp = istStamp(new Date(row.start_time))
    if (stamp.ymd !== ymd) return false
    const end = stamp.minutes + Number(row.duration_minutes || duration)
    return start < end && stamp.minutes < start + duration
  })
  if (inside && !taken) return "free"
  return "busy"
}

export const WEEK_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

export const DAY_MARK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]

export const PRESETS = { Morning: ["10:00", "13:00"], Evening: ["16:00", "20:00"], "Full day": ["09:00", "17:00"] }

export function hoursSentence(window) {
  const picked = [...window.days].sort((a, b) => a - b)
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  let days = "No days selected yet"
  if (picked.length === 7) days = "Every day"
  else if (picked.join() === "0,1,2,3,4") days = "Monday to Friday"
  else if (picked.join() === "5,6") days = "Saturday and Sunday"
  else if (picked.length) days = picked.map((day) => names[day]).join(", ")
  if (!window.start || !window.end || window.start >= window.end) return `${days}. Choose an end time after the start.`
  return `${days}, ${indiaClock(window.start)} to ${indiaClock(window.end)}`
}

export function hourConflicts(places, blocks) {
  const notes = []
  const byDay = WEEK_DAYS.map(() => [])
  places.forEach((place) => {
    (blocks[place.key] || []).forEach((window) => {
      if (!window.days.length) notes.push(`${place.name}: pick at least one day for each time block.`)
      if (window.start >= window.end) notes.push(`${place.name}: end time must be after the start.`)
      window.days.forEach((day) => byDay[day].push([place.name, window.start, window.end]))
    })
  })
  byDay.forEach((list, day) => {
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        if (list[i][1] < list[j][2] && list[j][1] < list[i][2]) {
          const text = list[i][0] === list[j][0]
            ? `${DAY_MARK[day]}: two blocks at ${list[i][0]} overlap.`
            : `${DAY_MARK[day]}: ${list[i][0]} and ${list[j][0]} overlap. One person cannot be in two places.`
          if (!notes.includes(text)) notes.push(text)
        }
      }
    }
  })
  return notes
}

export function leaveBack(values) {
  const next = new URLSearchParams()
  if (values.user_id) next.set("user", values.user_id)
  if (values.entry_type === "availability" && values.branch_id) next.set("branch", values.branch_id)
  const query = next.toString()
  return query ? `/leave?${query}` : "/leave"
}
