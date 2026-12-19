import { useParams } from "react-router-dom"
import RecordView from "../components/RecordView.jsx"
import { inr, ist } from "../lib/format.js"

export default function PaymentView({ rows, nameOf }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  return (
    <RecordView
      missing={row ? "" : "That payment is not on this business."}
      back="/payments"
      backLabel="Back to payments"
      crumb="Payments"
      title={row ? nameOf.customer(row.customer_id) : "Payment"}
      meta={row ? `Appointment #${row.appointment_id}` : ""}
      status={row?.status}
      editTo={row ? `/payments/${row._id}/edit` : "/payments"}
      fields={row ? [
        ["Patient", nameOf.customer(row.customer_id)],
        ["Appointment", `#${row.appointment_id}`],
        ["Amount", inr(row.amount)],
        ["Method", row.method],
        ["Status", row.status],
        ["Reference", row.reference_no],
        ["Paid", row.paid_at ? ist(row.paid_at) : ""],
      ] : []}
    />
  )
}
