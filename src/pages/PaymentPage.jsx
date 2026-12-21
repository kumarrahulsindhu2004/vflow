import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiCreditCard, FiPlus } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar, { Segmented } from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { inr, ist } from "../lib/format.js"
import { moneyTotals } from "../lib/insights.js"
import { activateRow } from "../lib/nav.js"

const METHOD = { upi: "UPI", cash: "Cash", card: "Card" }

export default function PaymentPage({ rows, nameOf, query, setQuery }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const [status, setStatus] = useState("")
  const needle = query.trim().toLowerCase()
  const money = moneyTotals(rows)
  const visible = rows.filter((row) => `${nameOf.customer(row.customer_id)} ${row.method} ${row.status} ${row.reference_no || ""}`.toLowerCase().includes(needle))
  const shown = visible.filter((row) => !status || row.status === status)
  const filters = [
    { id: "", label: "All", count: visible.length },
    ...["paid", "pending", "failed", "refunded"].map((id) => ({ id, label: id.charAt(0).toUpperCase() + id.slice(1), count: visible.filter((row) => row.status === id).length })).filter((item) => item.count || item.id === "paid" || item.id === "pending"),
  ]
  return (
    <div className="page list-page">
      <PageHeader
        section
        title="Payments"
        sub={`${inr(money.paid)} collected · ${inr(money.pending)} pending`}
        actions={<Link className="btn" to="/payments/new"><FiPlus aria-hidden="true" />Record payment</Link>}
      />
      <ListBar query={query} setQuery={setQuery} placeholder="Search patient, method or reference">
        <Segmented items={filters} value={status} onChange={setStatus} label="Filter by status" />
      </ListBar>
      <article className="card">
        <Table
          headers={["Patient", "Appointment", "Method", "Paid on", "Amount", "Status", ""]}
          rows={shown}
          icon={FiCreditCard}
          empty={needle || status ? "No payment matches. Try another search or switch the filter." : "No payments yet. Payments are added when you book an appointment, or record one here."}
          actionTo={needle || status ? undefined : "/payments/new"}
          actionLabel={needle || status ? undefined : "Record payment"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/payments/${row._id}`)} onKeyDown={activateRow(navigate, `/payments/${row._id}`)}>
              <td data-label="Patient"><strong>{nameOf.customer(row.customer_id)}</strong></td>
              <td data-label="Appointment"><Link className="table-link" to={`/appointments/${row.appointment_id}`} onClick={(event) => event.stopPropagation()}>#{row.appointment_id}</Link></td>
              <td data-label="Method">{METHOD[row.method] || row.method}{row.reference_no && <span className="sub mono">{row.reference_no}</span>}</td>
              <td data-label="Paid on">{row.paid_at ? ist(row.paid_at) : <span className="muted">Not paid yet</span>}</td>
              <td data-label="Amount" className="num"><strong>{inr(row.amount)}</strong></td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/payments/${row._id}` },
                    { label: "Edit", to: `/payments/${row._id}/edit` },
                  ]}
                />
              </td>
            </tr>
          )}
        />
      </article>
    </div>
  )
}
