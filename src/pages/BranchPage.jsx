import { Link, useNavigate } from "react-router-dom"
import { FiMapPin, FiPlus } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import Table from "../components/Table.jsx"
import { activateRow } from "../lib/nav.js"

export default function BranchPage({ rows, query, setQuery }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => `${row.name} ${row.city || ""} ${row.address || ""}`.toLowerCase().includes(needle))
  const cities = new Set(rows.map((row) => row.city).filter(Boolean)).size
  return (
    <div className="page list-page">
      <PageHeader
        section
        title="Branches"
        sub={`${rows.length} ${rows.length === 1 ? "location" : "locations"}${cities ? ` in ${cities} ${cities === 1 ? "city" : "cities"}` : ""}`}
        actions={<Link className="btn" to="/branches/new"><FiPlus aria-hidden="true" />Add branch</Link>}
      />
      <ListBar query={query} setQuery={setQuery} placeholder="Search name, city or address" />
      <article className="card">
        <Table
          headers={["Branch", "City", "Phone", "Status", ""]}
          rows={visible}
          icon={FiMapPin}
          empty={needle ? "No branch matches that search. Try another name or city." : "No branches yet. Add your first location to start taking bookings."}
          actionTo={needle ? undefined : "/branches/new"}
          actionLabel={needle ? undefined : "Add branch"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/branches/${row._id}`)} onKeyDown={activateRow(navigate, `/branches/${row._id}`)}>
              <td data-label="Branch">
                <span className="cell-person">
                  <span className="cell-ico" aria-hidden="true"><FiMapPin /></span>
                  <span><strong>{row.name}</strong><span className="sub">{row.address || "No address yet"}</span></span>
                </span>
              </td>
              <td data-label="City">{row.city || <span className="muted">—</span>}</td>
              <td data-label="Phone" className="mono">{row.phone || <span className="muted">—</span>}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/branches/${row._id}` },
                    { label: "Edit", to: `/branches/${row._id}/edit` },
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
