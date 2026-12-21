import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { FiChevronRight, FiEdit2, FiUserPlus, FiUsers } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { Segmented, SearchField } from "../components/ListBar.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { initials } from "../lib/format.js"
import { activateRow } from "../lib/nav.js"
import { branchNames, worksAt } from "../lib/schedule.js"

const ROLE_ORDER = ["doctor", "staff", "admin"]
const ROLE_GROUP = { doctor: "Doctors", staff: "Staff", admin: "Admin" }

export function personInitials(name) {
  const cleaned = String(name || "").replace(/^(dr|mr|mrs|ms)\.?\s+/i, "").trim()
  return initials(cleaned || name || "?")
}

function roleLabel(type) {
  if (type === "doctor") return "Doctor"
  if (type === "staff") return "Staff"
  if (type === "admin") return "Admin"
  return type
}

function personTitle(row, categories) {
  const service = categories.find((item) => item._id === row.category_id)?.name
  const designation = (row.designation || "").trim()
  if (designation && designation.toLowerCase() !== "doctor") return designation
  return service || roleLabel(row.user_type)
}

function branchList(hours, branches, row) {
  const names = branchNames(hours, branches, row._id, row.branch_ids || [])
  return names === "—" ? [] : names.split(", ").filter(Boolean)
}

export default function TeamPage({ rows, categories, branches, hours }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [menu, setMenu] = useActionMenu()
  const [role, setRole] = useState("")
  const q = (params.get("q") || "").trim().toLowerCase()
  const branch = params.get("branch") || ""
  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const profileQuery = branch ? `?branch=${branch}` : ""
  const visible = rows.filter((row) => {
    const text = `${row.name} ${row.email} ${row.user_type} ${row.designation || ""} ${row.phone || ""}`.toLowerCase().includes(q)
    const onBranch = !branch || worksAt(hours, row._id, branch, row.branch_ids || []) || row.user_type === "admin"
    return text && onBranch
  })
  const shown = visible.filter((row) => !role || row.user_type === role)
  const filters = [
    { id: "", label: "All", count: visible.length },
    ...ROLE_ORDER.map((id) => ({ id, label: ROLE_GROUP[id], count: visible.filter((row) => row.user_type === id).length })),
  ]
  const groups = ROLE_ORDER
    .map((id) => ({ id, label: ROLE_GROUP[id], rows: shown.filter((row) => row.user_type === id) }))
    .filter((group) => group.rows.length)
  const doctors = rows.filter((row) => row.user_type === "doctor").length
  const filtered = Boolean(q || branch || role)
  const empty = (
    <EmptyState
      icon={FiUsers}
      text={filtered ? "No one matches these filters. Clear the search or pick another branch." : "No team members yet. Add your first doctor or staff member."}
      to={filtered ? undefined : "/team/new"}
      label={filtered ? undefined : "Add team member"}
    />
  )

  return (
    <div className="page list-page team-page">
      <PageHeader
        section
        title="Team"
        sub={`${doctors} ${doctors === 1 ? "doctor" : "doctors"} and ${rows.length - doctors} staff or admin`}
        actions={<Link className="btn" to="/team/new"><FiUserPlus aria-hidden="true" />Add team member</Link>}
      />
      <div className="list-bar">
        <SearchField value={params.get("q") || ""} onChange={(value) => setParam("q", value)} placeholder="Search name, email or phone" />
        <select className="filter-select" aria-label="Filter by branch" value={branch} onChange={(event) => setParam("branch", event.target.value)}>
          <option value="">All branches</option>
          {branches.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
        </select>
        <Segmented items={filters} value={role} onChange={setRole} label="Filter by role" />
      </div>
      <article className="card team-desk">
        {!shown.length ? empty : (
          <table className="stack-table">
            <thead>
              <tr><th>Name</th><th>Role</th><th>Service</th><th>Branches</th><th>Contact</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/team/${row._id}${profileQuery}`)} onKeyDown={activateRow(navigate, `/team/${row._id}${profileQuery}`)}>
                  <td data-label="Name">
                    <span className="cell-person">
                      <span className={`avatar xs tone-${row.user_type}`} aria-hidden="true">{personInitials(row.name)}</span>
                      <span><strong>{row.name}</strong><span className="sub">{row.designation || roleLabel(row.user_type)}</span></span>
                    </span>
                  </td>
                  <td data-label="Role"><span className={`tag tone-${row.user_type}`}>{roleLabel(row.user_type)}</span></td>
                  <td data-label="Service">{categories.find((item) => item._id === row.category_id)?.name || <span className="muted">None</span>}</td>
                  <td data-label="Branches">{branchNames(hours, branches, row._id, row.branch_ids || []).replace("—", "") || <span className="muted">None</span>}</td>
                  <td data-label="Contact">{row.email}<span className="sub">{row.phone || "No phone"}</span></td>
                  <td data-label="Status"><Pill value={row.status} /></td>
                  <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                      id={row._id}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "View", to: `/team/${row._id}${profileQuery}` },
                        { label: "Edit", to: `/team/${row._id}/edit` },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </article>
      <section className="team-mobile" aria-label="Team directory">
        {groups.map((group) => (
          <div key={group.id} className="team-group">
            {!role && <h2>{group.label}<span>{group.rows.length}</span></h2>}
            <ul>
              {group.rows.map((row) => {
                const places = branchList(hours, branches, row)
                return (
                  <li key={row._id}>
                    <article className={`team-card tone-${row.user_type}`}>
                      <Link className="team-card-main" to={`/team/${row._id}${profileQuery}`}>
                        <span className={`avatar team-avatar tone-${row.user_type}`} aria-hidden="true">{personInitials(row.name)}</span>
                        <span className="team-card-copy">
                          <strong>{row.name}</strong>
                          <span>{personTitle(row, categories)}</span>
                          {places.length > 0 && (
                            <span className="team-places">
                              {places.map((place) => <em key={place}>{place}</em>)}
                            </span>
                          )}
                        </span>
                        {row.status !== "active" && <Pill value={row.status} />}
                        <FiChevronRight className="team-go" aria-hidden="true" />
                      </Link>
                      <Link className="team-card-edit" to={`/team/${row._id}/edit`} aria-label={`Edit ${row.name}`}>
                        <FiEdit2 aria-hidden="true" />
                      </Link>
                    </article>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        {!shown.length && empty}
      </section>
    </div>
  )
}
