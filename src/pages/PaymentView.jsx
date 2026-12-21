import { Link, useParams } from "react-router-dom"
import { FiCreditCard } from "react-icons/fi"
import RecordView from "../components/RecordView.jsx"
import { inr, ist } from "../lib/format.js"

const METHOD = { upi: "UPI", cash: "Cash", card: "Card" }

export default function PaymentView({ rows, nameOf }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  return (
    <RecordView
      missing={row ? "" : "That payment is not on this business."}
      back="/payments"
      backLabel="Back to payments"
      crumb="Payments"
      title={row ? inr(row.amount) : "Payment"}
      lead={<span className="title-ico" aria-hidden="true"><FiCreditCard /></span>}
      meta={row ? `${nameOf.customer(row.customer_id)} · ${METHOD[row.method] || row.method}` : ""}
      status={row?.status}
      editTo={row ? `/payments/${row._id}/edit` : "/payments"}
      heading="Payment details"
      fields={row ? [
        ["Patient", nameOf.customer(row.customer_id)],
        ["Appointment", <Link key="visit" className="table-link" to={`/appointments/${row.appointment_id}`}>#{row.appointment_id}</Link>],
        ["Amount", inr(row.amount)],
        ["Method", METHOD[row.method] || row.method],
        ["Reference", row.reference_no],
        ["Paid on", row.paid_at ? `${ist(row.paid_at)} IST` : ""],
        ["Status", row.status],
      ] : []}
    />
  )
}
