import { useState } from "react"
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { FiCalendar, FiClock, FiCreditCard, FiGrid, FiMapPin, FiPlus, FiUser, FiUsers } from "react-icons/fi"
import { ActionMenu, RowAction, useActionMenu } from "../components/ActionMenu.jsx"
import DeskChrome from "../components/DeskChrome.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { EyeIcon, EyeOffIcon } from "../components/EyeIcons.jsx"
import Pill from "../components/Pill.jsx"
import StatCard from "../components/StatCard.jsx"
import NetBanner from "../NetBanner.jsx"
import { clock, inr, ist } from "../lib/format.js"
import { SUPER_NAV, SUPER_PHONE_TABS } from "../lib/nav.js"

export function adminFor(db, businessId) {
  return db.users.find((user) => user.business_id === businessId && user.user_type === "admin")
}

function sameId(rowId, id) {
  return String(rowId) === String(id)
}

function lookup(db) {
  return {
    user: (id) => db.users.find((row) => sameId(row._id, id))?.name || "—",
    customer: (id) => db.customer.find((row) => sameId(row._id, id))?.name || "—",
    category: (id) => db.category.find((row) => sameId(row._id, id))?.name || "—",
    branch: (id) => (db.branch || []).find((row) => sameId(row._id, id))?.name || "—",
    business: (id) => db.business.find((row) => sameId(row._id, id))?.name || "—",
  }
}

function pageTitle(pathname) {
  return SUPER_NAV.find(([path]) => path !== "/platform" && pathname.startsWith(path))?.[1] || "Dashboard"
}

function PlatformCatchAll() {
  const { pathname } = useLocation()
  if (!pathname.startsWith("/platform")) return null
  return <Navigate to="/platform" replace />
}

export default function SuperDesk({ db, onCreateBusiness, onUpdateBusiness, onUpdateUser, onBusinessStatus, onExit, onManage }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const counts = {
    business: db.business.length,
    category: db.category.length,
    users: db.users.length,
    customer: db.customer.length,
    appointment: db.appointment.length,
    leave_management: db.leave_management.length,
    branch: (db.branch || []).length,
    payment: db.payment.length,
  }

  return (
    <div className="shell">
      <NetBanner />
      <div className="layout">
        <DeskChrome
          title={pageTitle(pathname)}
          items={SUPER_NAV}
          phoneTabs={SUPER_PHONE_TABS}
          counts={counts}
          home="/platform"
          clinic="Super admin"
          who="Platform"
          whoMark="SA"
          onLogout={() => {
            onExit()
            navigate("/")
          }}
        />
        <main className="main" id="main">
          <Routes>
            <Route path="/platform" element={<PlatformDashboard db={db} onManage={onManage} />} />
            <Route path="/platform/businesses" element={<PlatformBusinesses db={db} onCreate={onCreateBusiness} onUpdateBusiness={onUpdateBusiness} onUpdateUser={onUpdateUser} onStatus={onBusinessStatus} onManage={onManage} />} />
            <Route path="/platform/services" element={<PlatformServices db={db} onManage={onManage} />} />
            <Route path="/platform/team" element={<PlatformTeam db={db} onManage={onManage} />} />
            <Route path="/platform/patients" element={<PlatformPatients db={db} onManage={onManage} />} />
            <Route path="/platform/appointments" element={<PlatformAppointments db={db} onManage={onManage} />} />
            <Route path="/platform/leave" element={<PlatformLeave db={db} onManage={onManage} />} />
            <Route path="/platform/branches" element={<PlatformBranches db={db} onManage={onManage} />} />
            <Route path="/platform/payments" element={<PlatformPayments db={db} onManage={onManage} />} />
            <Route path="*" element={<PlatformCatchAll />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function PlatformDashboard({ db, onManage }) {
  const nameOf = lookup(db)
  const collected = db.payment.filter((row) => row.status === "paid").reduce((sum, row) => sum + row.amount, 0)
  const active = db.business.filter((row) => row.status === "active").length
  const visits = [...db.appointment].sort((a, b) => b.start_time.localeCompare(a.start_time))
  return (
    <div className="dash">
      <header className="dash-business">
        <div>
          <p className="eyebrow dark">Super admin</p>
          <h1>VFlow platform</h1>
          <p>Every clinic, salon, and desk from one place</p>
        </div>
        <dl>
          <div><dt>Businesses</dt><dd>{db.business.length}</dd></div>
          <div><dt>Active</dt><dd>{active}</dd></div>
          <div><dt>Collected</dt><dd>{inr(collected)}</dd></div>
        </dl>
        <div className="dash-actions">
          <Link className="btn" to="/platform/businesses?new=1">New business</Link>
          <Link className="btn light" to="/platform/appointments">All appointments</Link>
        </div>
      </header>
      <section className="stats" aria-label="Platform totals">
        <StatCard to="/platform/payments" label="Collected" value={inr(collected)} Icon={FiCreditCard} />
        <StatCard to="/platform/appointments" label="Appointments" value={db.appointment.length} Icon={FiClock} />
        <StatCard to="/platform/patients" label="Patients" value={db.customer.length} Icon={FiUser} />
        <StatCard to="/platform/businesses" label="Businesses" value={db.business.length} Icon={FiMapPin} />
      </section>
      <section className="stats" aria-label="Platform shortcuts">
        <StatCard to="/platform/team" label="Team" value={db.users.length} Icon={FiUsers} />
        <StatCard to="/platform/services" label="Services" value={db.category.length} Icon={FiGrid} />
        <StatCard to="/platform/leave" label="Availability" value={db.leave_management.length} Icon={FiCalendar} />
        <StatCard to="/platform/branches" label="Branches" value={(db.branch || []).length} Icon={FiPlus} />
      </section>
      <section className="dash-split">
        <article className="card">
          <div className="card-head">
            <h2>Latest Appointments</h2>
            <Link to="/platform/appointments">View all</Link>
          </div>
          {visits.length === 0 && <EmptyState text="Nothing booked yet. Open a clinic or salon desk to book the first visit." to="/platform/businesses" label="Open businesses" />}
          <ul className="book">
            {visits.map((row) => (
              <li key={row._id}>
                <button className="book-row" type="button" onClick={() => onManage(row.business_id, `/appointments/${row._id}`)}>
                  <time>{clock(row.start_time)}</time>
                  <div>
                    <strong>{nameOf.customer(row.customer_id)}</strong>
                    <span>{nameOf.business(row.business_id)} · {nameOf.user(row.user_id)} · {nameOf.branch(row.branch_id)}</span>
                  </div>
                  <em>{inr(row.price)}</em>
                  <Pill value={row.status} />
                </button>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <div className="card-head">
            <h2>Businesses</h2>
            <Link to="/platform/businesses">View all</Link>
          </div>
          {db.business.length === 0 && <EmptyState text="No businesses yet. Create a clinic or salon and its admin." to="/platform/businesses" label="New business" />}
          <ul className="branch-list">
            {db.business.map((item) => {
              const admin = adminFor(db, item._id)
              return (
                <li key={item._id}>
                  <button className="branch-row" type="button" onClick={() => onManage(item._id, "/")}>
                    <strong>{item.name}</strong>
                    <span>{item.type} · {item.city} · {admin ? admin.name : "No admin yet"}</span>
                    <Pill value={item.status} />
                  </button>
                </li>
              )
            })}
          </ul>
        </article>
      </section>
    </div>
  )
}

function PlatformBar({ query, setQuery, businesses, businessId, setBusinessId, actionLabel, onAction, actionBusinessId }) {
  return (
    <div className="list-bar team-bar">
      <input className="finder" type="search" enterKeyHint="search" autoComplete="off" aria-label="Find in this list" placeholder="Find in this list" value={query} onChange={(event) => setQuery(event.target.value)} />
      <select aria-label="Filter by business" value={businessId} onChange={(event) => setBusinessId(event.target.value)}>
        <option value="">All businesses</option>
        {businesses.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
      </select>
      {actionLabel && (
        <button className="btn" type="button" disabled={!actionBusinessId} onClick={() => onAction(actionBusinessId)}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}

function usePlatformList(db) {
  const [query, setQuery] = useState("")
  const [businessId, setBusinessId] = useState("")
  const needle = query.trim().toLowerCase()
  function inBusiness(row) {
    return !businessId || sameId(row.business_id, businessId)
  }
  return { query, setQuery, businessId, setBusinessId, needle, inBusiness, businesses: db.business }
}

function ManageActions({ id, menu, setMenu, onView, onEdit }) {
  return (
    <td className="row-actions" data-label="">
      <ActionMenu
        id={id}
        menu={menu}
        setMenu={setMenu}
        options={[
          { label: "View", onClick: onView },
          ...(onEdit ? [{ label: "Edit", onClick: onEdit }] : []),
        ]}
      />
      <RowAction className="btn light row-edit" label="View" onClick={onView} />
      {onEdit && <RowAction className="btn light row-edit" label="Edit" onClick={onEdit} />}
    </td>
  )
}

function PlatformTeam({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.users.filter((row) => list.inBusiness(row) && `${row.name} ${row.email} ${row.user_type} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <>
      <PlatformBar {...list} actionLabel="Add doctor or staff" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/team/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No team member matches. Clear the search or pick a business to add someone." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Name</th><th>Business</th><th>Role</th><th>Service</th><th>Email</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="Name">{row.name}</td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="Role">{row.user_type}</td>
                <td data-label="Service">{nameOf.category(row.category_id)}</td>
                <td data-label="Email">{row.email || "—"}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/team/${row._id}`)} onEdit={() => onManage(row.business_id, `/team/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

function PlatformPatients({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.customer.filter((row) => list.inBusiness(row) && `${row.name} ${row.phone} ${row.email || ""} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <>
      <PlatformBar {...list} actionLabel="Add patient" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/customers/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No patient matches. Clear the search or pick a business to add a patient." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Name</th><th>Business</th><th>Phone</th><th>Email</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="Name">{row.name}</td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="Phone">{row.phone || "—"}</td>
                <td data-label="Email">{row.email || "—"}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/customers/${row._id}`)} onEdit={() => onManage(row.business_id, `/customers/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

function PlatformAppointments({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = [...db.appointment]
    .filter((row) => list.inBusiness(row) && `${nameOf.customer(row.customer_id)} ${nameOf.user(row.user_id)} ${nameOf.business(row.business_id)} ${row.status}`.toLowerCase().includes(list.needle))
    .sort((a, b) => b.start_time.localeCompare(a.start_time))
  return (
    <>
      <PlatformBar {...list} actionLabel="Book" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/appointments/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No appointment matches. Clear the search or pick a business to book a visit." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>When (IST)</th><th>Business</th><th>Patient</th><th>With</th><th>Branch</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="When (IST)">{ist(row.start_time)}<span className="sub">{inr(row.price)}</span></td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="Patient">{nameOf.customer(row.customer_id)}</td>
                <td data-label="With">{nameOf.user(row.user_id)}</td>
                <td data-label="Branch">{nameOf.branch(row.branch_id)}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/appointments/${row._id}`)} onEdit={() => onManage(row.business_id, `/appointments/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

function PlatformPayments({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.payment.filter((row) => list.inBusiness(row) && `${nameOf.customer(row.customer_id)} ${nameOf.business(row.business_id)} ${row.method} ${row.status}`.toLowerCase().includes(list.needle))
  return (
    <>
      <PlatformBar {...list} actionLabel="Add payment" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/payments/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No payment matches. Clear the search or pick a business to add a payment." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Patient</th><th>Business</th><th>Amount</th><th>Method</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="Patient">{nameOf.customer(row.customer_id)}</td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="Amount">{inr(row.amount)}</td>
                <td data-label="Method">{row.method}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/payments/${row._id}`)} onEdit={() => onManage(row.business_id, `/payments/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

function PlatformServices({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.category.filter((row) => list.inBusiness(row) && `${row.name} ${row.type} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <>
      <PlatformBar {...list} actionLabel="Add service" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/services/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No service matches. Clear the search or pick a business to add a service." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Name</th><th>Business</th><th>Type</th><th>Duration</th><th>Price</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="Name">{row.name}</td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="Type">{row.type}</td>
                <td data-label="Duration">{row.duration_minutes} min</td>
                <td data-label="Price">{inr(row.price)}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/services/${row._id}`)} onEdit={() => onManage(row.business_id, `/services/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

function PlatformBranches({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = (db.branch || []).filter((row) => list.inBusiness(row) && `${row.name} ${row.city} ${row.address} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <>
      <PlatformBar {...list} actionLabel="Add branch" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/branches/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No branch matches. Clear the search or pick a business to add a branch." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Name</th><th>Business</th><th>City</th><th>Phone</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="Name">{row.name}<span className="sub">{row.address}</span></td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="City">{row.city || "—"}</td>
                <td data-label="Phone">{row.phone || "—"}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/branches/${row._id}`)} onEdit={() => onManage(row.business_id, `/branches/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

function PlatformLeave({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.leave_management.filter((row) => list.inBusiness(row) && `${nameOf.user(row.user_id)} ${nameOf.business(row.business_id)} ${row.entry_type} ${row.status}`.toLowerCase().includes(list.needle))
  return (
    <>
      <PlatformBar {...list} actionLabel="Add hours or leave" actionBusinessId={list.businessId} onAction={(id) => onManage(id, "/leave/new")} />
      <article className="card">
        {!visible.length && <EmptyState text="No availability record matches. Clear the search or pick a business to add hours." />}
        {visible.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Person</th><th>Business</th><th>Type</th><th>Branch</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row._id}>
                <td data-label="Person">{nameOf.user(row.user_id)}</td>
                <td data-label="Business">{nameOf.business(row.business_id)}</td>
                <td data-label="Type">{row.entry_type}</td>
                <td data-label="Branch">{row.branch_id ? nameOf.branch(row.branch_id) : "—"}</td>
                <td data-label="Status"><Pill value={row.status} /></td>
                <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/leave/${row._id}`)} onEdit={() => onManage(row.business_id, `/leave/${row._id}/edit`)} />
              </tr>
            ))}
          </tbody>
        </table>}
      </article>
    </>
  )
}

export function PlatformBusinesses({ db, onCreate, onUpdateBusiness, onUpdateUser, onStatus, onManage }) {
  const [params, setParams] = useSearchParams()
  const blank = {
    name: "",
    type: "healthcare",
    city: "Mumbai",
    phone: "",
    email: "",
    adminName: "",
    adminEmail: "",
    adminPhone: "",
    adminPassword: "",
    adminDesignation: "Clinic Admin",
    adminStatus: "active",
  }
  const [mode, setMode] = useState(params.get("new") === "1" ? "new" : "list")
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(blank)
  const [note, setNote] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [menu, setMenu] = useActionMenu()

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function openNew() {
    setForm(blank)
    setEditingId(null)
    setNote("")
    setShowPassword(false)
    setMode("new")
    setParams({ new: "1" })
  }

  function openEdit(item) {
    const admin = adminFor(db, item._id)
    setEditingId(item._id)
    setForm({
      name: item.name,
      type: item.type,
      city: item.city || "",
      phone: item.phone || "",
      email: item.email || "",
      adminName: admin?.name || "",
      adminEmail: admin?.email || "",
      adminPhone: admin?.phone || "",
      adminPassword: "",
      adminDesignation: admin?.designation || "Clinic Admin",
      adminStatus: admin?.status || "active",
    })
    setNote("")
    setShowPassword(false)
    setMode("edit")
  }

  function save(event) {
    event.preventDefault()
    const emailTaken = db.users.some((user) => {
      const same = user.email.toLowerCase() === form.adminEmail.trim().toLowerCase()
      const admin = editingId ? adminFor(db, editingId) : null
      return same && user._id !== admin?._id
    })
    if (emailTaken) {
      setNote("That admin email is already used.")
      return
    }
    const business = {
      name: form.name.trim(),
      type: form.type,
      city: form.city.trim() || "Mumbai",
      phone: form.phone.trim(),
      email: form.email.trim(),
    }
    const admin = {
      name: form.adminName.trim(),
      email: form.adminEmail.trim(),
      phone: form.adminPhone.trim(),
      designation: form.adminDesignation.trim() || "Clinic Admin",
      status: form.adminStatus,
      user_type: "admin",
    }
    if (form.adminPassword.trim()) admin.password_hash = form.adminPassword.trim()
    if (mode === "new") {
      onCreate(business, admin)
    } else {
      onUpdateBusiness(editingId, business)
      const existing = adminFor(db, editingId)
      if (existing) onUpdateUser(existing._id, admin)
    }
    setMode("list")
    setParams({})
  }

  if (mode !== "list") {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>{mode === "new" ? "New business" : "Edit business"}</h1>
            <p>Save the business profile and the admin who will run it.</p>
          </div>
          <button className="btn back" type="button" onClick={() => { setMode("list"); setParams({}) }}>Back</button>
        </div>
        <form className="card" onSubmit={save}>
          <h2>Business</h2>
          <div className="form-grid">
            <label>Name<input value={form.name} onChange={(event) => setField("name", event.target.value)} autoComplete="organization" autoCapitalize="words" placeholder="Sharma Clinic" /></label>
            <label>Type
              <select value={form.type} onChange={(event) => setField("type", event.target.value)}>
                <option value="healthcare">healthcare</option>
                <option value="salon">salon</option>
              </select>
            </label>
            <label>City<input value={form.city} onChange={(event) => setField("city", event.target.value)} placeholder="Mumbai" /></label>
            <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setField("phone", event.target.value)} placeholder="02240001001" /></label>
            <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={form.email} onChange={(event) => setField("email", event.target.value)} placeholder="hello@sharmaclinic.example" /></label>
          </div>
          <h2>Admin user</h2>
          <div className="form-grid">
            <label>Name<input value={form.adminName} onChange={(event) => setField("adminName", event.target.value)} autoComplete="name" autoCapitalize="words" placeholder="Dr. Raj Sharma" /></label>
            <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={form.adminEmail} onChange={(event) => setField("adminEmail", event.target.value)} placeholder="raj@sharmaclinic.example" /></label>
            <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={form.adminPhone} onChange={(event) => setField("adminPhone", event.target.value)} placeholder="9876500101" /></label>
            <label>Password
              <span className="password-field">
                <input type={showPassword ? "text" : "password"} autoComplete={mode === "new" ? "new-password" : "current-password"} value={form.adminPassword} onChange={(event) => setField("adminPassword", event.target.value)} placeholder={mode === "edit" ? "Leave blank to keep the current password" : "Create a password"} />
                <button className="eye" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((current) => !current)}>
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </span>
            </label>
            <label>Designation<input value={form.adminDesignation} onChange={(event) => setField("adminDesignation", event.target.value)} placeholder="Clinic Admin" /></label>
            <label>User type<input value="admin" readOnly /></label>
            <label>Status
              <select value={form.adminStatus} onChange={(event) => setField("adminStatus", event.target.value)}>
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </label>
          </div>
          {note && <p className="super-note" role="alert">{note}</p>}
          <div className="form-actions">
            <button className="btn" type="submit">{mode === "new" ? "Save new business" : "Save changes"}</button>
          </div>
        </form>
      </>
    )
  }

  return (
    <>
      <div className="list-bar">
        <span />
        <button className="btn" type="button" onClick={openNew}>New business</button>
      </div>
      <article className="card">
        {!db.business.length && <EmptyState text="No businesses yet. Create a clinic or salon and its admin." />}
        {db.business.length > 0 && <table className="stack-table">
          <thead>
            <tr><th>Name</th><th>Type</th><th>City</th><th>Phone</th><th>Admin</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {db.business.map((item) => {
              const admin = adminFor(db, item._id)
              const next = item.status === "active" ? "inactive" : "active"
              return (
                <tr key={item._id}>
                  <td data-label="Name"><button className="linkish" type="button" onClick={() => onManage(item._id, "/")}>{item.name}</button></td>
                  <td data-label="Type">{item.type}</td>
                  <td data-label="City">{item.city}</td>
                  <td data-label="Phone">{item.phone || "—"}</td>
                  <td data-label="Admin">{admin ? admin.name : "None yet"}</td>
                  <td data-label="Status"><Pill value={item.status} /></td>
                  <td className="row-actions" data-label="">
                    <ActionMenu
                      id={item._id}
                      menu={menu}
                      setMenu={setMenu}
                      options={[
                        { label: "Manage desk", onClick: () => onManage(item._id, "/") },
                        { label: "Edit", onClick: () => openEdit(item) },
                        { label: next === "inactive" ? "Deactivate" : "Activate", onClick: () => onStatus(item._id, next) },
                      ]}
                    />
                    <RowAction className="btn light row-edit" label="Manage" onClick={() => onManage(item._id, "/")} />
                    <RowAction className="btn light row-edit" label="Edit" onClick={() => openEdit(item)} />
                    <RowAction className="btn light row-edit" label={next === "inactive" ? "Deactivate" : "Activate"} onClick={() => onStatus(item._id, next)} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>}
      </article>
    </>
  )
}
