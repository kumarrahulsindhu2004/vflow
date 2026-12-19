import { useParams } from "react-router-dom"
import RecordView from "../components/RecordView.jsx"
import { conditionText } from "../lib/patients.js"

export default function PatientView({ rows, canEdit = true }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  return (
    <RecordView
      missing={row ? "" : "That patient is not on this business."}
      back="/customers"
      backLabel="Back to patients"
      crumb="Patients"
      title={row?.name || "Patient"}
      meta={row ? [row.phone, row.email].filter(Boolean).join(" · ") : ""}
      status={row?.status}
      editTo={row ? `/customers/${row._id}/edit` : "/customers"}
      canEdit={canEdit}
      fields={row ? [
        ["Name", row.name],
        ["Phone", row.phone],
        ["Email", row.email],
        ["Age", row.age],
        ["Gender", row.gender],
        ["Blood group", row.blood_group],
        ["Address", row.address],
        ["Known conditions", conditionText(row)],
        ["Emergency", row.emergency_name || row.emergency_phone ? `${row.emergency_name || "Contact"}${row.emergency_phone ? ` · ${row.emergency_phone}` : ""}` : ""],
        ["Source", row.source],
        ["Status", row.status],
      ] : []}
    />
  )
}
