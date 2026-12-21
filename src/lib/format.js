const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]

export function inr(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

export function ist(iso) {
  if (!iso) return "—"
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso))
}

export function indiaClock(hhmm) {
  if (!hhmm) return "—"
  const [hour, minute] = hhmm.split(":").map(Number)
  const mark = hour >= 12 ? "PM" : "AM"
  const hour12 = hour % 12 || 12
  return `${hour12}:${String(minute).padStart(2, "0")} ${mark}`
}

export function indiaDate(value) {
  if (!value) return "—"
  if (String(value).length === 10) {
    const [year, month, day] = String(value).split("-").map(Number)
    if (!year || !month || !day) return value
    return new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(Date.UTC(year, month - 1, day, 12)))
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

export function toIndiaInput(iso) {
  if (!iso) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso))
  const get = (type) => parts.find((part) => part.type === type).value
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`
}

export function clock(iso) {
  if (!iso) return "—"
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso))
}

export function initials(name) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

export function istStamp(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "long",
    hourCycle: "h23",
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type).value
  return {
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    weekday: get("weekday").toLowerCase(),
  }
}

export function ymdWeekday(ymd) {
  const [year, month, day] = ymd.split("-").map(Number)
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay()]
}

export function toMinutes(value) {
  const match = String(value || "").match(/(\d{1,2}):(\d{2})/)
  if (!match) return null
  let hour = Number(match[1])
  const minute = Number(match[2])
  if (/pm/i.test(value) && hour < 12) hour += 12
  if (/am/i.test(value) && hour === 12) hour = 0
  return hour * 60 + minute
}

export function branchAddress(branches, id) {
  const branch = (branches || []).find((row) => String(row._id) === String(id))
  if (!branch) return ""
  return [branch.address, branch.city].filter(Boolean).join(", ")
}

export function minutesLabel(total) {
  const hour = Math.floor(total / 60)
  const minute = total % 60
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

export function clockLabel(hhmm) {
  return indiaClock(hhmm)
}

export function dateOnly(value) {
  if (!value) return ""
  return String(value).slice(0, 10)
}
