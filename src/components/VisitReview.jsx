import { indiaClock, inr } from "../lib/format.js"
import { conditionText } from "../lib/patients.js"

export default function VisitReview({ scope, mode, person, customerId, visit }) {
  const patient = mode === "new"
    ? person
    : scope.customer.find((row) => String(row._id) === String(customerId))
  const branch = scope.branch.find((row) => String(row._id) === String(visit.branch_id))
  const doctor = scope.users.find((row) => String(row._id) === String(visit.user_id))
  const category = scope.category.find((row) => String(row._id) === String(visit.category_id))
  const when = visit.start_local
    ? new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${visit.start_local.slice(0, 10)}T12:00:00`))
    : "—"
  const time = visit.start_local ? indiaClock(visit.start_local.slice(11, 16)) : "—"
  return (
    <>
      {/* <h2>Review the visit</h2> */}
      <div className="review-grid">
        <article>
          <h3>Patient</h3>
          <strong>{patient?.name || "—"}</strong>
          <span>{patient?.phone || "No phone"}{patient?.email ? ` · ${patient.email}` : ""}{patient?.age === 0 || patient?.age ? ` · ${patient.age} yrs` : ""}{patient?.blood_group ? ` · ${patient.blood_group}` : ""}{patient?.address ? ` · ${patient.address}` : ""}</span>
          <span>{conditionText(patient)}{patient?.emergency_phone ? ` · Emergency ${patient.emergency_name || ""} ${patient.emergency_phone}` : ""}</span>
        </article>
        <article>
          <h3>When</h3>
          <strong>{when}</strong>
          <span>{time} · India time{category ? ` · ${category.duration_minutes} min` : ""}</span>
        </article>
        <article>
          <h3>Where</h3>
          <strong>{branch?.name || "—"}</strong>
          <span>{branch?.address || branch?.city || "Branch"}</span>
        </article>
        <article>
          <h3>With</h3>
          <strong>{doctor?.name || "—"}</strong>
          <span>{category?.name || "—"} · booked from {visit.booking_source}</span>
        </article>
      </div>
      <p className="review-fee">
        <span>Fee due</span>
        <strong>{inr(visit.amount || category?.price || 0)}</strong>
      </p>
      {visit.notes ? <p className="review-notes">Note: {visit.notes}</p> : null}
    </>
  )
}
