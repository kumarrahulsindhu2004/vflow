import { serviceLook } from "../lib/serviceIcons.js"

export function ServiceIcon({ row, className = "service-ico" }) {
  const { Icon, tone } = serviceLook(row)
  return (
    <span className={`${className} tone-${tone}`} aria-hidden="true">
      <Icon />
    </span>
  )
}

export default function ServiceMark({ row, size }) {
  return (
    <span className={`service-name${size === "lg" ? " lg" : ""}`}>
      <ServiceIcon row={row} />
      <span>{row.name}</span>
    </span>
  )
}
