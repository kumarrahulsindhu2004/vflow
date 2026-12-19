import { useParams } from "react-router-dom"
import RecordView from "../components/RecordView.jsx"
import { leaveBack } from "../lib/schedule.js"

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
      crumb="Check Availability"
      title={person?.name || (availability ? "Hours" : "Leave")}
      meta={row ? (availability ? `${row.day_of_week || "Hours"}${branch ? ` · ${branch.name}` : ""}` : `${row.leave_type || "leave"}`) : ""}
      status={row?.status}
      editTo={row ? `/leave/${row._id}/edit` : "/leave"}
      canEdit={canEdit && (hoursEditable || row?.entry_type === "leave")}
      fields={row ? (availability ? [
        ["Person", person?.name],
        ["Entry", row.entry_type],
        ["Branch", branch?.name],
        ["Day", row.day_of_week],
        ["From", row.start_time],
        ["To", row.end_time],
        ["Status", row.status],
      ] : [
        ["Person", person?.name],
        ["Entry", row.entry_type],
        ["Leave type", row.leave_type],
        ["Start", row.start_date],
        ["End", row.end_date],
        ["Reason", row.reason],
        ["Status", row.status],
      ]) : []}
    />
  )
}
