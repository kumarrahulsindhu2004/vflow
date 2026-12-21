export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || "").trim())
}

export function phoneDigits(value) {
  return String(value || "").replace(/\D/g, "")
}

export function isPhone(value) {
  const digits = phoneDigits(value)
  return digits.length >= 10 && digits.length <= 13
}

export function blank(value) {
  return !String(value ?? "").trim()
}

export function firstProblem(checks) {
  const hit = checks.find(([bad]) => bad)
  return hit ? { field: hit[1], message: hit[2] } : null
}

export function focusField(name) {
  window.requestAnimationFrame(() => {
    const field = document.querySelector(`[name="${name}"]`)
    if (field instanceof HTMLElement) field.focus({ preventScroll: false })
  })
}
