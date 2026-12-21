import { useParams } from "react-router-dom"
import { FiMapPin } from "react-icons/fi"
import RecordView from "../components/RecordView.jsx"

export default function BranchView({ rows }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  return (
    <RecordView
      missing={row ? "" : "That branch is not on this business."}
      back="/branches"
      backLabel="Back to branches"
      crumb="Branches"
      title={row?.name || "Branch"}
      lead={<span className="title-ico" aria-hidden="true"><FiMapPin /></span>}
      meta={row ? [row.address, row.city].filter(Boolean).join(", ") : ""}
      status={row?.status}
      editTo={row ? `/branches/${row._id}/edit` : "/branches"}
      heading="Branch details"
      fields={row ? [
        ["Name", row.name],
        ["City", row.city],
        ["Address", row.address, true],
        ["Phone", row.phone],
        ["Status", row.status],
      ] : []}
    />
  )
}
