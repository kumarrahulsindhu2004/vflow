import { Link, useNavigate } from "react-router-dom"
import { FiGrid, FiPlus } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import ListBar from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import ServiceMark from "../components/ServiceMark.jsx"
import Table from "../components/Table.jsx"
import { inr } from "../lib/format.js"
import { activateRow } from "../lib/nav.js"

const TYPE = { speciality: "Speciality", service: "Service", class: "Class" }

export default function CategoryPage({ rows, query, setQuery }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useActionMenu()
  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => `${row.name} ${row.type}`.toLowerCase().includes(needle))
  const prices = rows.map((row) => Number(row.price || 0))
  const range = prices.length ? (Math.min(...prices) === Math.max(...prices) ? inr(prices[0]) : `${inr(Math.min(...prices))} – ${inr(Math.max(...prices))}`) : ""
  return (
    <div className="page list-page">
      <PageHeader
        section
        title="Services"
        sub={rows.length ? `${rows.length} bookable ${rows.length === 1 ? "service" : "services"} · priced ${range}` : "What patients can book, with length and price"}
        actions={<Link className="btn" to="/services/new"><FiPlus aria-hidden="true" />Add service</Link>}
      />
      <ListBar query={query} setQuery={setQuery} placeholder="Search services" />
      <article className="card">
        <Table
          headers={["Service", "Type", "Length", "Price", "Status", ""]}
          rows={visible}
          icon={FiGrid}
          empty={needle ? "No service matches that search." : "No services yet. Add one so each visit gets the right length and price."}
          actionTo={needle ? undefined : "/services/new"}
          actionLabel={needle ? undefined : "Add service"}
          render={(row) => (
            <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/services/${row._id}`)} onKeyDown={activateRow(navigate, `/services/${row._id}`)}>
              <td data-label="Service"><ServiceMark row={row} /></td>
              <td data-label="Type">{TYPE[row.type] || row.type}</td>
              <td data-label="Length">{row.duration_minutes} min</td>
              <td data-label="Price" className="num">{inr(row.price)}</td>
              <td data-label="Status"><Pill value={row.status} /></td>
              <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                <ActionMenu
                  id={row._id}
                  menu={menu}
                  setMenu={setMenu}
                  options={[
                    { label: "View", to: `/services/${row._id}` },
                    { label: "Edit", to: `/services/${row._id}/edit` },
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
