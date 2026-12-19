

export default function Pill({ value }) {
  const tone = ["active", "confirmed", "paid", "approved", "completed"].includes(value)
    ? "ok"
    : ["pending", "requested"].includes(value)
      ? "wait"
      : ["inactive", "cancelled", "rejected", "failed", "no_show"].includes(value)
        ? "bad"
        : ""
  return <span className={`status ${tone}`}>{String(value).replaceAll("_", " ")}</span>
}
