import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { nextId, seed } from "./seed.js"
import { FiChevronRight, FiGlobe } from "react-icons/fi"
import NetBanner from "./NetBanner.jsx"
import { BrandMark } from "./components/Brand.jsx"
import DeskChrome from "./components/DeskChrome.jsx"
import EmptyState from "./components/EmptyState.jsx"
import { useToast } from "./components/Toast.jsx"
import { initials } from "./lib/format.js"
import { DOCTOR_NAV, DOCTOR_PHONE_TABS, NAV, SUPER_CLINIC_NAV } from "./lib/nav.js"
import Dashboard from "./pages/Dashboard.jsx"
import DoctorDashboard from "./pages/DoctorDashboard.jsx"
import SuperDesk from "./pages/platform.jsx"
import BranchPage from "./pages/BranchPage.jsx"
import BranchView from "./pages/BranchView.jsx"
import CategoryPage from "./pages/CategoryPage.jsx"
import ServiceView from "./pages/ServiceView.jsx"
import ServiceWizard from "./pages/ServiceWizard.jsx"
import BranchWizard from "./pages/BranchWizard.jsx"
import TeamPage from "./pages/TeamPage.jsx"
import DoctorProfile from "./pages/DoctorProfile.jsx"
import PersonWizard, { EditPerson } from "./pages/PersonWizard.jsx"
import CustomerPage from "./pages/CustomerPage.jsx"
import PatientView from "./pages/PatientView.jsx"
import PatientWizard from "./pages/PatientWizard.jsx"
import LeavePage from "./pages/LeavePage.jsx"
import LeaveView from "./pages/LeaveView.jsx"
import AppointmentPage from "./pages/AppointmentPage.jsx"
import AppointmentDetail from "./pages/AppointmentDetail.jsx"
import BookWizard from "./pages/BookWizard.jsx"
import PaymentPage from "./pages/PaymentPage.jsx"
import PaymentView from "./pages/PaymentView.jsx"
import { EditRecord, RecordForm } from "./pages/RecordForm.jsx"

export default function App() {
  const navigate = useNavigate()
  const toast = useToast()
  const { pathname } = useLocation()
  const [db, setDb] = useState(seed)
  const [adminId, setAdminId] = useState(null)
  const [superOn, setSuperOn] = useState(false)
  const [actingBusinessId, setActingBusinessId] = useState(null)
  const pendingBusinessId = useRef(null)
  const [query, setQuery] = useState("")

  const actingBusiness = superOn ? db.business.find((item) => String(item._id) === String(actingBusinessId)) : null
  const deskAdmin = actingBusiness
    ? db.users.find((user) => String(user.business_id) === String(actingBusiness._id) && user.user_type === "admin")
    : db.users.find((user) => user._id === adminId)
  const admin = actingBusiness
    ? (deskAdmin || { _id: 0, name: "Super admin", business_id: actingBusiness._id, user_type: "admin", status: "active" })
    : deskAdmin
  const isDoctor = !actingBusiness && admin?.user_type === "doctor"
  const businessId = actingBusiness?._id || admin?.business_id
  const business = db.business.find((item) => item._id === businessId)

  const manageBusiness = useCallback((id, path = "/") => {
    pendingBusinessId.current = id
    setQuery("")
    setActingBusinessId(id)
    navigate(path)
  }, [navigate])

  const leaveBusiness = useCallback(() => {
    pendingBusinessId.current = null
    setActingBusinessId(null)
    setQuery("")
    navigate("/platform")
  }, [navigate])

  useEffect(() => {
    if (pendingBusinessId.current != null && !pathname.startsWith("/platform")) {
      setActingBusinessId(pendingBusinessId.current)
      pendingBusinessId.current = null
      return
    }
    if (actingBusinessId && pathname.startsWith("/platform") && pendingBusinessId.current == null) {
      setActingBusinessId(null)
    }
  }, [actingBusinessId, pathname])

  const scope = useMemo(() => {
    const byBusiness = (rows) => rows.filter((row) => row.business_id === businessId)
    const appointment = byBusiness(db.appointment).filter((row) => !isDoctor || String(row.user_id) === String(adminId))
    const patientIds = new Set(appointment.map((row) => String(row.customer_id)))
    const leave = byBusiness(db.leave_management).filter((row) => !isDoctor || String(row.user_id) === String(adminId))
    const branchIds = new Set(leave.filter((row) => row.branch_id).map((row) => String(row.branch_id)))
    return {
      branch: byBusiness(db.branch || []).filter((row) => !isDoctor || branchIds.has(String(row._id))),
      category: byBusiness(db.category),
      users: byBusiness(db.users),
      customer: byBusiness(db.customer).filter((row) => !isDoctor || patientIds.has(String(row._id))),
      leave_management: leave,
      appointment,
      payment: byBusiness(db.payment).filter((row) => !isDoctor || appointment.some((visit) => visit._id === row.appointment_id)),
    }
  }, [db, businessId, isDoctor, adminId])

  const sameId = (rowId, id) => String(rowId) === String(id)
  const nameOf = {
    user: (id) => db.users.find((row) => sameId(row._id, id))?.name || "—",
    customer: (id) => db.customer.find((row) => sameId(row._id, id))?.name || "—",
    category: (id) => db.category.find((row) => sameId(row._id, id))?.name || "—",
    branch: (id) => (db.branch || []).find((row) => sameId(row._id, id))?.name || "—",
  }

  function update(collection, id, record) {
    setDb((current) => ({
      ...current,
      [collection]: current[collection].map((row) => (
        row._id === id ? { ...row, ...record, _id: row._id, business_id: row.business_id } : row
      )),
    }))
    toast("Changes saved")
  }

  function addTeamMember({ person, categoryId, draftCategory, branchIds, draftBranch, windows }) {
    setDb((current) => {
      let category = current.category
      let category_id = categoryId ? Number(categoryId) : null
      if (draftCategory) {
        category_id = nextId(category)
        category = [...category, {
          _id: category_id,
          business_id: businessId,
          name: draftCategory.name,
          type: draftCategory.type,
          duration_minutes: Number(draftCategory.duration_minutes),
          price: Number(draftCategory.price),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: "active",
        }]
      }
      let branch = current.branch || []
      const ids = branchIds.map(Number)
      if (draftBranch) {
        const branch_id = nextId(branch)
        branch = [...branch, {
          _id: branch_id,
          business_id: businessId,
          name: draftBranch.name,
          city: draftBranch.city,
          address: draftBranch.address,
          phone: draftBranch.phone,
          status: "active",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }]
        ids.push(branch_id)
      }
      const userId = nextId(current.users)
      const now = new Date().toISOString()
      const user = {
        _id: userId,
        business_id: businessId,
        category_id,
        name: person.name,
        email: person.email,
        phone: person.phone,
        password_hash: person.password,
        user_type: person.user_type,
        designation: person.designation,
        branch_ids: ids,
        status: person.status || "active",
        created_at: now,
        updated_at: now,
      }
      let leave = current.leave_management
      windows.forEach((window) => {
        const branch_id = window.branchKey === "new" ? ids[ids.length - 1] : Number(window.branchKey)
        leave = [...leave, {
          _id: nextId(leave),
          business_id: businessId,
          user_id: userId,
          branch_id,
          entry_type: "availability",
          day_of_week: window.day,
          start_time: window.start,
          end_time: window.end,
          is_half_day: false,
          status: "active",
          created_at: now,
          updated_at: now,
        }]
      })
      return {
        ...current,
        category,
        branch,
        users: [...current.users, user],
        leave_management: leave,
      }
    })
    toast(`${person.name} added to the team`, { text: windows.length ? `${windows.length} weekly ${windows.length === 1 ? "slot" : "slots"} saved` : undefined })
  }

  function updateTeamMember(userId, { person, categoryId, draftCategory, branchIds, draftBranch, windows, profileOnly }) {
    if (profileOnly) {
      setDb((current) => ({
        ...current,
        users: current.users.map((row) => {
          if (String(row._id) !== String(userId)) return row
          const next = {
            ...row,
            name: person.name,
            email: person.email,
            phone: person.phone,
            designation: person.designation,
            updated_at: new Date().toISOString(),
          }
          if (person.password) next.password_hash = person.password
          return next
        }),
      }))
      toast("Profile updated")
      return
    }
    setDb((current) => {
      let category = current.category
      let category_id = categoryId ? Number(categoryId) : null
      if (draftCategory) {
        category_id = nextId(category)
        category = [...category, {
          _id: category_id,
          business_id: businessId,
          name: draftCategory.name,
          type: draftCategory.type,
          duration_minutes: Number(draftCategory.duration_minutes),
          price: Number(draftCategory.price),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          status: "active",
        }]
      }
      let branch = current.branch || []
      const ids = branchIds.map(Number)
      if (draftBranch) {
        const branch_id = nextId(branch)
        branch = [...branch, {
          _id: branch_id,
          business_id: businessId,
          name: draftBranch.name,
          city: draftBranch.city,
          address: draftBranch.address,
          phone: draftBranch.phone,
          status: "active",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }]
        ids.push(branch_id)
      }
      const now = new Date().toISOString()
      const users = current.users.map((row) => {
        if (String(row._id) !== String(userId)) return row
        const next = {
          ...row,
          category_id,
          name: person.name,
          email: person.email,
          phone: person.phone,
          user_type: person.user_type,
          designation: person.designation,
          branch_ids: ids,
          status: person.status || row.status,
          updated_at: now,
        }
        if (person.password) next.password_hash = person.password
        return next
      })
      let leave = current.leave_management.filter((row) => !(String(row.user_id) === String(userId) && row.entry_type === "availability"))
      windows.forEach((window) => {
        const branch_id = window.branchKey === "new" ? ids[ids.length - 1] : Number(window.branchKey)
        leave = [...leave, {
          _id: nextId(leave),
          business_id: businessId,
          user_id: Number(userId) || userId,
          branch_id,
          entry_type: "availability",
          day_of_week: window.day,
          start_time: window.start,
          end_time: window.end,
          is_half_day: false,
          status: "active",
          created_at: now,
          updated_at: now,
        }]
      })
      return {
        ...current,
        category,
        branch,
        users,
        leave_management: leave,
      }
    })
    toast(`${person.name} updated`)
  }

  function add(collection, record) {
    setDb((current) => ({
      ...current,
      [collection]: [...current[collection], { ...record, _id: nextId(current[collection]), business_id: businessId }],
    }))
    const added = {
      branch: "Branch added",
      category: "Service added",
      customer: "Patient added",
      payment: "Payment recorded",
      leave_management: record.entry_type === "leave" ? (isDoctor ? "Leave request sent" : "Leave added") : "Working hours added",
    }
    toast(added[collection] || "Saved", { text: collection === "leave_management" && record.entry_type === "leave" && record.status === "pending" ? "It waits for approval before it blocks bookings." : undefined })
  }

  function addCustomerThenVisit(customer, appointment, payment) {
    setDb((current) => {
      const customerId = nextId(current.customer)
      const appointmentId = nextId(current.appointment)
      return {
        ...current,
        customer: [...current.customer, { ...customer, _id: customerId, business_id: businessId, status: "active" }],
        appointment: [...current.appointment, { ...appointment, _id: appointmentId, customer_id: customerId, business_id: businessId }],
        payment: [...current.payment, {
          ...payment,
          _id: nextId(current.payment),
          business_id: businessId,
          appointment_id: appointmentId,
          customer_id: customerId,
        }],
      }
    })
    toast("Appointment booked", { text: `${customer.name} was added as a new patient.` })
  }

  function addVisit(appointment, payment) {
    setDb((current) => {
      const appointmentId = nextId(current.appointment)
      return {
        ...current,
        appointment: [...current.appointment, { ...appointment, _id: appointmentId, business_id: businessId }],
        payment: [...current.payment, {
          ...payment,
          _id: nextId(current.payment),
          business_id: businessId,
          appointment_id: appointmentId,
          customer_id: appointment.customer_id,
        }],
      }
    })
    toast("Appointment booked", { text: `For ${nameOf.customer(appointment.customer_id)} with ${nameOf.user(appointment.user_id)}` })
  }

  function setStatus(collection, id, status) {
    setDb((current) => ({
      ...current,
      [collection]: current[collection].map((row) => (row._id === id ? { ...row, status } : row)),
    }))
    const label = { approved: "Leave approved", rejected: "Leave rejected", active: "Activated", inactive: "Deactivated" }[status] || "Status updated"
    toast(label, { tone: status === "rejected" || status === "inactive" ? "info" : "success" })
  }

  function createBusinessWithAdmin(business, admin) {
    setDb((current) => {
      const businessId = nextId(current.business)
      return {
        ...current,
        business: [...current.business, {
          ...business,
          _id: businessId,
          timezone: "Asia/Kolkata",
          status: "active",
        }],
        users: [...current.users, {
          ...admin,
          _id: nextId(current.users),
          business_id: businessId,
          category_id: null,
          user_type: "admin",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }],
      }
    })
    toast(`${business.name} created`, { text: `${admin.name} can now sign in to run the desk.` })
  }

  function updateBusiness(id, patch) {
    setDb((current) => ({
      ...current,
      business: current.business.map((row) => (row._id === id ? { ...row, ...patch } : row)),
    }))
    toast("Business updated")
  }

  function updateUser(id, patch) {
    setDb((current) => ({
      ...current,
      users: current.users.map((row) => (row._id === id ? { ...row, ...patch, updated_at: new Date().toISOString() } : row)),
    }))
  }

  if (superOn && !actingBusiness) {
    return (
      <SuperDesk
        db={db}
        onCreateBusiness={createBusinessWithAdmin}
        onUpdateBusiness={updateBusiness}
        onUpdateUser={updateUser}
        onBusinessStatus={(id, status) => setStatus("business", id, status)}
        onExit={() => {
          setSuperOn(false)
          setActingBusinessId(null)
        }}
        onManage={manageBusiness}
      />
    )
  }

  if (!admin || !business) {
    const admins = db.users.filter((user) => user.user_type === "admin" && user.status === "active")
    const doctors = db.users.filter((user) => user.user_type === "doctor" && user.status === "active")
    const pick = (person, meta, tone) => (
      <button key={person._id} type="button" className="admin-pick" onClick={() => setAdminId(person._id)}>
        <span className={`avatar tone-${tone}`} aria-hidden="true">{initials(person.name)}</span>
        <span className="pick-copy">
          <span className="pick-name">{person.name}</span>
          <span className="pick-meta">{meta}</span>
        </span>
        <FiChevronRight className="pick-go" aria-hidden="true" />
      </button>
    )
    return (
      <div className="login">
        <NetBanner />
        <section className="login-brand">
          <span className="brand"><BrandMark size={36} /><span className="brand-name">VFlow</span></span>
          <div className="login-copy">
            <h1>Appointments, patients and payments in one calm desk.</h1>
            <p>Built for clinics and salons across India. Book in seconds, see who is free, and know what was collected today.</p>
          </div>
          <ul className="login-points">
            <li>Live availability for every doctor and branch</li>
            <li>Bookings from WhatsApp, calls, website and the front desk</li>
            <li>Receipts and payment tracking in rupees</li>
          </ul>
        </section>
        <section className="login-panel">
          <div className="login-card">
            <div className="login-head">
              <h2>Sign in to a desk</h2>
              <p>Choose an account to continue. This demo has no passwords.</p>
            </div>
            <p className="login-group">Platform</p>
            <button type="button" className="admin-pick" onClick={() => { setSuperOn(true); navigate("/platform") }}>
              <span className="avatar tone-super" aria-hidden="true"><FiGlobe /></span>
              <span className="pick-copy">
                <span className="pick-name">Super admin</span>
                <span className="pick-meta">Every business, desk and report</span>
              </span>
              <FiChevronRight className="pick-go" aria-hidden="true" />
            </button>
            <p className="login-group">Clinic admins</p>
            {!admins.length && <EmptyState compact text="No admin can sign in yet. Open Super admin to create a clinic or salon." />}
            {admins.map((person) => pick(person, db.business.find((item) => item._id === person.business_id)?.name || "Business", "admin"))}
            <p className="login-group">Doctors</p>
            {!doctors.length && <EmptyState compact text="No doctor can sign in yet. Add one from a clinic desk." />}
            {doctors.map((person) => pick(person, `${person.designation || "Doctor"} · ${db.business.find((item) => item._id === person.business_id)?.name || ""}`, "doctor"))}
          </div>
        </section>
      </div>
    )
  }

  const nav = actingBusiness ? SUPER_CLINIC_NAV : isDoctor ? DOCTOR_NAV : NAV
  const pageTitle = pathname.startsWith("/platform") ? "All businesses" : nav.find(([path]) => path !== "/" && path !== "/platform" && pathname.startsWith(path))?.[1] || "Dashboard"
  const deskOnly = <Navigate to="/" replace />

  return (
    <div className="shell" data-vertical={business.type === "salon" ? "salon" : "healthcare"}>
      <NetBanner />
      <div className="layout">
        <DeskChrome
          title={pageTitle}
          items={nav}
          phoneTabs={isDoctor ? DOCTOR_PHONE_TABS : undefined}
          counts={Object.fromEntries(Object.entries(scope).map(([key, rows]) => [key, rows.length]))}
          home="/"
          clinic={business.name}
          clinicMeta={`${business.type === "salon" ? "Salon" : "Clinic"}${business.city ? ` · ${business.city}` : ""}`}
          who={actingBusiness ? "Super admin" : admin.name}
          whoMeta={actingBusiness ? "Managing this desk" : (admin.designation || (isDoctor ? "Doctor" : "Admin"))}
          whoMark={actingBusiness ? "SA" : initials(admin.name)}
          onLogout={() => {
            setAdminId(null)
            setActingBusinessId(null)
            setSuperOn(false)
            navigate("/")
          }}
        />
        <main className="main" id="main">
          {actingBusiness && (
            <div className="super-banner" role="status">
              <p>Managing <strong>{business.name}</strong> as super admin. Changes apply to this business.</p>
              <button className="btn sm" type="button" onClick={leaveBusiness}>Back to platform</button>
            </div>
          )}
          <Routes>
            <Route path="/platform/*" element={actingBusiness ? null : deskOnly} />
            <Route path="/" element={isDoctor ? <DoctorDashboard business={business} doctor={admin} scope={scope} nameOf={nameOf} /> : <Dashboard business={business} scope={scope} nameOf={nameOf} />} />
            <Route path="/business" element={<Navigate to="/" replace />} />
            <Route path="/profile" element={isDoctor ? <DoctorProfile rows={scope.users} categories={scope.category} branches={scope.branch} hours={scope.leave_management} visits={scope.appointment} personId={admin._id} backTo="/" backLabel="Back" /> : deskOnly} />
            <Route path="/profile/edit" element={isDoctor ? <PersonWizard key={admin._id} scope={scope} business={business} onSave={(payload) => updateTeamMember(admin._id, payload)} back="/profile" person={admin} selfEdit /> : deskOnly} />
            <Route path="/branches" element={isDoctor ? deskOnly : <BranchPage rows={scope.branch} query={query} setQuery={setQuery} />} />
            <Route path="/branches/new" element={isDoctor ? deskOnly : <BranchWizard onSave={add} back="/branches" />} />
            <Route path="/branches/:id/edit" element={isDoctor ? deskOnly : <EditRecord collection="branch" kind="branch" scope={scope} business={business} onUpdate={update} back="/branches" />} />
            <Route path="/branches/:id" element={isDoctor ? deskOnly : <BranchView rows={scope.branch} />} />
            <Route path="/services" element={isDoctor ? deskOnly : <CategoryPage rows={scope.category} query={query} setQuery={setQuery} />} />
            <Route path="/services/new" element={isDoctor ? deskOnly : <ServiceWizard business={business} onSave={add} back="/services" />} />
            <Route path="/services/:id/edit" element={isDoctor ? deskOnly : <EditRecord collection="category" kind="category" scope={scope} business={business} onUpdate={update} back="/services" />} />
            <Route path="/services/:id" element={isDoctor ? deskOnly : <ServiceView rows={scope.category} />} />
            <Route path="/team" element={isDoctor ? deskOnly : <TeamPage rows={scope.users} categories={scope.category} branches={scope.branch} hours={scope.leave_management} />} />
            <Route path="/team/new" element={isDoctor ? deskOnly : <PersonWizard key="new" scope={scope} business={business} onSave={addTeamMember} back="/team" />} />
            <Route path="/team/:id/edit" element={isDoctor ? deskOnly : <EditPerson scope={scope} business={business} onSave={updateTeamMember} back="/team" />} />
            <Route path="/team/:id" element={isDoctor ? deskOnly : <DoctorProfile rows={scope.users} categories={scope.category} branches={scope.branch} hours={scope.leave_management} visits={scope.appointment} />} />
            <Route path="/customers" element={<CustomerPage rows={scope.customer} query={query} setQuery={setQuery} canAdd={!isDoctor} canEdit={!isDoctor} />} />
            <Route path="/customers/new" element={isDoctor ? deskOnly : <PatientWizard onSave={add} back="/customers" />} />
            <Route path="/customers/:id/edit" element={isDoctor ? deskOnly : <EditRecord collection="customer" kind="customer" scope={scope} business={business} onUpdate={update} back="/customers" />} />
            <Route path="/customers/:id" element={<PatientView rows={scope.customer} visits={scope.appointment} nameOf={nameOf} canEdit={!isDoctor} />} />
            <Route path="/leave" element={<LeavePage rows={scope.leave_management} users={scope.users} branches={isDoctor ? scope.branch : db.branch.filter((row) => row.business_id === businessId)} categories={scope.category} visits={scope.appointment} nameOf={nameOf} onStatus={(id, status) => setStatus("leave_management", id, status)} lockedUserId={isDoctor ? admin._id : undefined} canApprove={!isDoctor} canAddHours={!isDoctor} canEdit />} />
            <Route path="/leave/new" element={isDoctor ? <DoctorLeaveNew scope={scope} business={business} branches={db.branch.filter((row) => row.business_id === businessId)} onSave={add} doctorId={admin._id} /> : <RecordForm kind="leave_management" scope={scope} business={business} onSave={add} back="/leave" />} />
            <Route path="/leave/:id/edit" element={isDoctor ? <DoctorLeaveEdit scope={scope} business={business} onUpdate={update} doctorId={admin._id} /> : <EditRecord collection="leave_management" kind="leave_management" scope={scope} business={business} onUpdate={update} back="/leave" />} />
            <Route path="/leave/:id" element={<LeaveView rows={scope.leave_management} users={scope.users} branches={db.branch.filter((row) => row.business_id === businessId)} hoursEditable={!isDoctor} />} />
            <Route path="/appointments" element={<AppointmentPage rows={scope.appointment} branches={db.branch.filter((row) => row.business_id === businessId)} users={scope.users} customers={scope.customer} nameOf={nameOf} query={query} setQuery={setQuery} canBook={!isDoctor} canEdit={!isDoctor} />} />
            <Route path="/appointments/new" element={isDoctor ? deskOnly : <BookWizard scope={scope} onSaveVisit={addVisit} onSaveCustomerVisit={addCustomerThenVisit} back="/appointments" />} />
            <Route path="/appointments/:id/edit" element={isDoctor ? deskOnly : <EditRecord collection="appointment" kind="appointment" scope={scope} business={business} onUpdate={update} back="/appointments" />} />
            <Route path="/appointments/:id" element={<AppointmentDetail rows={scope.appointment} branches={db.branch.filter((row) => row.business_id === businessId)} customers={scope.customer} payments={scope.payment} nameOf={nameOf} business={business} canEdit={!isDoctor} />} />
            <Route path="/payments" element={isDoctor ? deskOnly : <PaymentPage rows={scope.payment} nameOf={nameOf} query={query} setQuery={setQuery} />} />
            <Route path="/payments/new" element={isDoctor ? deskOnly : <RecordForm kind="payment" scope={scope} business={business} onSave={add} back="/payments" />} />
            <Route path="/payments/:id/edit" element={isDoctor ? deskOnly : <EditRecord collection="payment" kind="payment" scope={scope} business={business} onUpdate={update} back="/payments" />} />
            <Route path="/payments/:id" element={isDoctor ? deskOnly : <PaymentView rows={scope.payment} nameOf={nameOf} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

function DoctorLeaveNew({ scope, business, branches, onSave, doctorId }) {
  const [params] = useSearchParams()
  if (params.get("type") === "availability") return <Navigate to="/leave" replace />
  return <RecordForm kind="leave_management" scope={{ ...scope, branch: branches }} business={business} onSave={onSave} back="/leave" lockUserId={doctorId} lockLeave />
}

function DoctorLeaveEdit({ scope, business, onUpdate, doctorId }) {
  const { id } = useParams()
  const row = scope.leave_management.find((item) => String(item._id) === String(id))
  if (!row || row.entry_type !== "leave" || String(row.user_id) !== String(doctorId)) {
    return <div className="page"><EmptyState title="Not found" text="That leave record is not on your desk." to="/leave" label="Back to availability" /></div>
  }
  return <EditRecord collection="leave_management" kind="leave_management" scope={scope} business={business} onUpdate={onUpdate} back="/leave" lockUserId={doctorId} lockLeave />
}
