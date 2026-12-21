import { istStamp } from "./format.js"

const LIVE = ["requested", "confirmed", "completed"]
const LOST = ["cancelled", "no_show"]
const SOURCE_LABEL = { whatsapp: "WhatsApp", call: "Phone call", website: "Website", admin: "Front desk" }

function addDays(ymd, days) {
  const [year, month, day] = ymd.split("-").map(Number)
  const next = new Date(Date.UTC(year, month - 1, day + days, 12))
  return next.toISOString().slice(0, 10)
}

export function visitDay(row) {
  return istStamp(new Date(row.start_time)).ymd
}

export function dailyTrend(appointments, back = 13, ahead = 7) {
  const today = istStamp(new Date()).ymd
  const days = []
  for (let offset = -back; offset <= ahead; offset += 1) {
    const ymd = addDays(today, offset)
    const date = new Date(`${ymd}T12:00:00Z`)
    days.push({
      ymd,
      label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }),
      weekday: date.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }),
      today: offset === 0,
      booked: 0,
      lost: 0,
    })
  }
  const index = new Map(days.map((day, position) => [day.ymd, position]))
  appointments.forEach((row) => {
    const position = index.get(visitDay(row))
    if (position == null) return
    if (LOST.includes(row.status)) days[position].lost += 1
    else days[position].booked += 1
  })
  return { days, today, from: days[0].label, to: days[days.length - 1].label }
}

export function sourceSplit(appointments) {
  const total = appointments.length
  return ["whatsapp", "call", "website", "admin"].map((source) => {
    const count = appointments.filter((row) => row.booking_source === source).length
    return { id: source, name: SOURCE_LABEL[source], value: count, share: total ? Math.round((count / total) * 100) : 0 }
  })
}

export function moneyTotals(payments) {
  const sum = (status) => payments.filter((row) => row.status === status).reduce((total, row) => total + Number(row.amount || 0), 0)
  return {
    paid: sum("paid"),
    pending: sum("pending"),
    pendingCount: payments.filter((row) => row.status === "pending").length,
    paidCount: payments.filter((row) => row.status === "paid").length,
  }
}

export function scheduleList(appointments, limit = 6) {
  const now = Date.now()
  const ahead = appointments
    .filter((row) => new Date(row.start_time).getTime() >= now && LIVE.includes(row.status))
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
  if (ahead.length) return { mode: "upcoming", rows: ahead.slice(0, limit), total: ahead.length }
  const recent = [...appointments].sort((a, b) => b.start_time.localeCompare(a.start_time))
  return { mode: "recent", rows: recent.slice(0, limit), total: recent.length }
}

export function countOn(appointments, ymd) {
  return appointments.filter((row) => visitDay(row) === ymd && !LOST.includes(row.status)).length
}

export function upcomingCount(appointments) {
  const now = Date.now()
  return appointments.filter((row) => new Date(row.start_time).getTime() >= now && LIVE.includes(row.status)).length
}
