import { useParams } from "react-router-dom"
import RecordView from "../components/RecordView.jsx"

export default function BranchView({ rows }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  return (
    <RecordView
      missing={row ? "" : "That branch is not on this business."}
      back="/branches"
      backLabel="Back to branches"
      crumb="Branch"
      title={row?.name || "Branch"}
      meta={row ? [row.city, row.address].filter(Boolean).join(" · ") : ""}
      status={row?.status}
      editTo={row ? `/branches/${row._id}/edit` : "/branches"}
      fields={row ? [
        ["Name", row.name],
        ["Address", row.address],
        ["City", row.city],
        ["Phone", row.phone],
        ["Status", row.status],
      ] : []}
    />
  )
}
