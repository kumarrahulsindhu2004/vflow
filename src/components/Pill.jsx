const OK = ["active", "paid", "approved", "completed"]
const INFO = ["confirmed", "scheduled"]
const WAIT = ["pending", "requested"]
const BAD = ["inactive", "cancelled", "rejected", "failed", "no_show"]

export function toneOf(value) {
  if (OK.includes(value)) return "ok"
  if (INFO.includes(value)) return "info"
  if (WAIT.includes(value)) return "wait"
  if (BAD.includes(value)) return "bad"
  return ""
}

export default function Pill({ value }) {
  if (!value) return null
  return <span className={`status ${toneOf(value)}`}>{String(value).replaceAll("_", " ")}</span>
}
