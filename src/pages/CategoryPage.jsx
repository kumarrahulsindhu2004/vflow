import { useNavigate } from "react-router-dom"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { inr } from "../lib/format.js"
import { activateRow } from "../lib/nav.js"

export default function CategoryPage({ rows, query, setQuery }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => row.name.toLowerCase().includes(needle))
  return (
    <>
      <ListBar query={query} setQuery={setQuery} to="/services/new" label="New service" />
      <article className="card">
        <Table
          headers={["Name", "Type", "Duration", "Price", "Status", "Action"]}
          rows={visible}
          empty={needle ? "No service matches that search. Clear the search or add a service." : "No services yet. Add the first service."}
          actionTo={needle ? undefined : "/services/new"}
          actionLabel={needle ? undefined : "New service"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/services/${row._id}`)} onKeyDown={activateRow(navigate, `/services/${row._id}`)}>
              <td data-label="Name">{row.name}</td>
              <td data-label="Type">{row.type}</td>
              <td data-label="Duration">{row.duration_minutes} min</td>
              <td data-label="Price">{inr(row.price)}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="row-actions service-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/services/${row._id}` },
                    { label: "Edit", to: `/services/${row._id}/edit` },
                  ]}
                />
                <RowAction className="btn light row-view" label="View" to={`/services/${row._id}`} />
                <RowAction className="btn light row-edit" label="Edit" to={`/services/${row._id}/edit`} />
              </td>
            </tr>
          )}
        />
      </article>
    </>
  )
}
