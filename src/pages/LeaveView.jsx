import { useParams } from "react-router-dom"
import { FiClock, FiSun } from "react-icons/fi"
import RecordView from "../components/RecordView.jsx"
import { indiaClock, indiaDate } from "../lib/format.js"
import { leaveBack } from "../lib/schedule.js"

function cap(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ""
}

export default function LeaveView({ rows, users, branches, canEdit = true, hoursEditable = true }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  const person = users.find((item) => String(item._id) === String(row?.user_id))
  const branch = branches.find((item) => String(item._id) === String(row?.branch_id))
  const back = row ? leaveBack(row) : "/leave"
  const availability = row?.entry_type === "availability"
  return (
    <RecordView
      missing={row ? "" : "That leave or hours record is not on this business."}
      back={back}
      backLabel="Back to availability"
      crumb="Availability"
      title={availability ? `${cap(row?.day_of_week)} hours` : `${cap(row?.leave_type || "leave")} leave`}
      lead={<span className="title-ico" aria-hidden="true">{availability ? <FiClock /> : <FiSun />}</span>}
      meta={row ? `${person?.name || "Team member"}${availability && branch ? ` · ${branch.name}` : ""}` : ""}
      status={row?.status}
      editTo={row ? `/leave/${row._id}/edit` : "/leave"}
      canEdit={canEdit && (hoursEditable || row?.entry_type === "leave")}
      heading={availability ? "Working hours" : "Leave details"}
      fields={row ? (availability ? [
        ["Person", person?.name],
        ["Branch", branch?.name],
        ["Day", cap(row.day_of_week)],
        ["Time", `${indiaClock(row.start_time)} – ${indiaClock(row.end_time)}`],
        ["Status", row.status],
      ] : [
        ["Person", person?.name],
        ["Leave type", cap(row.leave_type)],
        ["From", indiaDate(row.start_date)],
        ["To", indiaDate(row.end_date)],
        ["Reason", row.reason, true],
        ["Status", row.status],
      ]) : []}
    />
  )
}
