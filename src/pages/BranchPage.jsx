import { useNavigate } from "react-router-dom"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { activateRow } from "../lib/nav.js"

export default function BranchPage({ rows, query, setQuery }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => `${row.name} ${row.city || ""}`.toLowerCase().includes(needle))
  return (
    <>
      <ListBar query={query} setQuery={setQuery} to="/branches/new" label="New branch" />
      <article className="card">
        <Table
          headers={["Name", "Address", "City", "Phone", "Status", ""]}
          rows={visible}
          empty={needle ? "No branch matches that search. Clear the search or add a branch." : "No branches yet. Add the first branch."}
          actionTo={needle ? undefined : "/branches/new"}
          actionLabel={needle ? undefined : "New branch"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/branches/${row._id}`)} onKeyDown={activateRow(navigate, `/branches/${row._id}`)}>
              <td data-label="Name">{row.name}</td>
              <td data-label="Address">{row.address || "—"}</td>
              <td data-label="City">{row.city || "—"}</td>
              <td data-label="Phone">{row.phone || "—"}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/branches/${row._id}` },
                    { label: "Edit", to: `/branches/${row._id}/edit` },
                  ]}
                />
                <RowAction className="btn light row-edit" label="Edit" to={`/branches/${row._id}/edit`} />
              </td>
            </tr>
          )}
        />
      </article>
    </>
  )
}
