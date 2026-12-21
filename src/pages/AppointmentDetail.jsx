import { Link, useParams } from "react-router-dom"
import { FiCalendar, FiClock, FiCreditCard, FiEdit2, FiMapPin, FiPhone, FiPrinter, FiUser } from "react-icons/fi"
import EmptyState from "../components/EmptyState.jsx"
import PageHeader, { Crumbs } from "../components/PageHeader.jsx"
import Pill from "../components/Pill.jsx"
import { Details } from "../components/RecordView.jsx"
import { branchAddress, clock, initials, inr, ist } from "../lib/format.js"
import { conditionText } from "../lib/patients.js"

const SOURCE = { whatsapp: "WhatsApp", call: "Phone call", website: "Website", admin: "Front desk" }
const METHOD = { upi: "UPI", cash: "Cash", card: "Card" }

export default function AppointmentDetail({ rows, branches, customers, payments, nameOf, business, canEdit = true }) {
  const { id } = useParams()
  const row = rows.find((item) => String(item._id) === String(id))
  if (!row) return <div className="page"><EmptyState title="Appointment not found" text="That visit is not on the book." to="/appointments" label="Back to appointments" /></div>
  const customer = customers.find((item) => String(item._id) === String(row.customer_id))
  const payment = payments.find((item) => String(item.appointment_id) === String(row._id))
  const day = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(row.start_time))
  const branch = branches.find((item) => String(item._id) === String(row.branch_id))
  const amount = payment?.amount ?? row.price
  const patientName = customer?.name || nameOf.customer(row.customer_id)
  const emergency = customer?.emergency_name || customer?.emergency_phone ? `${customer.emergency_name || "Contact"}${customer.emergency_phone ? ` · ${customer.emergency_phone}` : ""}` : ""
  const gender = customer?.gender ? customer.gender.charAt(0).toUpperCase() + customer.gender.slice(1) : ""

  return (
    <div className="page detail-page visit-print">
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
            <div><dt>Name</dt><dd>{patientName}</dd></div>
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
            <div><dt>Method</dt><dd>{METHOD[payment?.method] || payment?.method || "—"}</dd></div>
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

      <PageHeader
        crumbs={<Crumbs to="/appointments" section="Appointments" current={`Visit #${row._id}`} />}
        lead={<span className="avatar lg" aria-hidden="true">{initials(patientName)}</span>}
        title={patientName}
        badge={<Pill value={row.status} />}
        sub={`${nameOf.category(row.category_id)} with ${nameOf.user(row.user_id)}${customer?.phone ? ` · ${customer.phone}` : ""}`}
        actions={(
          <>
            <button className="btn light no-print" type="button" onClick={() => window.print()}><FiPrinter aria-hidden="true" />Print receipt</button>
            {canEdit && <Link className="btn no-print" to={`/appointments/${row._id}/edit`}><FiEdit2 aria-hidden="true" />Edit</Link>}
          </>
        )}
      />
      <section className="summary-strip visit-strip" aria-label="When and how much">
        <div><span><FiCalendar aria-hidden="true" />Date</span><strong>{day}</strong></div>
        <div><span><FiClock aria-hidden="true" />Time (IST)</span><strong>{clock(row.start_time)} – {clock(row.end_time)}</strong></div>
        <div><span><FiMapPin aria-hidden="true" />Branch</span><strong>{nameOf.branch(row.branch_id)}</strong></div>
        <div><span><FiCreditCard aria-hidden="true" />Amount</span><strong>{row.follow_up && !amount ? "Follow-up" : inr(amount)}{payment && <small> · {payment.status}</small>}</strong></div>
      </section>
      <div className="visit-detail-grid">
        <div className="visit-detail-main">
          <section className="panel">
            <div className="panel-head">
              <h2>Appointment details</h2>
              <span className="tag">{row.duration_minutes} min</span>
            </div>
            <Details fields={[
              ["Doctor", <Link key="d" className="table-link" to={`/team/${row.user_id}`}>{nameOf.user(row.user_id)}</Link>],
              ["Service", nameOf.category(row.category_id)],
              ["Branch", <span key="b">{nameOf.branch(row.branch_id)}<span className="sub">{branchAddress(branches, row.branch_id)}</span></span>, true],
              ["Booked via", SOURCE[row.booking_source] || row.booking_source],
              ["Visit type", row.follow_up ? "Follow-up" : "New visit"],
              ["Notes", row.notes, true],
            ]} />
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Patient</h2>
              {customer && <Link className="panel-link no-print" to={`/customers/${customer._id}`}><FiUser aria-hidden="true" />View profile</Link>}
            </div>
            <Details fields={[
              ["Phone", customer?.phone ? <a key="p" className="table-link mono" href={`tel:${customer.phone}`}><FiPhone aria-hidden="true" /> {customer.phone}</a> : ""],
              ["Email", customer?.email],
              ["Age", customer?.age === 0 || customer?.age ? `${customer.age} yrs` : ""],
              ["Gender", gender],
              ["Blood group", customer?.blood_group ? <span key="bg" className="tag">{customer.blood_group}</span> : ""],
              ["Conditions", conditionText(customer) === "—" ? "" : conditionText(customer), true],
              ["Emergency contact", emergency, true],
            ]} />
          </section>
        </div>
        <aside className="visit-detail-side">
          <section className="panel">
            <div className="panel-head">
              <h2>Payment</h2>
              {payment && <Link className="panel-link no-print" to={`/payments/${payment._id}`}>Open</Link>}
            </div>
            <div className="visit-pay-hero">
              <div>
                <span>Total fee</span>
                <strong>{row.follow_up && !amount ? "Follow-up" : inr(amount)}</strong>
              </div>
              {payment?.status && <Pill value={payment.status} />}
            </div>
            <Details fields={[
              ["Method", METHOD[payment?.method] || payment?.method],
              ["Reference", payment?.reference_no],
              ["Paid on", payment?.paid_at ? ist(payment.paid_at) : ""],
            ]} />
          </section>
        </aside>
      </div>
    </div>
  )
}
