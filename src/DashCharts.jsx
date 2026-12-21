import { Link } from "react-router-dom"
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
const SOURCE_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"]
const tick = { fill: "var(--text-3)", fontSize: 12 }

function TrendTip({ active, payload }) {
  if (!active || !payload?.length) return null
  const day = payload[0].payload
  return (
    <div className="chart-tip">
      <strong>{day.weekday}, {day.label}{day.today ? " · Today" : ""}</strong>
      <span><i style={{ background: "var(--chart-1)" }} />Booked<b>{day.booked}</b></span>
      <span><i style={{ background: "var(--chart-lost)" }} />Cancelled or no-show<b>{day.lost}</b></span>
    </div>
  )
}

function DayTick({ x, y, payload, days }) {
  const day = days[payload.index]
  return (
    <text x={x} y={y + 14} textAnchor="middle" fontSize={12} fill={day?.today ? "var(--brand-700)" : "var(--text-3)"} fontWeight={day?.today ? 700 : 400}>
      {day?.today ? "Today" : payload.value}
    </text>
  )
}

function TrendPanel({ trend, link }) {
  const booked = trend.days.reduce((sum, day) => sum + day.booked, 0)
  const lost = trend.days.reduce((sum, day) => sum + day.lost, 0)
  const ahead = trend.days.filter((day) => day.ymd > trend.today).reduce((sum, day) => sum + day.booked, 0)
  return (
    <article className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h2>Appointments per day</h2>
          <p>{trend.from} – {trend.to} · last two weeks and the week ahead</p>
        </div>
        {link && <Link className="panel-link" to={link}>View all</Link>}
      </div>
      <dl className="chart-facts">
        <div><dt><i style={{ background: "var(--chart-1)" }} />Booked</dt><dd>{booked}</dd></div>
        <div><dt><i style={{ background: "var(--chart-lost)" }} />Cancelled or no-show</dt><dd>{lost}</dd></div>
        <div><dt>Booked ahead</dt><dd>{ahead}</dd></div>
      </dl>
      <div className="chart-box" role="img" aria-label={`Bar chart of appointments per day from ${trend.from} to ${trend.to}. ${booked} booked, ${lost} cancelled or no-show.`}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={trend.days} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
            <XAxis dataKey="label" tick={<DayTick days={trend.days} />} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={14} />
            <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} width={44} />
            <Tooltip content={<TrendTip />} cursor={{ fill: "var(--brand-50)" }} />
            <Bar dataKey="booked" stackId="day" radius={[0, 0, 0, 0]} isAnimationActive={!reduceMotion} animationDuration={500}>
              {trend.days.map((day) => <Cell key={day.ymd} fill={day.today ? "var(--brand-700)" : day.ymd > trend.today ? "var(--chart-1-soft)" : "var(--chart-1)"} />)}
            </Bar>
            <Bar dataKey="lost" stackId="day" fill="var(--chart-lost)" radius={[4, 4, 0, 0]} isAnimationActive={!reduceMotion} animationDuration={500} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </article>
  )
}

function SourceTip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="chart-tip">
      <strong>{row.name}</strong>
      <span>{row.value} {row.value === 1 ? "booking" : "bookings"}<b>{row.share}%</b></span>
    </div>
  )
}

function SourcePanel({ sources, link }) {
  const total = sources.reduce((sum, row) => sum + row.value, 0)
  const top = [...sources].sort((a, b) => b.value - a.value)[0]
  return (
    <article className="panel chart-panel">
      <div className="panel-head">
        <div>
          <h2>Where bookings come from</h2>
          <p>{total ? `${top.name} brings the most bookings (${top.share}%)` : "Share of all appointments by channel"}</p>
        </div>
        {link && <Link className="panel-link" to={link}>View all</Link>}
      </div>
      {total === 0 ? (
        <p className="empty compact">No bookings yet. Channels appear here after the first appointment.</p>
      ) : (
        <div className="donut-wrap">
          <div className="donut" role="img" aria-label={sources.map((row) => `${row.name} ${row.share}%`).join(", ")}>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={sources} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="100%" paddingAngle={sources.filter((row) => row.value).length > 1 ? 2 : 0} stroke="none" isAnimationActive={!reduceMotion} animationDuration={600}>
                  {sources.map((row, index) => <Cell key={row.id} fill={SOURCE_COLORS[index]} />)}
                </Pie>
                <Tooltip content={<SourceTip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center" aria-hidden="true">
              <strong>{total}</strong>
              <span>{total === 1 ? "booking" : "bookings"}</span>
            </div>
          </div>
          <ul className="donut-legend">
            {sources.map((row, index) => (
              <li key={row.id}>
                <i style={{ background: SOURCE_COLORS[index] }} aria-hidden="true" />
                <span>{row.name}</span>
                <b>{row.value}</b>
                <em>{row.share}%</em>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}

export default function DashCharts({ trend, sources, trendLink, sourceLink }) {
  return (
    <section className={`dash-row${sources ? "" : " single"}`}>
      <TrendPanel trend={trend} link={trendLink} />
      {sources && <SourcePanel sources={sources} link={sourceLink} />}
    </section>
  )
}
