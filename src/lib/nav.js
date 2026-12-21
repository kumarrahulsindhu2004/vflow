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
  ["/", "Dashboard", null, FiLayout, "Overview"],
  ["/appointments", "Appointments", "appointment", FiCalendar, "Schedule"],
  ["/leave", "Availability", null, FiClock, "Schedule"],
  ["/customers", "Patients", "customer", FiUser, "People"],
  ["/team", "Team", "users", FiUsers, "People"],
  ["/services", "Services", "category", FiGrid, "Setup"],
  ["/branches", "Branches", "branch", FiMapPin, "Setup"],
  ["/payments", "Payments", "payment", FiCreditCard, "Finance"],
]

export const PHONE_TABS = ["/", "/appointments", "/customers", "/team"]

export const DOCTOR_NAV = [
  ["/", "Dashboard", null, FiLayout, "Overview"],
  ["/appointments", "Appointments", "appointment", FiCalendar, "Schedule"],
  ["/leave", "Availability", null, FiClock, "Schedule"],
  ["/customers", "Patients", "customer", FiUser, "People"],
  ["/profile", "Profile", null, FiUser, "Account"],
]

export const DOCTOR_PHONE_TABS = ["/", "/appointments", "/customers", "/leave"]

export const SUPER_NAV = [
  ["/platform", "Dashboard", null, FiLayout, "Overview"],
  ["/platform/businesses", "Businesses", "business", FiBriefcase, "Overview"],
  ["/platform/appointments", "Appointments", "appointment", FiCalendar, "Schedule"],
  ["/platform/leave", "Availability", null, FiClock, "Schedule"],
  ["/platform/patients", "Patients", "customer", FiUser, "People"],
  ["/platform/team", "Team", "users", FiUsers, "People"],
  ["/platform/services", "Services", "category", FiGrid, "Setup"],
  ["/platform/branches", "Branches", "branch", FiMapPin, "Setup"],
  ["/platform/payments", "Payments", "payment", FiCreditCard, "Finance"],
]

export const SUPER_PHONE_TABS = ["/platform", "/platform/appointments", "/platform/patients", "/platform/businesses"]

export const SUPER_CLINIC_NAV = [
  ["/platform", "All businesses", null, FiHome, "Platform"],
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

export function navGroups(items) {
  const groups = []
  items.forEach((item) => {
    const name = item[4] || ""
    const last = groups[groups.length - 1]
    if (last && last.name === name) last.items.push(item)
    else groups.push({ name, items: [item] })
  })
  return groups
}
