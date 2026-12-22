import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { FiCheck, FiMapPin, FiPlus, FiShield, FiUser, FiUsers, FiX } from "react-icons/fi"
import EmptyState from "../components/EmptyState.jsx"
import { ServiceIcon } from "../components/ServiceMark.jsx"
import { useToast } from "../components/Toast.jsx"
import { StepIntro, WizardActions, WizardHead } from "../components/Wizard.jsx"
import { inr } from "../lib/format.js"
import { WEEK_DAYS, hourConflicts } from "../lib/schedule.js"
import { blank, focusField, isEmail, isPhone } from "../lib/validate.js"

const DAY_MARKS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function availabilityDraft(person, hours) {
  const assigned = (person.branch_ids || []).map(String)
  const rows = (hours || []).filter((row) => (
    String(row.user_id) === String(person._id)
    && row.entry_type === "availability"
    && row.status === "active"
  ))
  const branchIds = [...new Set([...assigned, ...rows.map((row) => String(row.branch_id)).filter(Boolean)])]
  const blocks = {}
  branchIds.forEach((key) => {
    const groups = new Map()
    rows.filter((row) => String(row.branch_id) === key).forEach((row) => {
      const day = WEEK_DAYS.indexOf(String(row.day_of_week || "").toLowerCase())
      if (day < 0) return
      const stamp = `${row.start_time}|${row.end_time}`
      if (!groups.has(stamp)) groups.set(stamp, { days: [], start: row.start_time || "10:00", end: row.end_time || "13:00" })
      const block = groups.get(stamp)
      if (!block.days.includes(day)) block.days.push(day)
    })
    const list = [...groups.values()].map((block) => ({ ...block, days: [...block.days].sort((a, b) => a - b) }))
    blocks[key] = list.length ? list : [{ days: [], start: "10:00", end: "13:00" }]
  })
  return { branchIds, blocks }
}

export function EditPerson({ scope, business, onSave, back }) {
  const { id } = useParams()
  const person = scope.users.find((row) => String(row._id) === String(id))
  if (!person) return <div className="page"><EmptyState title="Not found" text="That person is not on this team." to={back} label="Back to team" /></div>
  return <PersonWizard key={person._id} scope={scope} business={business} onSave={(payload) => onSave(person._id, payload)} back={back} person={person} />
}

export default function PersonWizard({ scope, business, onSave, back, person, selfEdit = false }) {
  const navigate = useNavigate()
  const toast = useToast()
  const clinic = business.type === "healthcare"
  const editing = Boolean(person)
  const draftHours = person ? availabilityDraft(person, scope.leave_management) : { branchIds: [], blocks: {} }
  const [step, setStep] = useState(0)
  const [invalid, setInvalid] = useState("")
  const [role, setRole] = useState(person ? (person.user_type === "admin" ? "admin" : person.user_type === "staff" ? "staff" : "doctor") : "")
  const [name, setName] = useState(person?.name || "")
  const [phone, setPhone] = useState(person?.phone || "")
  const [email, setEmail] = useState(person?.email || "")
  const [job, setJob] = useState(person?.designation || "")
  const [password, setPassword] = useState("")
  const [categoryId, setCategoryId] = useState(person?.category_id ? String(person.category_id) : "")
  const [makingCategory, setMakingCategory] = useState(false)
  const [draftCategory, setDraftCategory] = useState({
    name: "",
    type: clinic ? "speciality" : "service",
    duration_minutes: 30,
    price: 800,
  })
  const [branchIds, setBranchIds] = useState(draftHours.branchIds)
  const [makingBranch, setMakingBranch] = useState(false)
  const [draftBranch, setDraftBranch] = useState({ name: "", city: business.city || "", address: "", phone: "" })
  const [blocks, setBlocks] = useState(draftHours.blocks)
  const [touched, setTouched] = useState(false)

  const skipHours = role === "admin" || (clinic && role === "staff")
  const labels = selfEdit
    ? (makingCategory
      ? ["Basics", "Contact", "Speciality", "Category", "Branches", "Hours"]
      : ["Basics", "Contact", "Speciality", "Branches", "Hours"])
    : skipHours
      ? ["Role", "Basics", "Contact", "Branches"]
      : role === "staff"
        ? ["Role", "Basics", "Contact", "Branches", "Hours"]
        : makingCategory
          ? ["Role", "Basics", "Contact", "Speciality", "Category", "Branches", "Hours"]
          : ["Role", "Basics", "Contact", "Speciality", "Branches", "Hours"]
  const current = labels[step]
  const title = selfEdit ? "Edit profile" : editing ? `Edit ${person.name}` : "New team member"

  function clear(field) {
    if (invalid === field) setInvalid("")
  }

  function fail(message, field = "") {
    setInvalid(field)
    toast(message, { tone: "error" })
    if (field) focusField(field)
    return false
  }

  function ensureBlock(key) {
    setBlocks((currentBlocks) => currentBlocks[key] ? currentBlocks : { ...currentBlocks, [key]: [{ days: [], start: "10:00", end: "13:00" }] })
  }

  function toggleBranch(id) {
    setBranchIds((currentIds) => {
      if (currentIds.includes(id)) return currentIds.filter((item) => item !== id)
      ensureBlock(id)
      return [...currentIds, id]
    })
  }

  function places() {
    const existing = scope.branch.filter((row) => branchIds.includes(String(row._id))).map((row) => ({ key: String(row._id), name: row.name, city: row.city }))
    if (makingBranch && draftBranch.name.trim()) return [...existing, { key: "new", name: draftBranch.name.trim(), city: draftBranch.city }]
    return existing
  }

  function patchBlock(key, index, patch) {
    setTouched(true)
    setBlocks((currentBlocks) => ({
      ...currentBlocks,
      [key]: (currentBlocks[key] || []).map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row),
    }))
  }

  function check() {
    if (current === "Role" && !role) return fail("Choose a role to continue")
    if (current === "Contact") {
      if (!blank(phone) && !isPhone(phone)) return fail("Phone number should have 10 to 13 digits", "phone")
      if (!blank(email) && !isEmail(email)) return fail("Enter an email like name@example.com", "email")
      if (password && password.length < 6) return fail("Password needs at least 6 characters", "password")
    }
    if (current === "Category") {
      if (!(Number(draftCategory.duration_minutes) >= 5)) return fail("Length must be at least 5 minutes", "category_minutes")
    }
    if (current === "Branches") {
      if (role === "doctor" && !places().length) return fail("Choose at least one branch so patients can book them")
    }
    return true
  }

  function goNext() {
    if (!check()) return
    if (step === labels.length - 1) {
      save()
      return
    }
    if (current === "Branches" && makingBranch && draftBranch.name.trim() && !skipHours) ensureBlock("new")
    setStep((value) => value + 1)
  }

  function save() {
    const chosen = places()
    const windows = []
    if (!skipHours) {
      const found = hourConflicts(chosen, blocks)
      if (found.length) {
        setTouched(true)
        fail(found[0])
        return
      }
      chosen.forEach((place) => {
        (blocks[place.key] || []).forEach((window) => {
          window.days.forEach((day) => {
            windows.push({ branchKey: place.key, day: WEEK_DAYS[day], start: window.start, end: window.end })
          })
        })
      })
    }
    const designation = role === "doctor" ? (job || "Doctor") : role === "admin" ? (job || "Admin") : (job || "Staff")
    onSave({
      person: {
        name,
        email,
        phone,
        password,
        user_type: role || "staff",
        designation,
        status: person?.status || "active",
      },
      categoryId: role === "staff" || role === "admin" || makingCategory ? "" : categoryId,
      draftCategory: role === "doctor" && makingCategory ? draftCategory : null,
      branchIds,
      draftBranch: makingBranch && draftBranch.name.trim() ? draftBranch : null,
      windows,
    })
    navigate(back)
  }

  const chosen = places()
  const notes = touched ? hourConflicts(chosen, blocks) : []
  const roles = [
    ...(role === "admin" || person?.user_type === "admin" ? [["admin", "Admin", "Runs this desk and manages the team", FiShield]] : []),
    ["doctor", "Doctor", "Sees patients and can be booked", FiUser],
    ["staff", "Staff", "Front desk or another team member", FiUsers],
  ]

  return (
    <form className="wizard book" onSubmit={(event) => event.preventDefault()}>
      <WizardHead to={back} section={selfEdit ? "Profile" : "Team"} title={title} labels={labels} step={step} onJump={(index) => { setInvalid(""); setStep(index) }} />
      <section className="wizard-card step-fill">
        <div className="step-body" key={`${current}-${step}`}>
          {current === "Role" && (
            <>
              <StepIntro title="What is their role?" text="The role decides what they can see and whether patients can book them." />
              <div className="opts">
                {roles.map(([value, label, text, Icon]) => (
                  <label key={value} className={`opt big ${role === value ? "on" : ""}`}>
                    <input type="radio" name="role" checked={role === value} onChange={() => { if (role === value) return; setRole(value); setMakingCategory(false); setCategoryId("") }} />
                    <span className="opt-ico" aria-hidden="true"><Icon /></span>
                    <b>{label}</b>
                    <span>{text}</span>
                    {role === value && <FiCheck className="pick-tick" aria-hidden="true" />}
                  </label>
                ))}
              </div>
            </>
          )}
          {current === "Basics" && (
            <>
              <StepIntro title={editing ? "Name and job title" : "Who is joining?"} text="Shown on bookings, receipts and the team list." />
              <div className="grid">
                <label className="full">Full name <span className="optional">Optional</span><input name="name" aria-invalid={invalid === "name" || undefined} value={name} onChange={(event) => { clear("name"); setName(event.target.value) }} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder={role === "doctor" ? "e.g. Dr. Anil Sharma" : "e.g. Priya Nair"} /></label>
                <label className="full">Job title <span className="optional">Optional</span><input value={job} onChange={(event) => setJob(event.target.value)} autoCapitalize="words" placeholder={role === "doctor" ? "e.g. Consultant Physician" : role === "admin" ? "e.g. Clinic Manager" : "e.g. Receptionist"} /></label>
              </div>
            </>
          )}
          {current === "Contact" && (
            <>
              <StepIntro title="Contact and sign-in" text="They sign in with this email and password." />
              <div className="grid">
                <label>Phone <span className="optional">Optional</span><input name="phone" aria-invalid={invalid === "phone" || undefined} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => { clear("phone"); setPhone(event.target.value) }} placeholder="10-digit mobile number" /></label>
                <label>Email <span className="optional">Optional</span><input name="email" aria-invalid={invalid === "email" || undefined} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(event) => { clear("email"); setEmail(event.target.value) }} placeholder="name@clinic.com" /></label>
                <label className="full">Password {editing && <span className="optional">Optional</span>}<input name="password" aria-invalid={invalid === "password" || undefined} type="password" autoComplete="new-password" value={password} onChange={(event) => { clear("password"); setPassword(event.target.value) }} placeholder={editing ? "Leave blank to keep the current password" : "At least 6 characters"} /></label>
              </div>
            </>
          )}
          {current === "Speciality" && (
            <>
              <StepIntro title="What do they treat?" text="Optional. Each booking copies this service’s length and price." />
              <div className="opts">
                {scope.category.map((row) => {
                  const on = !makingCategory && categoryId === String(row._id)
                  return (
                    <label key={row._id} className={`opt big ${on ? "on" : ""}`}>
                      <input type="radio" name="spec" checked={on} onChange={() => { setMakingCategory(false); setCategoryId(String(row._id)) }} />
                      <ServiceIcon row={row} className="opt-ico service-ico" />
                      <b>{row.name}</b>
                      <span>{row.duration_minutes} min · {inr(row.price)}</span>
                      {on && <FiCheck className="pick-tick" aria-hidden="true" />}
                    </label>
                  )
                })}
                <label className={`opt big dashed ${makingCategory ? "on" : ""}`}>
                  <input type="radio" name="spec" checked={makingCategory} onChange={() => setMakingCategory(true)} />
                  <span className="opt-ico" aria-hidden="true"><FiPlus /></span>
                  <b>New service</b>
                  <span>Create one now. It is added to Services.</span>
                  {makingCategory && <FiCheck className="pick-tick" aria-hidden="true" />}
                </label>
              </div>
            </>
          )}
          {current === "Category" && (
            <>
              <StepIntro title="New service" text="This is saved to Services and can be used for other doctors too." />
              <div className="grid">
                <label className="full">Name <span className="optional">Optional</span><input name="category_name" aria-invalid={invalid === "category_name" || undefined} value={draftCategory.name} onChange={(event) => { clear("category_name"); setDraftCategory({ ...draftCategory, name: event.target.value }) }} placeholder={clinic ? "e.g. Cardiology" : "e.g. Hair colouring"} /></label>
                <label className="full">Type
                  <select value={draftCategory.type} onChange={(event) => setDraftCategory({ ...draftCategory, type: event.target.value })}>
                    <option value="speciality">Speciality</option>
                    <option value="service">Service</option>
                    <option value="class">Class</option>
                  </select>
                </label>
                <label>Length (minutes)<input name="category_minutes" aria-invalid={invalid === "category_minutes" || undefined} type="number" inputMode="numeric" min="5" step="5" value={draftCategory.duration_minutes} onChange={(event) => { clear("category_minutes"); setDraftCategory({ ...draftCategory, duration_minutes: event.target.value }) }} placeholder="e.g. 20" /></label>
                <label>Price (₹)<input type="number" inputMode="decimal" min="0" value={draftCategory.price} onChange={(event) => setDraftCategory({ ...draftCategory, price: event.target.value })} placeholder="e.g. 800" /></label>
              </div>
            </>
          )}
          {current === "Branches" && (
            <>
              <StepIntro title="Where do they work?" text={skipHours ? "Choose every branch they work at." : "Choose every branch. You set the hours for each one next."} />
              <div className="opts branch-opts">
                {scope.branch.map((row) => {
                  const on = branchIds.includes(String(row._id))
                  return (
                    <label key={row._id} className={`opt big ${on ? "on" : ""}`}>
                      <input type="checkbox" checked={on} onChange={() => toggleBranch(String(row._id))} />
                      <span className="opt-ico" aria-hidden="true"><FiMapPin /></span>
                      <b>{row.name}</b>
                      <span>{row.address || row.city || business.city || "Branch"}</span>
                      {on && <FiCheck className="pick-tick" aria-hidden="true" />}
                    </label>
                  )
                })}
              </div>
              <button className="lnk" type="button" onClick={() => { setMakingBranch((value) => !value); ensureBlock("new") }}>
                {makingBranch ? <><FiX aria-hidden="true" /> Cancel new branch</> : <><FiPlus aria-hidden="true" /> Branch not listed? Add a new one</>}
              </button>
              {makingBranch && (
                <fieldset className="form-section inset">
                  <legend>New branch</legend>
                  <div className="grid">
                    <label>Branch name <span className="optional">Optional</span><input name="branch_name" aria-invalid={invalid === "branch_name" || undefined} value={draftBranch.name} onChange={(event) => { clear("branch_name"); setDraftBranch({ ...draftBranch, name: event.target.value }) }} placeholder="e.g. Andheri West" /></label>
                    <label>City<input value={draftBranch.city} onChange={(event) => setDraftBranch({ ...draftBranch, city: event.target.value })} placeholder="e.g. Mumbai" /></label>
                    <label>Address<input value={draftBranch.address} onChange={(event) => setDraftBranch({ ...draftBranch, address: event.target.value })} placeholder="Building, street, area" /></label>
                    <label>Phone <span className="optional">Optional</span><input type="tel" inputMode="tel" autoComplete="tel" value={draftBranch.phone} onChange={(event) => setDraftBranch({ ...draftBranch, phone: event.target.value })} placeholder="Landline or mobile" /></label>
                  </div>
                </fieldset>
              )}
            </>
          )}
          {current === "Hours" && (
            <>
              <StepIntro title="When can patients book?" text="Pick the days and times for each branch. These repeat every week. Times are in IST." />
              {notes.length > 0 && <div className="warn" role="alert">{notes.map((note) => <div key={note}>{note}</div>)}</div>}
              {!chosen.length && <EmptyState compact icon={FiMapPin} text="No branch chosen. Go back to add one, or save without hours." />}
              {chosen.map((place, placeIndex) => {
                const shifts = blocks[place.key] || []
                const earlier = placeIndex > 0 ? chosen[0] : null
                return (
                  <article key={place.key} className="hours-place">
                    <header className="hours-place-head">
                      <h3><FiMapPin aria-hidden="true" /> {place.name}</h3>
                      {earlier && (
                        <button
                          className="lnk"
                          type="button"
                          onClick={() => setBlocks((currentBlocks) => ({
                            ...currentBlocks,
                            [place.key]: (currentBlocks[earlier.key] || []).map((row) => ({ ...row, days: [...row.days] })),
                          }))}
                        >
                          Copy hours from {earlier.name}
                        </button>
                      )}
                    </header>
                    {shifts.map((window, index) => (
                      <div key={`${place.key}-${index}`} className="hours-shift">
                        {shifts.length > 1 && (
                          <div className="hours-shift-head">
                            <strong>Time {index + 1}</strong>
                            <button
                              type="button"
                              className="icon-btn sm"
                              aria-label={`Remove time ${index + 1} at ${place.name}`}
                              onClick={() => setBlocks((currentBlocks) => ({
                                ...currentBlocks,
                                [place.key]: currentBlocks[place.key].filter((_, rowIndex) => rowIndex !== index),
                              }))}
                            >
                              <FiX />
                            </button>
                          </div>
                        )}
                        <span className="cap">Days</span>
                        <div className="hours-days" role="group" aria-label={`Days for ${place.name}`}>
                          {DAY_MARKS.map((mark, day) => (
                            <button
                              key={mark}
                              type="button"
                              aria-pressed={window.days.includes(day)}
                              onClick={() => patchBlock(place.key, index, {
                                days: window.days.includes(day)
                                  ? window.days.filter((item) => item !== day)
                                  : [...window.days, day],
                              })}
                            >
                              {mark}
                            </button>
                          ))}
                        </div>
                        <div className="hours-time">
                          <label>From<input type="time" value={window.start} onChange={(event) => patchBlock(place.key, index, { start: event.target.value })} /></label>
                          <label>To<input type="time" value={window.end} onChange={(event) => patchBlock(place.key, index, { end: event.target.value })} /></label>
                        </div>
                      </div>
                    ))}
                    <button
                      className="lnk"
                      type="button"
                      onClick={() => setBlocks((currentBlocks) => {
                        const currentShifts = currentBlocks[place.key] || []
                        const previous = currentShifts[currentShifts.length - 1]
                        return {
                          ...currentBlocks,
                          [place.key]: [...currentShifts, { days: previous ? [...previous.days] : [], start: "16:00", end: "20:00" }],
                        }
                      })}
                    >
                      <FiPlus aria-hidden="true" /> Add another time
                    </button>
                  </article>
                )
              })}
            </>
          )}
        </div>
        <WizardActions back={back} step={step} last={step === labels.length - 1} finishLabel={editing ? "Save changes" : "Add to team"} onBack={() => { setInvalid(""); setStep((value) => value - 1) }} onNext={goNext} />
      </section>
    </form>
  )
}
