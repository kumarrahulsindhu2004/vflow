import { lazy, Suspense } from "react"
import { Link } from "react-router-dom"
import { FiCalendar, FiCreditCard, FiMapPin, FiPlus, FiUser, FiUserPlus, FiUsers } from "react-icons/fi"
import ChartSkeleton from "../components/ChartSkeleton.jsx"
import { BarList, Panel, ScheduleList } from "../components/DashBlocks.jsx"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import StatCard, { KpiStrip } from "../components/StatCard.jsx"
import { inr, istStamp } from "../lib/format.js"
import { countOn, dailyTrend, moneyTotals, scheduleList, sourceSplit, upcomingCount } from "../lib/insights.js"

const DashCharts = lazy(() => import("../DashCharts.jsx"))

export function todayLine() {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }).format(new Date())
}

export function verticalName(business) {
  return business?.type === "salon" ? "Salon" : "Clinic"
}

export default function Dashboard({ business, scope, nameOf }) {
  const today = istStamp(new Date()).ymd
  const money = moneyTotals(scope.payment)
  const trend = dailyTrend(scope.appointment)
  const sources = sourceSplit(scope.appointment)
  const schedule = scheduleList(scope.appointment)
  const todayCount = countOn(scope.appointment, today)
  const ahead = upcomingCount(scope.appointment)
  const salon = business?.type === "salon"
  const doctors = scope.users.filter((row) => salon ? row.user_type !== "admin" : row.user_type === "doctor")
  const visitsPerPatient = scope.appointment.reduce((map, row) => map.set(String(row.customer_id), (map.get(String(row.customer_id)) || 0) + 1), new Map())
  const returning = [...visitsPerPatient.values()].filter((count) => count > 1).length
  const branchRows = scope.branch.map((branch) => {
    const visits = scope.appointment.filter((row) => row.branch_id === branch._id)
    const visitIds = new Set(visits.map((row) => row._id))
    const collected = scope.payment.filter((row) => row.status === "paid" && visitIds.has(row.appointment_id)).reduce((sum, row) => sum + Number(row.amount || 0), 0)
    return {
      id: branch._id,
      label: branch.name,
      value: collected,
      display: inr(collected),
      sub: `${visits.length} ${visits.length === 1 ? "appointment" : "appointments"}${branch.city ? ` · ${branch.city}` : ""}`,
      to: `/branches/${branch._id}`,
    }
  }).sort((a, b) => b.value - a.value)

  return (
    <div className="page dash">
      <PageHeader
        title={business.name}
        badge={business.status !== "active" ? <Pill value={business.status} /> : null}
        sub={`${todayLine()} · ${verticalName(business)} in ${business.city || "India"}`}
        actions={(
          <>
            <Link className="btn light" to="/customers/new"><FiUserPlus aria-hidden="true" />Add patient</Link>
            <Link className="btn" to="/appointments/new"><FiPlus aria-hidden="true" />Book appointment</Link>
          </>
        )}
      />
      <KpiStrip label="Key numbers">
        <StatCard to="/payments" label="Collected" value={inr(money.paid)} note={money.pendingCount ? `${inr(money.pending)} pending from ${money.pendingCount} ${money.pendingCount === 1 ? "visit" : "visits"}` : "No pending payments"} Icon={FiCreditCard} />
        <StatCard to="/appointments" label="Appointments" value={scope.appointment.length} note={`${todayCount} today · ${ahead} upcoming`} Icon={FiCalendar} />
        <StatCard to="/customers" label="Patients" value={scope.customer.length} note={`${returning} came back more than once`} Icon={FiUser} />
        <StatCard to="/team" label={salon ? "Team" : "Doctors"} value={doctors.length} note={`${scope.category.length} services across ${scope.branch.length} ${scope.branch.length === 1 ? "branch" : "branches"}`} Icon={FiUsers} />
      </KpiStrip>
      <Suspense fallback={<ChartSkeleton />}>
        <DashCharts trend={trend} sources={sources} trendLink="/appointments" />
      </Suspense>
      <section className="dash-row">
        <Panel
          title={schedule.mode === "upcoming" ? "Upcoming appointments" : "Recent appointments"}
          sub={schedule.mode === "upcoming" ? `Next ${schedule.rows.length} of ${schedule.total} booked` : schedule.total ? "Nothing is booked ahead, so these are the latest visits" : ""}
          link="/appointments"
        >
          <ScheduleList
            rows={schedule.rows}
            describe={(row) => ({
              title: nameOf.customer(row.customer_id),
              line: `${nameOf.user(row.user_id)} · ${nameOf.category(row.category_id)}`,
              aside: nameOf.branch(row.branch_id),
            })}
            hrefFor={(row) => `/appointments/${row._id}`}
            empty={<EmptyState icon={FiCalendar} text="No appointments yet. Book the first one to start the schedule." to="/appointments/new" label="Book appointment" />}
          />
        </Panel>
        <Panel title="Collected by branch" sub={`${inr(money.paid)} from ${money.paidCount} paid ${money.paidCount === 1 ? "visit" : "visits"}`} link="/branches" linkLabel="Branches">
          <BarList
            items={branchRows}
            valueLabel="Collected by branch"
            empty={<EmptyState icon={FiMapPin} text="No branches yet. Add a branch to take bookings." to="/branches/new" label="Add branch" />}
          />
        </Panel>
      </section>
    </div>
  )
}
