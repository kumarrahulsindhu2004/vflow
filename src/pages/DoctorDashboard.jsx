import { lazy, Suspense } from "react"
import { Link } from "react-router-dom"
import { FiCalendar, FiClock, FiMapPin, FiSun, FiUser } from "react-icons/fi"
import ChartSkeleton from "../components/ChartSkeleton.jsx"
import { Panel, ScheduleList } from "../components/DashBlocks.jsx"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader from "../components/PageHeader.jsx"
import StatCard, { KpiStrip } from "../components/StatCard.jsx"
import { indiaClock, istStamp, toMinutes } from "../lib/format.js"
import { countOn, dailyTrend, scheduleList, upcomingCount } from "../lib/insights.js"
import { WEEK_ORDER } from "../lib/schedule.js"
import { todayLine } from "./Dashboard.jsx"

const DashCharts = lazy(() => import("../DashCharts.jsx"))

export default function DoctorDashboard({ business, doctor, scope, nameOf }) {
  const today = istStamp(new Date()).ymd
  const category = scope.category.find((row) => String(row._id) === String(doctor.category_id))
  const hours = scope.leave_management.filter((row) => row.entry_type === "availability" && row.status === "active")
  const weeklyMinutes = hours.reduce((sum, row) => sum + Math.max(0, (toMinutes(row.end_time) || 0) - (toMinutes(row.start_time) || 0)), 0)
  const pendingLeave = scope.leave_management.filter((row) => row.entry_type === "leave" && row.status === "pending").length
  const schedule = scheduleList(scope.appointment)
  const trend = dailyTrend(scope.appointment)
  const todayCount = countOn(scope.appointment, today)
  const ahead = upcomingCount(scope.appointment)

  return (
    <div className="page dash">
      <PageHeader
        title={doctor.name}
        sub={`${todayLine()} · ${doctor.designation || "Doctor"}${category ? `, ${category.name}` : ""} · ${business.name}`}
        actions={(
          <>
            <Link className="btn light" to="/leave/new?type=leave"><FiSun aria-hidden="true" />Request leave</Link>
            <Link className="btn" to="/appointments"><FiCalendar aria-hidden="true" />My appointments</Link>
          </>
        )}
      />
      <KpiStrip label="Your numbers">
        <StatCard to="/appointments" label="Today" value={todayCount} note={todayCount ? "Appointments booked with you today" : "No appointments today"} Icon={FiCalendar} />
        <StatCard to="/appointments" label="Upcoming" value={ahead} note="Requested or confirmed from now on" Icon={FiClock} />
        <StatCard to="/customers" label="Patients" value={scope.customer.length} note="People who have booked with you" Icon={FiUser} />
        <StatCard to="/leave" label="Weekly hours" value={`${Math.round(weeklyMinutes / 6) / 10} h`} note={pendingLeave ? `${pendingLeave} leave ${pendingLeave === 1 ? "request" : "requests"} waiting` : `Across ${scope.branch.length} ${scope.branch.length === 1 ? "branch" : "branches"}`} Icon={FiSun} />
      </KpiStrip>
      <Suspense fallback={<ChartSkeleton />}>
        <DashCharts trend={trend} trendLink="/appointments" />
      </Suspense>
      <section className="dash-row">
        <Panel
          title={schedule.mode === "upcoming" ? "Your next appointments" : "Your recent appointments"}
          sub={schedule.mode === "upcoming" ? `Next ${schedule.rows.length} of ${schedule.total}` : schedule.total ? "Nothing is booked ahead, so these are your latest visits" : ""}
          link="/appointments"
        >
          <ScheduleList
            rows={schedule.rows}
            describe={(row) => ({ title: nameOf.customer(row.customer_id), line: nameOf.category(row.category_id), aside: nameOf.branch(row.branch_id) })}
            hrefFor={(row) => `/appointments/${row._id}`}
            empty={<EmptyState icon={FiCalendar} text="No appointments are booked with you yet." />}
          />
        </Panel>
        <Panel title="Where you work" sub="Your weekly hours by branch" link="/leave" linkLabel="Availability">
          {scope.branch.length === 0 ? (
            <EmptyState icon={FiMapPin} text="No branch hours are saved for you yet. Ask the clinic admin to add your hours." />
          ) : (
            <ul className="place-list">
              {scope.branch.map((branch) => {
                const rows = hours
                  .filter((row) => String(row.branch_id) === String(branch._id))
                  .sort((a, b) => WEEK_ORDER.indexOf(a.day_of_week) - WEEK_ORDER.indexOf(b.day_of_week))
                return (
                  <li key={branch._id}>
                    <Link className="place-row" to={`/leave?branch=${branch._id}`}>
                      <span className="place-ico" aria-hidden="true"><FiMapPin /></span>
                      <span className="place-copy">
                        <strong>{branch.name}</strong>
                        <span>{branch.address}</span>
                        <span className="day-chips">
                          {rows.map((row) => (
                            <em key={row._id} title={`${indiaClock(row.start_time)} – ${indiaClock(row.end_time)}`}>
                              {row.day_of_week.slice(0, 3)} {indiaClock(row.start_time).replace(":00", "")}–{indiaClock(row.end_time).replace(":00", "")}
                            </em>
                          ))}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </section>
    </div>
  )
}
