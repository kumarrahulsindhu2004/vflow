import { lazy, Suspense } from "react"
import { Link } from "react-router-dom"
import { FiCalendar, FiClock, FiCreditCard, FiGrid, FiMapPin, FiPlus, FiUser, FiUsers } from "react-icons/fi"
import ChartSkeleton from "../components/ChartSkeleton.jsx"
import EmptyState from "../components/EmptyState.jsx"
import Pill from "../components/Pill.jsx"
import StatCard from "../components/StatCard.jsx"
import { clock, inr } from "../lib/format.js"

const DashCharts = lazy(() => import("../DashCharts.jsx"))

export default function Dashboard({ business, scope, collected, nameOf }) {
  const upcoming = [...scope.appointment].sort((a, b) => a.start_time.localeCompare(b.start_time))
  const paid = scope.payment.filter((row) => row.status === "paid")
  const byBranch = (scope.branch.length ? scope.branch : [{ _id: 0, name: business.name }]).map((branch) => ({
    name: branch.name,
    collected: paid
      .filter((row) => {
        const visit = scope.appointment.find((item) => item._id === row.appointment_id)
        return branch._id === 0 || visit?.branch_id === branch._id
      })
      .reduce((sum, row) => sum + row.amount, 0),
  }))
  const sources = ["whatsapp", "call", "website", "admin"].map((source) => ({
    name: source,
    bookings: scope.appointment.filter((row) => row.booking_source === source).length,
  }))
  return (
    <div className="dash">
      <header className="dash-business">
        <div>
          <p className="eyebrow dark">Dashboard</p>
          <h1>{business.name}</h1>
          <p>{business.type} · {business.city} · {business.timezone}</p>
        </div>
        <dl>
          <div><dt>Phone</dt><dd>{business.phone || "—"}</dd></div>
          <div><dt>Email</dt><dd>{business.email || "—"}</dd></div>
          <div><dt>Status</dt><dd><Pill value={business.status} /></dd></div>
        </dl>
        <div className="dash-actions">
          <Link className="btn" to="/appointments/new">Book an Appointment</Link>
          <Link className="btn light" to="/customers/new">Add patient</Link>
        </div>
      </header>
      <section className="stats" aria-label="Desk totals">
        <StatCard to="/payments" label="Collected" value={inr(collected)} Icon={FiCreditCard} />
        <StatCard to="/appointments" label="Appointments" value={scope.appointment.length} Icon={FiClock} />
        <StatCard to="/customers" label="Patients" value={scope.customer.length} Icon={FiUser} />
        <StatCard to="/branches" label="Branches" value={scope.branch.length} Icon={FiMapPin} />
      </section>
      <section className="stats" aria-label="Desk shortcuts">
        <StatCard to="/team" label="Team" value={scope.users.length} Icon={FiUsers} />
        <StatCard to="/services" label="Services" value={scope.category.length} Icon={FiGrid} />
        <StatCard to="/leave" label="Availability" value={scope.leave_management.length} Icon={FiCalendar} />
        <StatCard to="/appointments/new" label="New visit" value="Book" hint="Start booking" Icon={FiPlus} />
      </section>
      <Suspense fallback={<ChartSkeleton />}>
        <DashCharts byBranch={byBranch} sources={sources} inr={inr} />
      </Suspense>
      <section className="dash-split">
        <article className="card">
          <div className="card-head">
            <h2>Latest Appointments</h2>
            <Link to="/appointments">View all</Link>
          </div>
          {upcoming.length === 0 && <EmptyState text="Nothing booked for today. Book an appointment to fill the desk." to="/appointments/new" label="Book an Appointment" />}
          <ul className="book">
            {upcoming.map((row) => (
              <li key={row._id}>
                <Link className="book-row" to={`/appointments/${row._id}`}>
                  <time>{clock(row.start_time)}</time>
                  <div>
                    <strong>{nameOf.customer(row.customer_id)}</strong>
                    <span>{nameOf.user(row.user_id)} · {nameOf.branch(row.branch_id)} · {nameOf.category(row.category_id)}</span>
                  </div>
                  <em>{inr(row.price)}</em>
                  <Pill value={row.status} />
                </Link>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <div className="card-head">
            <h2>Branches</h2>
            <Link to="/branches">View all</Link>
          </div>
          {scope.branch.length === 0 && <EmptyState text="No branches yet. Add a branch to take bookings." to="/branches/new" label="Add branch" />}
          <ul className="branch-list">
            {scope.branch.map((branch) => (
              <li key={branch._id}>
                <Link className="branch-row" to={`/branches/${branch._id}`}>
                  <strong>{branch.name}</strong>
                  <span>{branch.address}</span>
                  <Pill value={branch.status} />
                </Link>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  )
}
