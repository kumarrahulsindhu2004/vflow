import { FiBriefcase, FiCalendar, FiClock, FiCreditCard, FiGrid, FiHome, FiLayout, FiMapPin, FiUser, FiUsers } from "react-icons/fi"

export function activateRow(navigate, path) {
  return (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      navigate(path)
    }
  }
}

export const NAV = [
  ["/", "Dashboard", null, FiLayout],
  ["/services", "Service", "category", FiGrid],
  ["/team", "Team", "users", FiUsers],
  ["/customers", "Patients", "customer", FiUser],
  ["/appointments", "Appointment", "appointment", FiClock],
  ["/leave", "Check Availability", "leave_management", FiCalendar],
  ["/branches", "Branch", "branch", FiMapPin],
  ["/payments", "Payments", "payment", FiCreditCard],
]

export const PHONE_TABS = ["/", "/appointments", "/customers", "/team"]

export const DOCTOR_NAV = [
  ["/", "Dashboard", null, FiLayout],
  ["/appointments", "Appointment", "appointment", FiClock],
  ["/customers", "Patients", "customer", FiUser],
  ["/leave", "Availability", "leave_management", FiCalendar],
  ["/profile", "Profile", null, FiUser],
]

export const DOCTOR_PHONE_TABS = ["/", "/appointments", "/customers", "/leave"]

export const SUPER_NAV = [
  ["/platform", "Dashboard", null, FiLayout],
  ["/platform/businesses", "Businesses", "business", FiBriefcase],
  ["/platform/services", "Service", "category", FiGrid],
  ["/platform/team", "Team", "users", FiUsers],
  ["/platform/patients", "Patients", "customer", FiUser],
  ["/platform/appointments", "Appointment", "appointment", FiClock],
  ["/platform/leave", "Availability", "leave_management", FiCalendar],
  ["/platform/branches", "Branch", "branch", FiMapPin],
  ["/platform/payments", "Payments", "payment", FiCreditCard],
]

export const SUPER_PHONE_TABS = ["/platform", "/platform/appointments", "/platform/patients", "/platform/businesses"]

export const SUPER_CLINIC_NAV = [
  ["/platform", "All businesses", null, FiHome],
  ...NAV,
]

export function sectionRoot(pathname, items = NAV) {
  if (pathname.startsWith("/platform")) {
    const hit = items.find(([path]) => path !== "/platform" && path.startsWith("/platform") && pathname.startsWith(path))
    return hit ? hit[0] : "/platform"
  }
  const hit = items.find(([path]) => path !== "/" && pathname.startsWith(path))
  return hit ? hit[0] : "/"
}

export function pathActive(pathname, path, home) {
  if (path === home) return pathname === home
  return pathname === path || pathname.startsWith(`${path}/`)
}
