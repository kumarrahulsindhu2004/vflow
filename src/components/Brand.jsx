import { useId } from "react"

export function BrandMark({ size = 32 }) {
  const id = useId()
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--brand-500)" />
          <stop offset="1" stopColor="var(--brand-800)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M9.5 11l5.1 9.4a1.6 1.6 0 0 0 2.8 0L22.5 11" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22.5" cy="11" r="1.9" fill="var(--brand-200)" />
    </svg>
  )
}

export default function Brand({ size = 32 }) {
  return (
    <span className="brand">
      <BrandMark size={size} />
      <span className="brand-name">VFlow</span>
    </span>
  )
}
