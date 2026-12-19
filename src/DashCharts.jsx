import { Link } from "react-router-dom"
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

export default function DashCharts({ byBranch, sources, inr }) {
  return (
    <section className="chart-row">
      <article className="chart-card">
        <div className="chart-head">
          <h2>Collected by branch</h2>
          <Link to="/payments">Open payments</Link>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={byBranch} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: "var(--color-text-muted)", fontSize: 14 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "var(--color-text-muted)", fontSize: 14 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip formatter={(value) => [inr(value), "collected"]} />
            <Line type="monotone" dataKey="collected" stroke="var(--color-secondary)" strokeWidth={2} dot={{ r: 5, fill: "var(--color-secondary)" }} activeDot={{ r: 7 }} isAnimationActive={!reduceMotion} animationDuration={200} />
          </LineChart>
        </ResponsiveContainer>
      </article>
      <article className="chart-card">
        <div className="chart-head">
          <h2>Bookings by source</h2>
          <Link to="/appointments">Open appointments</Link>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={sources}>
            <CartesianGrid stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: "var(--color-text-muted)", fontSize: 14 }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: "var(--color-text-muted)", fontSize: 14 }} axisLine={false} tickLine={false} />
            <Tooltip />
            <Bar dataKey="bookings" fill="var(--color-primary-700)" radius={[4, 4, 0, 0]} isAnimationActive={!reduceMotion} animationDuration={200} />
          </BarChart>
        </ResponsiveContainer>
      </article>
    </section>
  )
}
