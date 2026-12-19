import { Link } from "react-router-dom"
import { FiCalendar, FiClock, FiUser } from "react-icons/fi"
import EmptyState from "../components/EmptyState.jsx"
import Pill from "../components/Pill.jsx"
import StatCard from "../components/StatCard.jsx"
import { clock, istStamp } from "../lib/format.js"

export default function DoctorDashboard({ business, doctor, scope, nameOf }) {
  const today = istStamp(new Date()).ymd
  const visits = [...scope.appointment].sort((a, b) => a.start_time.localeCompare(b.start_time))
  const todayVisits = visits.filter((row) => istStamp(new Date(row.start_time)).ymd === today)
  const upcoming = visits.filter((row) => ["requested", "confirmed"].includes(row.status) && istStamp(new Date(row.start_time)).ymd >= today)
  const category = scope.category.find((row) => String(row._id) === String(doctor.category_id))
  return (
    <div className="dash">
      <header className="dash-business">
        <div>
          <p className="eyebrow dark">Doctor desk</p>
          <h1>{doctor.name}</h1>
          <p>{doctor.designation || "Doctor"}{category ? ` · ${category.name}` : ""} · {business.name}</p>
        </div>
        <dl>
          <div><dt>Phone</dt><dd>{doctor.phone || "—"}</dd></div>
          <div><dt>Email</dt><dd>{doctor.email || "—"}</dd></div>
          <div><dt>Status</dt><dd><Pill value={doctor.status} /></dd></div>
        </dl>
        <div className="dash-actions">
          <Link className="btn" to="/appointments">My appointments</Link>
          <Link className="btn light" to="/leave">My availability</Link>
        </div>
      </header>
      <section className="stats" aria-label="Doctor totals">
        <StatCard to="/appointments" label="Today" value={todayVisits.length} Icon={FiClock} />
        <StatCard to="/appointments" label="Upcoming" value={upcoming.length} Icon={FiCalendar} />
        <StatCard to="/customers" label="Patients" value={scope.customer.length} Icon={FiUser} />
        <StatCard to="/leave" label="Availability" value={scope.leave_management.length} Icon={FiCalendar} />
      </section>
      <section className="dash-split">
        <article className="card">
          <div className="card-head">
            <h2>Latest Appointments</h2>
            <Link to="/appointments">View all</Link>
          </div>
          {visits.length === 0 && <EmptyState text="No appointments are booked with you yet." to="/appointments" label="Open appointments" />}
          <ul className="book">
            {visits.map((row) => (
              <li key={row._id}>
                <Link className="book-row" to={`/appointments/${row._id}`}>
                  <time>{clock(row.start_time)}</time>
                  <div>
                    <strong>{nameOf.customer(row.customer_id)}</strong>
                    <span>{nameOf.branch(row.branch_id)} · {nameOf.category(row.category_id)}</span>
                  </div>
                  <Pill value={row.status} />
                </Link>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <div className="card-head">
            <h2>Branches</h2>
            <Link to="/leave">View hours</Link>
          </div>
          {scope.branch.length === 0 && <EmptyState text="No branch hours are saved for you yet." to="/leave" label="Open availability" />}
          <ul className="branch-list">
            {scope.branch.map((branch) => (
              <li key={branch._id}>
                <Link className="branch-row" to={`/leave?branch=${branch._id}`}>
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
