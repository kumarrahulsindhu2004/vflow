import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import EmptyState from "../components/EmptyState.jsx"
import Pill from "../components/Pill.jsx"
import { activateRow } from "../lib/nav.js"
import { branchNames, worksAt } from "../lib/schedule.js"

export default function TeamPage({ rows, categories, branches, hours }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [menu, setMenu] = useActionMenu()
  const q = (params.get("q") || "").trim().toLowerCase()
  const branch = params.get("branch") || ""
  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }
  const profileQuery = branch ? `?branch=${branch}` : ""
  const visible = rows.filter((row) => {
    const text = `${row.name} ${row.email} ${row.user_type}`.toLowerCase().includes(q)
    const onBranch = !branch || worksAt(hours, row._id, branch) || row.user_type === "admin"
    return text && onBranch
  })
  return (
    <>
      <div className="list-bar team-bar">
        <input className="finder" type="search" enterKeyHint="search" autoComplete="off" aria-label="Search name or email" placeholder="Search name or email" value={params.get("q") || ""} onChange={(event) => setParam("q", event.target.value)} />
        <select aria-label="Filter by branch" value={branch} onChange={(event) => setParam("branch", event.target.value)}>
          <option value="">All branches</option>
          {branches.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
        </select>
        <Link className="btn" to="/team/new" aria-label="Add doctor or staff"><span className="team-add-full">Add doctor or staff</span><span className="team-add-short">Add</span></Link>
      </div>
      <article className="card">
        <table className="stack-table">
          <thead>
            <tr>
              <th>Name</th><th>Role</th><th>Service</th><th>Branch</th><th>Email</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id} className="click-row" tabIndex={0} onClick={() => navigate(`/team/${row._id}${profileQuery}`)} onKeyDown={activateRow(navigate, `/team/${row._id}${profileQuery}`)}>
                <td data-label="Name">
                  <strong>{row.name}</strong>
                  <span className="sub">{row.designation || "—"}</span>
                </td>
                <td data-label="Role">{row.user_type}</td>
                <td data-label="Service">{categories.find((item) => item._id === row.category_id)?.name || "—"}</td>
                <td data-label="Branch">{branchNames(hours, branches, row._id)}</td>
                <td data-label="Email">{row.email}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                  <ActionMenu
                    id={row._id}
                    menu={menu}
                    setMenu={setMenu}
                    more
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
        {!visible.length && <EmptyState text={q || branch ? "No one matches that search. Clear the filters or add a doctor or staff member." : "No team members yet. Add a doctor or staff member."} to="/team/new" label="Add doctor or staff" />}
      </article>
    </>
  )
}
