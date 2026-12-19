import { useNavigate } from "react-router-dom"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { inr, ist } from "../lib/format.js"
import { activateRow } from "../lib/nav.js"

export default function PaymentPage({ rows, nameOf, query, setQuery }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => `${nameOf.customer(row.customer_id)} ${row.method} ${row.status}`.toLowerCase().includes(needle))
  return (
    <>
      <ListBar query={query} setQuery={setQuery} to="/payments/new" label="Record payment" />
      <article className="card">
        <Table
          headers={["Patient", "Appointment", "Amount", "Method", "Status", "Paid (IST)", ""]}
          rows={visible}
          empty={needle ? "No payment matches that search. Clear the search or record a payment." : "No payments yet. Record the first payment."}
          actionTo={needle ? undefined : "/payments/new"}
          actionLabel={needle ? undefined : "Record payment"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/payments/${row._id}`)} onKeyDown={activateRow(navigate, `/payments/${row._id}`)}>
              <td data-label="Patient">{nameOf.customer(row.customer_id)}</td>
              <td data-label="Appointment">#{row.appointment_id}</td>
              <td data-label="Amount">{inr(row.amount)}</td>
              <td data-label="Method">{row.method}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td data-label="Paid (IST)">{ist(row.paid_at)}{row.reference_no ? ` · ${row.reference_no}` : ""}</td>
              <td className="row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/payments/${row._id}` },
                    { label: "Edit", to: `/payments/${row._id}/edit` },
                  ]}
                />
                <RowAction className="btn light row-edit" label="Edit" to={`/payments/${row._id}/edit`} />
              </td>
            </tr>
          )}
        />
      </article>
    </>
  )
}
