import { useNavigate } from "react-router-dom"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { branchAddress, inr, ist } from "../lib/format.js"
import { activateRow } from "../lib/nav.js"

export default function AppointmentPage({ rows, branches, nameOf, query, setQuery, canBook = true, canEdit = true }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => {
    const text = `${nameOf.customer(row.customer_id)} ${nameOf.user(row.user_id)} ${row.status}`.toLowerCase()
    return text.includes(needle)
  })
  return (
    <>
      <ListBar query={query} setQuery={setQuery} to={canBook ? "/appointments/new" : undefined} label="Book" />
      <article className="card">
        <Table
          headers={["When (IST)", "Branch", "Patient", "With", "Category", "Source", "Status", "Action"]}
          rows={visible}
          empty={needle ? "No visit matches that search. Clear the search or book a visit." : "No visits yet. Book the first visit."}
          actionTo={needle || !canBook ? undefined : "/appointments/new"}
          actionLabel={needle || !canBook ? undefined : "Book"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/appointments/${row._id}`)} onKeyDown={activateRow(navigate, `/appointments/${row._id}`)}>
              <td data-label="When (IST)">{ist(row.start_time)}<br />{row.duration_minutes} min · {inr(row.price)}</td>
              <td data-label="Branch">{nameOf.branch(row.branch_id)}<span className="sub">{branchAddress(branches, row.branch_id)}</span></td>
              <td data-label="Patient">{nameOf.customer(row.customer_id)}</td>
              <td data-label="With">{nameOf.user(row.user_id)}</td>
              <td data-label="Category">{nameOf.category(row.category_id)}</td>
              <td data-label="Source">{row.booking_source}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  more
                  options={[
                    { label: "View", to: `/appointments/${row._id}` },
                    ...(canEdit ? [{ label: "Edit", to: `/appointments/${row._id}/edit` }] : []),
                  ]}
                />
              </td>
            </tr>
          )}
        />
      </article>
    </>
  )
}
