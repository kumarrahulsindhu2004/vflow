import { lazy, Suspense, useState } from "react"
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { FiBriefcase, FiCalendar, FiCheck, FiClock, FiCreditCard, FiGrid, FiMapPin, FiPlus, FiUser, FiUsers } from "react-icons/fi"
import { ActionMenu, useActionMenu } from "../components/ActionMenu.jsx"
import ChartSkeleton from "../components/ChartSkeleton.jsx"
import { BarList, Panel, ScheduleList } from "../components/DashBlocks.jsx"
import DeskChrome from "../components/DeskChrome.jsx"
import EmptyState from "../components/EmptyState.jsx"
import { EyeIcon, EyeOffIcon } from "../components/EyeIcons.jsx"
import { SearchField } from "../components/ListBar.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import ServiceMark from "../components/ServiceMark.jsx"
import StatCard, { KpiStrip } from "../components/StatCard.jsx"
import Table from "../components/Table.jsx"
import { useToast } from "../components/Toast.jsx"
import NetBanner from "../NetBanner.jsx"
import { indiaDate, inr, ist } from "../lib/format.js"
import { dailyTrend, moneyTotals, scheduleList, sourceSplit, upcomingCount } from "../lib/insights.js"
import { SUPER_NAV, SUPER_PHONE_TABS } from "../lib/nav.js"
import { AGE_FILTERS, BLOOD_GROUPS, CONDITIONS, SOURCE_LABEL, ageValue, conditionText, hasConditions, matchesAge, matchesBlood, matchesCondition } from "../lib/patients.js"
import { blank, firstProblem, focusField, isEmail, isPhone } from "../lib/validate.js"
import { todayLine } from "./Dashboard.jsx"

const DashCharts = lazy(() => import("../DashCharts.jsx"))
const cap = (text) => String(text || "").replace(/^./, (letter) => letter.toUpperCase())
const TYPE_LABEL = { healthcare: "Clinic", salon: "Salon" }
const METHOD_LABEL = { upi: "UPI", cash: "Cash", card: "Card" }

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
  if (pathname.startsWith("/platform")) return <Navigate to="/platform" replace />
  return null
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
          clinic="VFlow platform"
          clinicMeta={`${db.business.length} ${db.business.length === 1 ? "business" : "businesses"}`}
          who="Super admin"
          whoMeta="Full access"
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
  const money = moneyTotals(db.payment)
  const active = db.business.filter((row) => row.status === "active").length
  const trend = dailyTrend(db.appointment)
  const sources = sourceSplit(db.appointment)
  const schedule = scheduleList(db.appointment)
  const ahead = upcomingCount(db.appointment)
  const doctors = db.users.filter((row) => row.user_type === "doctor").length
  const businessRows = db.business.map((item) => {
    const collected = db.payment.filter((row) => row.status === "paid" && sameId(row.business_id, item._id)).reduce((sum, row) => sum + Number(row.amount || 0), 0)
    const visits = db.appointment.filter((row) => sameId(row.business_id, item._id)).length
    return {
      id: item._id,
      label: item.name,
      value: collected,
      display: inr(collected),
      sub: `${TYPE_LABEL[item.type] || cap(item.type)} · ${item.city || "No city"} · ${visits} ${visits === 1 ? "appointment" : "appointments"}${item.status !== "active" ? " · Inactive" : ""}`,
      onOpen: () => onManage(item._id, "/"),
    }
  }).sort((a, b) => b.value - a.value)

  return (
    <div className="page dash">
      <PageHeader
        title="Platform overview"
        sub={`${todayLine()} · ${active} of ${db.business.length} businesses active`}
        actions={(
          <>
            <Link className="btn light" to="/platform/appointments"><FiCalendar aria-hidden="true" />All appointments</Link>
            <Link className="btn" to="/platform/businesses?new=1"><FiPlus aria-hidden="true" />New business</Link>
          </>
        )}
      />
      <KpiStrip label="Platform totals">
        <StatCard to="/platform/payments" label="Collected" value={inr(money.paid)} note={money.pendingCount ? `${inr(money.pending)} pending across all businesses` : "No pending payments"} Icon={FiCreditCard} />
        <StatCard to="/platform/appointments" label="Appointments" value={db.appointment.length} note={`${ahead} upcoming`} Icon={FiCalendar} />
        <StatCard to="/platform/businesses" label="Businesses" value={db.business.length} note={`${active} active · ${(db.branch || []).length} branches`} Icon={FiBriefcase} />
        <StatCard to="/platform/patients" label="Patients" value={db.customer.length} note={`${doctors} doctors on the platform`} Icon={FiUser} />
      </KpiStrip>
      <Suspense fallback={<ChartSkeleton />}>
        <DashCharts trend={trend} sources={sources} trendLink="/platform/appointments" />
      </Suspense>
      <section className="dash-row">
        <Panel
          title={schedule.mode === "upcoming" ? "Upcoming appointments" : "Recent appointments"}
          sub={schedule.mode === "upcoming" ? `Next ${schedule.rows.length} of ${schedule.total} across all businesses` : schedule.total ? "Nothing is booked ahead, so these are the latest visits" : ""}
          link="/platform/appointments"
        >
          <ScheduleList
            rows={schedule.rows}
            describe={(row) => ({
              title: nameOf.customer(row.customer_id),
              line: `${nameOf.business(row.business_id)} · ${nameOf.user(row.user_id)}`,
              aside: inr(row.price),
            })}
            onOpen={(row) => onManage(row.business_id, `/appointments/${row._id}`)}
            empty={<EmptyState icon={FiCalendar} text="Nothing booked yet. Open a business desk to book the first visit." to="/platform/businesses" label="Open businesses" />}
          />
        </Panel>
        <Panel title="Collected by business" sub="Select a business to open its desk" link="/platform/businesses" linkLabel="Businesses">
          <BarList
            items={businessRows}
            valueLabel="Collected by business"
            empty={<EmptyState icon={FiBriefcase} text="No businesses yet. Create a clinic or salon and its admin." to="/platform/businesses?new=1" label="New business" />}
          />
        </Panel>
      </section>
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

function PlatformList({ db, list, title, noun, total, placeholder, actionLabel, actionPath, onManage, headers, rows, icon, emptyText, render, extraFilters, extraActive }) {
  const filtered = list.needle || list.businessId || extraActive
  return (
    <div className="page list-page">
      <PageHeader
        section
        title={title}
        sub={`${total} ${noun} across ${db.business.length} ${db.business.length === 1 ? "business" : "businesses"}${filtered ? ` · ${rows.length} shown` : ""}`}
        actions={actionLabel ? (
          <button className="btn" type="button" disabled={!list.businessId} title={list.businessId ? undefined : "Choose a business first"} onClick={() => onManage(list.businessId, actionPath)}>
            <FiPlus aria-hidden="true" />{actionLabel}
          </button>
        ) : null}
      />
      <div className="list-bar visit-bar">
        <SearchField value={list.query} onChange={list.setQuery} placeholder={placeholder} />
        <select className="filter-select" aria-label="Filter by business" value={list.businessId} onChange={(event) => list.setBusinessId(event.target.value)}>
          <option value="">All businesses</option>
          {list.businesses.map((row) => <option key={row._id} value={row._id}>{row.name}</option>)}
        </select>
        {extraFilters}
        {actionLabel && !list.businessId && <span className="list-hint">Choose a business to add new {noun}</span>}
      </div>
      <article className="card">
        <Table
          headers={headers}
          rows={rows}
          icon={icon}
          empty={filtered ? `Nothing matches. Clear the search or choose another business.` : emptyText}
          render={render}
        />
      </article>
    </div>
  )
}

function ManageActions({ id, menu, setMenu, onView, onEdit }) {
  return (
    <td className="menu-cell row-actions" data-label="">
      <ActionMenu
        id={id}
        menu={menu}
        setMenu={setMenu}
        options={[
          { label: "View", onClick: onView },
          ...(onEdit ? [{ label: "Edit", onClick: onEdit }] : []),
        ]}
      />
    </td>
  )
}

function BusinessCell({ name }) {
  return <td data-label="Business"><span className="tag">{name}</span></td>
}

function PlatformTeam({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.users.filter((row) => list.inBusiness(row) && `${row.name} ${row.email} ${row.user_type} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <PlatformList
      db={db} list={list} title="Team" noun="people" total={db.users.length} placeholder="Search name, email or role"
      actionLabel="Add team member" actionPath="/team/new" onManage={onManage}
      headers={["Name", "Business", "Role", "Service", "Email", "Status", ""]} rows={visible} icon={FiUsers}
      emptyText="No team members yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="Name"><strong>{row.name}</strong>{row.designation && <span className="sub">{row.designation}</span>}</td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="Role"><span className={`tag tone-${row.user_type}`}>{cap(row.user_type)}</span></td>
          <td data-label="Service">{row.category_id ? nameOf.category(row.category_id) : <span className="muted">—</span>}</td>
          <td data-label="Email">{row.email || <span className="muted">—</span>}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/team/${row._id}`)} onEdit={() => onManage(row.business_id, `/team/${row._id}/edit`)} />
        </tr>
      )}
    />
  )
}

function PlatformPatients({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const [ageFilter, setAgeFilter] = useState("")
  const [bloodFilter, setBloodFilter] = useState("")
  const [conditionFilter, setConditionFilter] = useState("")
  const visible = db.customer.filter((row) => {
    if (!list.inBusiness(row)) return false
    if (!matchesAge(row, ageFilter) || !matchesBlood(row, bloodFilter) || !matchesCondition(row, conditionFilter)) return false
    const text = `${row.name} ${row.phone} ${row.email || ""} ${ageValue(row) ?? ""} ${row.blood_group || ""} ${conditionText(row)} ${SOURCE_LABEL[row.source] || row.source || ""} ${nameOf.business(row.business_id)}`.toLowerCase()
    return text.includes(list.needle)
  })
  return (
    <PlatformList
      db={db} list={list} title="Patients" noun="patients" total={db.customer.length} placeholder="Search name, phone, blood group or condition"
      actionLabel="Add patient" actionPath="/customers/new" onManage={onManage}
      extraActive={Boolean(ageFilter || bloodFilter || conditionFilter)}
      extraFilters={(
        <>
          <select className="filter-select" aria-label="Filter by age" value={ageFilter} onChange={(event) => setAgeFilter(event.target.value)}>
            {AGE_FILTERS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
          </select>
          <select className="filter-select" aria-label="Filter by blood group" value={bloodFilter} onChange={(event) => setBloodFilter(event.target.value)}>
            <option value="">All blood groups</option>
            {BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
            <option value="unset">Blood group not set</option>
          </select>
          <select className="filter-select" aria-label="Filter by known conditions" value={conditionFilter} onChange={(event) => setConditionFilter(event.target.value)}>
            <option value="">All conditions</option>
            <option value="any">Has a condition</option>
            <option value="none">None</option>
            {CONDITIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </>
      )}
      headers={["Name", "Business", "Phone", "Age", "Blood group", "Conditions", "Came via", "Status", ""]} rows={visible} icon={FiUser}
      emptyText="No patients yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="Name"><strong>{row.name}</strong>{row.email && <span className="sub">{row.email}</span>}</td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="Phone" className="mono">{row.phone || <span className="muted">—</span>}</td>
          <td data-label="Age">{ageValue(row) == null ? <span className="muted">—</span> : ageValue(row)}</td>
          <td data-label="Blood group">{row.blood_group ? <span className="tag">{row.blood_group}</span> : <span className="muted">—</span>}</td>
          <td data-label="Conditions">{hasConditions(row) ? conditionText(row) : <span className="muted">{conditionText(row) === "None" ? "None" : "—"}</span>}</td>
          <td data-label="Came via">{SOURCE_LABEL[row.source] || row.source || "—"}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/customers/${row._id}`)} onEdit={() => onManage(row.business_id, `/customers/${row._id}/edit`)} />
        </tr>
      )}
    />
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
    <PlatformList
      db={db} list={list} title="Appointments" noun="appointments" total={db.appointment.length} placeholder="Search patient, doctor or status"
      actionLabel="Book appointment" actionPath="/appointments/new" onManage={onManage}
      headers={["When (IST)", "Business", "Patient", "Doctor", "Branch", "Fee", "Status", ""]} rows={visible} icon={FiCalendar}
      emptyText="No appointments yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="When (IST)" className="nowrap">{ist(row.start_time)}</td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="Patient"><strong>{nameOf.customer(row.customer_id)}</strong></td>
          <td data-label="Doctor">{nameOf.user(row.user_id)}</td>
          <td data-label="Branch">{nameOf.branch(row.branch_id)}</td>
          <td data-label="Fee" className="num">{inr(row.price)}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/appointments/${row._id}`)} onEdit={() => onManage(row.business_id, `/appointments/${row._id}/edit`)} />
        </tr>
      )}
    />
  )
}

function PlatformPayments({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.payment.filter((row) => list.inBusiness(row) && `${nameOf.customer(row.customer_id)} ${nameOf.business(row.business_id)} ${row.method} ${row.status}`.toLowerCase().includes(list.needle))
  return (
    <PlatformList
      db={db} list={list} title="Payments" noun="payments" total={db.payment.length} placeholder="Search patient, method or status"
      actionLabel="Add payment" actionPath="/payments/new" onManage={onManage}
      headers={["Patient", "Business", "Method", "Amount", "Status", ""]} rows={visible} icon={FiCreditCard}
      emptyText="No payments yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="Patient"><strong>{nameOf.customer(row.customer_id)}</strong>{row.reference_no && <span className="sub">{row.reference_no}</span>}</td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="Method">{METHOD_LABEL[row.method] || cap(row.method)}</td>
          <td data-label="Amount" className="num">{inr(row.amount)}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/payments/${row._id}`)} onEdit={() => onManage(row.business_id, `/payments/${row._id}/edit`)} />
        </tr>
      )}
    />
  )
}

function PlatformServices({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.category.filter((row) => list.inBusiness(row) && `${row.name} ${row.type} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <PlatformList
      db={db} list={list} title="Services" noun="services" total={db.category.length} placeholder="Search name or type"
      actionLabel="Add service" actionPath="/services/new" onManage={onManage}
      headers={["Name", "Business", "Type", "Length", "Price", "Status", ""]} rows={visible} icon={FiGrid}
      emptyText="No services yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="Name"><ServiceMark row={row} /></td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="Type">{cap(row.type)}</td>
          <td data-label="Length">{row.duration_minutes} min</td>
          <td data-label="Price" className="num">{inr(row.price)}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/services/${row._id}`)} onEdit={() => onManage(row.business_id, `/services/${row._id}/edit`)} />
        </tr>
      )}
    />
  )
}

function PlatformBranches({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const all = db.branch || []
  const visible = all.filter((row) => list.inBusiness(row) && `${row.name} ${row.city} ${row.address} ${nameOf.business(row.business_id)}`.toLowerCase().includes(list.needle))
  return (
    <PlatformList
      db={db} list={list} title="Branches" noun="branches" total={all.length} placeholder="Search name, city or address"
      actionLabel="Add branch" actionPath="/branches/new" onManage={onManage}
      headers={["Branch", "Business", "City", "Phone", "Status", ""]} rows={visible} icon={FiMapPin}
      emptyText="No branches yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="Branch"><strong>{row.name}</strong><span className="sub">{row.address || "No address yet"}</span></td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="City">{row.city || <span className="muted">—</span>}</td>
          <td data-label="Phone" className="mono">{row.phone || <span className="muted">—</span>}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/branches/${row._id}`)} onEdit={() => onManage(row.business_id, `/branches/${row._id}/edit`)} />
        </tr>
      )}
    />
  )
}

function PlatformLeave({ db, onManage }) {
  const nameOf = lookup(db)
  const list = usePlatformList(db)
  const [menu, setMenu] = useActionMenu()
  const visible = db.leave_management.filter((row) => list.inBusiness(row) && `${nameOf.user(row.user_id)} ${nameOf.business(row.business_id)} ${row.entry_type} ${row.status}`.toLowerCase().includes(list.needle))
  return (
    <PlatformList
      db={db} list={list} title="Availability" noun="entries" total={db.leave_management.length} placeholder="Search person, type or status"
      actionLabel="Add hours or leave" actionPath="/leave/new" onManage={onManage}
      headers={["Person", "Business", "Type", "When", "Branch", "Status", ""]} rows={visible} icon={FiClock}
      emptyText="No working hours or leave yet."
      render={(row) => (
        <tr key={row._id}>
          <td data-label="Person"><strong>{nameOf.user(row.user_id)}</strong></td>
          <BusinessCell name={nameOf.business(row.business_id)} />
          <td data-label="Type">{row.entry_type === "leave" ? `${cap(row.leave_type || "")} leave`.trim() : "Working hours"}</td>
          <td data-label="When">{row.entry_type === "leave" ? `${indiaDate(row.start_date)} – ${indiaDate(row.end_date)}` : `${cap(row.day_of_week)} · ${row.start_time}–${row.end_time}`}</td>
          <td data-label="Branch">{row.branch_id ? nameOf.branch(row.branch_id) : <span className="muted">—</span>}</td>
          <td data-label="Status"><Pill value={row.status} /></td>
          <ManageActions id={row._id} menu={menu} setMenu={setMenu} onView={() => onManage(row.business_id, `/leave/${row._id}`)} onEdit={() => onManage(row.business_id, `/leave/${row._id}/edit`)} />
        </tr>
      )}
    />
  )
}

const EMPTY_BUSINESS = {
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

export function PlatformBusinesses({ db, onCreate, onUpdateBusiness, onUpdateUser, onStatus, onManage }) {
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const [mode, setMode] = useState(params.get("new") === "1" ? "new" : "list")
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_BUSINESS)
  const [invalid, setInvalid] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [query, setQuery] = useState("")
  const [menu, setMenu] = useActionMenu()

  function setField(key, value) {
    if (invalid === key) setInvalid("")
    setForm((current) => ({ ...current, [key]: value }))
  }

  function openNew() {
    setForm(EMPTY_BUSINESS)
    setEditingId(null)
    setInvalid("")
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
    setInvalid("")
    setShowPassword(false)
    setMode("edit")
  }

  function close() {
    setMode("list")
    setParams({})
  }

  function save(event) {
    event.preventDefault()
    const currentAdmin = editingId ? adminFor(db, editingId) : null
    const emailTaken = !blank(form.adminEmail) && db.users.some((user) => (user.email || "").toLowerCase() === form.adminEmail.trim().toLowerCase() && user._id !== currentAdmin?._id)
    const problem = firstProblem([
      [!blank(form.phone) && !isPhone(form.phone), "phone", "Business phone should have 10 to 13 digits"],
      [!blank(form.email) && !isEmail(form.email), "email", "Enter a business email like hello@clinic.com"],
      [!blank(form.adminEmail) && !isEmail(form.adminEmail), "adminEmail", "Enter an email like name@clinic.com"],
      [emailTaken, "adminEmail", "That admin email is already used by someone else"],
      [!blank(form.adminPhone) && !isPhone(form.adminPhone), "adminPhone", "Admin phone should have 10 to 13 digits"],
      [!blank(form.adminPassword) && form.adminPassword.trim().length < 6, "adminPassword", "Password needs at least 6 characters"],
    ])
    if (problem) {
      setInvalid(problem.field)
      toast(problem.message, { tone: "error" })
      focusField(problem.field)
      return
    }
    const business = {
      name: form.name.trim() || "Unnamed business",
      type: form.type,
      city: form.city.trim() || "Mumbai",
      phone: form.phone.trim(),
      email: form.email.trim(),
    }
    const admin = {
      name: form.adminName.trim() || "Unnamed admin",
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
      if (currentAdmin) onUpdateUser(currentAdmin._id, admin)
    }
    close()
  }

  const bad = (key) => (invalid === key ? true : undefined)

  if (mode !== "list") {
    const title = mode === "new" ? "New business" : `Edit ${form.name || "business"}`
    return (
      <form className="screen-form page" onSubmit={save} noValidate>
        <PageHeader
          crumbs={<Crumbs to="/platform/businesses" section="Businesses" current={title} />}
          title={title}
          sub="The business profile and the admin who runs its desk"
        />
        <section className="panel form-panel">
          <fieldset className="form-section">
            <legend>Business</legend>
            <div className="form-grid">
              <label>Business name <span className="optional">Optional</span><input name="name" aria-invalid={bad("name")} value={form.name} onChange={(event) => setField("name", event.target.value)} autoComplete="organization" autoCapitalize="words" placeholder="e.g. Sharma Clinic" /></label>
              <label>Type
                <select value={form.type} onChange={(event) => setField("type", event.target.value)}>
                  <option value="healthcare">Clinic</option>
                  <option value="salon">Salon</option>
                </select>
              </label>
              <label>City<input value={form.city} onChange={(event) => setField("city", event.target.value)} autoCapitalize="words" placeholder="e.g. Mumbai" /></label>
              <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={bad("phone")} type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(event) => setField("phone", event.target.value)} placeholder="Front desk number" /></label>
              <label className="full">Email <span className="optional">Optional</span><input name="email" aria-invalid={bad("email")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={form.email} onChange={(event) => setField("email", event.target.value)} placeholder="hello@clinic.com" /></label>
            </div>
          </fieldset>
          <fieldset className="form-section">
            <legend>Admin</legend>
            <p className="form-note">This person signs in to run the desk: bookings, team, patients and payments.</p>
            <div className="form-grid">
              <label>Full name <span className="optional">Optional</span><input name="adminName" aria-invalid={bad("adminName")} value={form.adminName} onChange={(event) => setField("adminName", event.target.value)} autoComplete="name" autoCapitalize="words" placeholder="e.g. Dr. Raj Sharma" /></label>
              <label>Job title<input value={form.adminDesignation} onChange={(event) => setField("adminDesignation", event.target.value)} placeholder="e.g. Clinic Admin" /></label>
              <label>Email <span className="optional">Optional</span><input name="adminEmail" aria-invalid={bad("adminEmail")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={form.adminEmail} onChange={(event) => setField("adminEmail", event.target.value)} placeholder="name@clinic.com" /></label>
              <label>Phone <span className="optional">Optional</span><input name="adminPhone" aria-invalid={bad("adminPhone")} type="tel" inputMode="tel" autoComplete="tel" value={form.adminPhone} onChange={(event) => setField("adminPhone", event.target.value)} placeholder="10-digit mobile number" /></label>
              <label>Password {mode === "edit" && <span className="optional">Optional</span>}
                <span className="password-field">
                  <input name="adminPassword" aria-invalid={bad("adminPassword")} type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.adminPassword} onChange={(event) => setField("adminPassword", event.target.value)} placeholder={mode === "edit" ? "Leave blank to keep the current one" : "At least 6 characters"} />
                  <button className="eye" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((current) => !current)}>
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </span>
              </label>
              <label>Account status
                <select value={form.adminStatus} onChange={(event) => setField("adminStatus", event.target.value)}>
                  <option value="active">Active, can sign in</option>
                  <option value="inactive">Inactive, cannot sign in</option>
                </select>
              </label>
            </div>
          </fieldset>
          <div className="form-actions">
            <button className="btn g" type="button" onClick={close}>Cancel</button>
            <button className="btn p" type="submit"><FiCheck aria-hidden="true" />{mode === "new" ? "Create business" : "Save changes"}</button>
          </div>
        </section>
      </form>
    )
  }

  const needle = query.trim().toLowerCase()
  const visible = db.business.filter((item) => `${item.name} ${item.city || ""} ${item.type} ${adminFor(db, item._id)?.name || ""}`.toLowerCase().includes(needle))
  const active = db.business.filter((row) => row.status === "active").length

  return (
    <div className="page list-page">
      <PageHeader
        section
        title="Businesses"
        sub={`${db.business.length} on the platform · ${active} active`}
        actions={<button className="btn" type="button" onClick={openNew}><FiPlus aria-hidden="true" />New business</button>}
      />
      <div className="list-bar">
        <SearchField value={query} onChange={setQuery} placeholder="Search name, city or admin" />
      </div>
      <article className="card">
        <Table
          headers={["Business", "Type", "City", "Admin", "Status", ""]}
          rows={visible}
          icon={FiBriefcase}
          empty={needle ? "No business matches that search." : "No businesses yet. Create a clinic or salon and its admin."}
          render={(item) => {
            const admin = adminFor(db, item._id)
            const next = item.status === "active" ? "inactive" : "active"
            return (
              <tr key={item._id} className="click-row" tabIndex={0} onClick={() => onManage(item._id, "/")} onKeyDown={(event) => { if (event.key === "Enter") onManage(item._id, "/") }}>
                <td data-label="Business"><strong>{item.name}</strong>{item.phone && <span className="sub mono">{item.phone}</span>}</td>
                <td data-label="Type"><span className={`tag tone-${item.type}`}>{TYPE_LABEL[item.type] || cap(item.type)}</span></td>
                <td data-label="City">{item.city || <span className="muted">—</span>}</td>
                <td data-label="Admin">{admin ? <>{admin.name}<span className="sub">{admin.email}</span></> : <span className="muted">No admin yet</span>}</td>
                <td data-label="Status"><Pill value={item.status} /></td>
                <td className="menu-cell row-actions" data-label="" onClick={(event) => event.stopPropagation()}>
                  <ActionMenu
                    id={item._id}
                    menu={menu}
                    setMenu={setMenu}
                    options={[
                      { label: "Manage desk", onClick: () => onManage(item._id, "/") },
                      { label: "Edit", onClick: () => openEdit(item) },
                      { label: next === "inactive" ? "Deactivate" : "Activate", danger: next === "inactive", onClick: () => onStatus(item._id, next) },
                    ]}
                  />
                </td>
              </tr>
            )
          }}
        />
      </article>
    </div>
  )
}
