import { Link, useParams } from "react-router-dom"
import EmptyState from "../components/EmptyState.jsx"
import Pill from "../components/Pill.jsx"
import { branchAddress, clock, inr, ist } from "../lib/format.js"
import { conditionText } from "../lib/patients.js"

export default function AppointmentDetail({ rows, branches, customers, payments, nameOf, business, canEdit = true }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  if (!row) return <EmptyState text="That visit is not on the book." to="/appointments" label="Back to appointments" />
  const customer = customers.find((item) => String(item._id) === String(row.customer_id))
  const payment = payments.find((item) => String(item.appointment_id) === String(row._id))
  const day = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(row.start_time))
  const branch = branches.find((item) => String(item._id) === String(row.branch_id))
  const amount = payment?.amount ?? row.price
  return (
    <div className="visit visit-print">
      <p className="crumb no-print"><Link to="/appointments">Appointment</Link> / {customer?.name || "Visit"}</p>
      <article className="receipt-sheet">
        <header className="receipt-head">
          <div>
            <p className="receipt-brand">{business?.name || "VFlow"}</p>
            <p>{[business?.city, business?.phone, business?.email].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="receipt-head-meta">
            <strong>Visit receipt</strong>
            <span>#{row._id}</span>
          </div>
        </header>
        <section className="receipt-block">
          <h2>Patient</h2>
          <dl>
            <div><dt>Name</dt><dd>{customer?.name || nameOf.customer(row.customer_id)}</dd></div>
            <div><dt>Phone</dt><dd>{customer?.phone || "—"}</dd></div>
            <div><dt>Email</dt><dd>{customer?.email || "—"}</dd></div>
          </dl>
        </section>
        <section className="receipt-block">
          <h2>Appointment</h2>
          <dl>
            <div><dt>Date</dt><dd>{day}</dd></div>
            <div><dt>Time</dt><dd>{clock(row.start_time)} – {clock(row.end_time)}</dd></div>
            <div><dt>Length</dt><dd>{row.duration_minutes} min</dd></div>
            <div><dt>Doctor</dt><dd>{nameOf.user(row.user_id)}</dd></div>
            <div><dt>Service</dt><dd>{nameOf.category(row.category_id)}</dd></div>
            <div><dt>Branch</dt><dd>{branch?.name || nameOf.branch(row.branch_id)}{branch?.address ? ` · ${branch.address}` : ""}</dd></div>
            <div><dt>Status</dt><dd>{String(row.status).replaceAll("_", " ")}</dd></div>
            {row.notes ? <div><dt>Notes</dt><dd>{row.notes}</dd></div> : null}
          </dl>
        </section>
        <section className="receipt-block">
          <h2>Payment</h2>
          <dl>
            <div><dt>Method</dt><dd>{payment?.method || "—"}</dd></div>
            <div><dt>Status</dt><dd>{payment?.status || "—"}</dd></div>
            <div><dt>Reference</dt><dd>{payment?.reference_no || "—"}</dd></div>
            <div><dt>Paid on</dt><dd>{payment?.paid_at ? ist(payment.paid_at) : "—"}</dd></div>
          </dl>
        </section>
        <footer className="receipt-total">
          <span>Amount</span>
          <strong>{inr(amount)}</strong>
        </footer>
        <p className="receipt-thanks">Thank you for visiting {business?.name || "us"}.</p>
      </article>
      <header className="visit-head">
        <div>
          <p className="visit-kicker no-print">Visit #{row._id}</p>
          <h1>{customer?.name || nameOf.customer(row.customer_id)}</h1>
          <p className="visit-meta">{customer?.phone || "No phone"}{customer?.email ? ` · ${customer.email}` : ""}</p>
        </div>
        <div className="visit-actions">
          <Pill value={row.status} />
          <Link className="btn back no-print" to="/appointments">Back</Link>
          {canEdit && <Link className="btn no-print" to={`/appointments/${row._id}/edit`}>Edit</Link>}
          <button className="btn light no-print" type="button" onClick={() => window.print()}>Print</button>
        </div>
      </header>
      <section className="visit-when">
        <div>
          <span>Date</span>
          <strong>{day}</strong>
        </div>
        <div>
          <span>Time</span>
          <strong>{clock(row.start_time)} – {clock(row.end_time)}</strong>
        </div>
        <div>
          <span>Length</span>
          <strong>{row.duration_minutes} min</strong>
        </div>
      </section>
      <div className="visit-grid">
        <article className="visit-card">
          <h2>Patient</h2>
          <dl>
            <div><dt>Age</dt><dd>{customer?.age === 0 || customer?.age ? customer.age : "—"}</dd></div>
            <div><dt>Gender</dt><dd>{customer?.gender || "—"}</dd></div>
            <div><dt>Blood group</dt><dd>{customer?.blood_group || "—"}</dd></div>
            <div><dt>Conditions</dt><dd>{conditionText(customer)}</dd></div>
            <div><dt>Emergency</dt><dd>{customer?.emergency_name || customer?.emergency_phone ? `${customer.emergency_name || "Contact"}${customer.emergency_phone ? ` · ${customer.emergency_phone}` : ""}` : "—"}</dd></div>
          </dl>
        </article>
        <article className="visit-card">
          <h2>Appointment</h2>
          <dl>
            <div><dt>Branch</dt><dd>{nameOf.branch(row.branch_id)}<span className="sub">{branchAddress(branches, row.branch_id)}</span></dd></div>
            <div><dt>With</dt><dd>{nameOf.user(row.user_id)}</dd></div>
            <div><dt>Category</dt><dd>{nameOf.category(row.category_id)}</dd></div>
            <div><dt>Source</dt><dd>{row.booking_source}</dd></div>
            <div><dt>Notes</dt><dd>{row.notes || "—"}</dd></div>
          </dl>
        </article>
        <article className="visit-card">
          <h2>Payment</h2>
          <dl>
            <div><dt>Amount</dt><dd>{inr(payment?.amount ?? row.price)}</dd></div>
            <div><dt>Method</dt><dd>{payment?.method || "—"}</dd></div>
            <div><dt>Status</dt><dd>{payment ? <Pill value={payment.status} /> : "—"}</dd></div>
            <div><dt>Reference</dt><dd>{payment?.reference_no || "—"}</dd></div>
            <div><dt>Paid</dt><dd>{payment?.paid_at ? ist(payment.paid_at) : "—"}</dd></div>
          </dl>
        </article>
      </div>
    </div>
  )
}
