import { useNavigate } from "react-router-dom"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { activateRow } from "../lib/nav.js"
import { conditionText } from "../lib/patients.js"

export default function CustomerPage({ rows, query, setQuery, canAdd = true, canEdit = true }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => `${row.name} ${row.phone}`.toLowerCase().includes(needle))
  return (
    <>
      <ListBar query={query} setQuery={setQuery} to={canAdd ? "/customers/new" : undefined} label="Add patient" />
      <article className="card">
        <Table
          headers={["Name", "Phone", "Age", "Blood group", "Known conditions", "Source", "Status", ""]}
          rows={visible}
          empty={needle ? "No patient matches that search. Clear the search or add a patient." : "No patients yet. Add the first patient."}
          actionTo={needle || !canAdd ? undefined : "/customers/new"}
          actionLabel={needle || !canAdd ? undefined : "Add patient"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/customers/${row._id}`)} onKeyDown={activateRow(navigate, `/customers/${row._id}`)}>
              <td data-label="Name">{row.name}</td>
              <td data-label="Phone">{row.phone}</td>
              <td data-label="Age">{row.age === 0 || row.age ? row.age : "—"}</td>
              <td data-label="Blood group">{row.blood_group || "—"}</td>
              <td data-label="Known conditions">{conditionText(row)}</td>
              <td data-label="Source">{row.source || "—"}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/customers/${row._id}` },
                    ...(canEdit ? [{ label: "Edit", to: `/customers/${row._id}/edit` }] : []),
                  ]}
                />
                {canEdit && <RowAction className="btn light row-edit" label="Edit" to={`/customers/${row._id}/edit`} />}
              </td>
            </tr>
          )}
        />
      </article>
    </>
  )
}
