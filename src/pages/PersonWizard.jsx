import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { FiCheck, FiClock, FiGrid, FiMapPin, FiPhone, FiPlus, FiUser, FiUsers, FiX } from "react-icons/fi"
import { inr } from "../lib/format.js"
import { WEEK_DAYS, hourConflicts } from "../lib/schedule.js"

export default function PersonWizard({ scope, business, onSave, back }) {
  const navigate = useNavigate()
  const clinic = business.type === "healthcare"
  const [step, setStep] = useState(0)
  const [role, setRole] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [job, setJob] = useState("")
  const [password, setPassword] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [makingCategory, setMakingCategory] = useState(false)
  const [draftCategory, setDraftCategory] = useState({
    name: "",
    type: clinic ? "speciality" : "service",
    duration_minutes: 30,
    price: 800,
  })
  const [branchIds, setBranchIds] = useState([])
  const [makingBranch, setMakingBranch] = useState(false)
  const [draftBranch, setDraftBranch] = useState({ name: "", city: business.city || "", address: "", phone: "" })
  const [blocks, setBlocks] = useState({})
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState("")

  const labels = role === "staff"
    ? ["Role", "Basics", "Contact", "Branches", "Hours"]
    : makingCategory
      ? ["Role", "Basics", "Contact", "Speciality", "Category", "Branches", "Hours"]
      : ["Role", "Basics", "Contact", "Speciality", "Branches", "Hours"]
  const icons = { Role: FiUsers, Basics: FiUser, Contact: FiPhone, Speciality: FiGrid, Category: FiPlus, Branches: FiMapPin, Hours: FiClock }
  const current = labels[step]
  const StepIcon = icons[current]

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

  function goNext() {
    setError("")
    if (step === labels.length - 1) {
      save()
      return
    }
    if (current === "Branches" && makingBranch && draftBranch.name.trim()) ensureBlock("new")
    setStep((value) => value + 1)
  }

  function save() {
    const chosen = places()
    const notes = hourConflicts(chosen, blocks)
    if (notes.length) {
      setTouched(true)
      setError(notes[0])
      return
    }
    const windows = []
    chosen.forEach((place) => {
      (blocks[place.key] || []).forEach((window) => {
        window.days.forEach((day) => {
          windows.push({ branchKey: place.key, day: WEEK_DAYS[day], start: window.start, end: window.end })
        })
      })
    })
    const designation = role === "doctor" ? (job || "Doctor") : (job || "Staff")
    onSave({
      person: {
        name,
        email,
        phone,
        password,
        user_type: role || "staff",
        designation,
        status: "active",
      },
      categoryId: role === "staff" || makingCategory ? "" : categoryId,
      draftCategory: role !== "staff" && makingCategory ? draftCategory : null,
      branchIds,
      draftBranch: makingBranch && draftBranch.name.trim() ? draftBranch : null,
      windows,
    })
    navigate(back)
  }

  const chosen = places()
  const notes = touched ? hourConflicts(chosen, blocks) : []

  return (
    <form className="wizard" onSubmit={(event) => event.preventDefault()}>
      <p className="crumb"><Link to={back}>Team</Link> / New person</p>
      <div className="wizard-title">
        <h1>Add team member</h1>
        <p>Takes about two minutes. You can change everything later.</p>
      </div>
      <ol className="stepper">
        {labels.map((label, index) => (
          <li key={label} className={index === step ? "on" : index < step ? "done" : ""} aria-current={index === step ? "step" : undefined}>
            <i>{index < step ? <FiCheck /> : index + 1}</i>
            <span>{label}</span>
          </li>
        ))}
      </ol>
      <p className="step-now">Step {step + 1} of {labels.length}: {labels[step]}</p>
      <section className="wizard-card">
        <div className="wizard-ico" aria-hidden="true"><StepIcon /></div>
        {current === "Role" && (
          <>
            <h2>What is their role?</h2>
            <p className="sub">Choose one. The rest of the form comes after this.</p>
            <div className="opts">
              {[
                ["doctor", "Doctor", "Sees patients and takes bookings", FiUser],
                ["staff", "Staff", "Front desk or another team member", FiUsers],
              ].map(([value, title, text, Icon]) => (
                <label key={value} className={`opt big ${role === value ? "on" : ""}`}>
                  <input type="radio" name="role" checked={role === value} onChange={() => { setRole(value); setMakingCategory(false); setCategoryId(""); setError("") }} />
                  <Icon aria-hidden="true" />
                  <b>{title}</b>
                  <span>{text}</span>
                </label>
              ))}
            </div>
          </>
        )}
        {current === "Basics" && (
          <>
            <h2>Who is joining?</h2>
            <div className="grid">
              <label className="full">Full name<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" autoCapitalize="words" enterKeyHint="next" placeholder="Dr. Anil Sharma" /></label>
              <label className="full">Job title<input value={job} onChange={(event) => setJob(event.target.value)} autoCapitalize="words" placeholder={role === "doctor" ? "Doctor" : "Receptionist"} /></label>
            </div>
          </>
        )}
        {current === "Contact" && (
          <>
            <h2>Add contact</h2>
            <div className="grid">
              <label>Phone number<input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="9876500101" /></label>
              <label>Email<input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@clinic.com" /></label>
              <label className="full">Password<input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Create a password" /></label>
            </div>
          </>
        )}
        {current === "Speciality" && (
          <>
            <h2>What do they treat?</h2>
            <p className="sub">Optional. Each visit copies this category’s length and price.</p>
            <div className="opts">
              <label className={`opt big ${makingCategory ? "on" : ""}`}>
                <input type="radio" name="spec" checked={makingCategory} onChange={() => setMakingCategory(true)} />
                <FiPlus aria-hidden="true" />
                <b>New category</b>
                <span>Saved on Services, used when booking</span>
              </label>
              {scope.category.map((row) => (
                <label key={row._id} className={`opt big ${!makingCategory && categoryId === String(row._id) ? "on" : ""}`}>
                  <input type="radio" name="spec" checked={!makingCategory && categoryId === String(row._id)} onChange={() => { setMakingCategory(false); setCategoryId(String(row._id)) }} />
                  <FiGrid aria-hidden="true" />
                  <b>{row.name}</b>
                  <span>{row.duration_minutes} min · {inr(row.price)}</span>
                </label>
              ))}
            </div>
          </>
        )}
        {current === "Category" && (
          <>
            <h2>New category</h2>
            <div className="grid">
              <label className="full">Name<input value={draftCategory.name} onChange={(event) => setDraftCategory({ ...draftCategory, name: event.target.value })} placeholder="Cardiology" /></label>
              <label className="full">Type
                <select value={draftCategory.type} onChange={(event) => setDraftCategory({ ...draftCategory, type: event.target.value })}>
                  <option value="speciality">speciality</option>
                  <option value="service">service</option>
                  <option value="class">class</option>
                </select>
              </label>
              <label className="full">Minutes<input type="number" inputMode="numeric" min="5" value={draftCategory.duration_minutes} onChange={(event) => setDraftCategory({ ...draftCategory, duration_minutes: event.target.value })} placeholder="20" /></label>
              <label className="full">Price<input type="number" inputMode="decimal" min="0" value={draftCategory.price} onChange={(event) => setDraftCategory({ ...draftCategory, price: event.target.value })} placeholder="800" /></label>
            </div>
          </>
        )}
        {current === "Branches" && (
          <>
            <h2>Where do they work?</h2>
            <p className="sub">Choose every branch. Hours for each one come next.</p>
            <div className="opts branch-opts">
              {scope.branch.map((row) => (
                <label key={row._id} className={`opt big ${branchIds.includes(String(row._id)) ? "on" : ""}`}>
                  <input type="checkbox" checked={branchIds.includes(String(row._id))} onChange={() => toggleBranch(String(row._id))} />
                  <FiMapPin aria-hidden="true" />
                  <b>{row.name}</b>
                  <span>{row.city || business.city || "Branch"}</span>
                </label>
              ))}
            </div>
            <button className="lnk" type="button" onClick={() => { setMakingBranch((value) => !value); ensureBlock("new") }}>
              {makingBranch ? "Hide new branch" : "Branch not listed? Add a new one"}
            </button>
            {makingBranch && (
              <div className="grid">
                <label>Branch name<input value={draftBranch.name} onChange={(event) => setDraftBranch({ ...draftBranch, name: event.target.value })} placeholder="Andheri" /></label>
                <label>City<input value={draftBranch.city} onChange={(event) => setDraftBranch({ ...draftBranch, city: event.target.value })} placeholder="Mumbai" /></label>
                <label>Address<input value={draftBranch.address} onChange={(event) => setDraftBranch({ ...draftBranch, address: event.target.value })} placeholder="Street, area, city" /></label>
                <label>Phone<input type="tel" inputMode="tel" autoComplete="tel" value={draftBranch.phone} onChange={(event) => setDraftBranch({ ...draftBranch, phone: event.target.value })} placeholder="02240001001" /></label>
              </div>
            )}
          </>
        )}
        {current === "Hours" && (
          <>
            <h2>When can patients book?</h2>
            {notes.length > 0 && <div className="warn" role="alert">{notes.map((note) => <div key={note}>{note}</div>)}</div>}
            {chosen.map((place, placeIndex) => {
              const shifts = blocks[place.key] || []
              const earlier = placeIndex > 0 ? chosen[0] : null
              return (
                <article key={place.key} className="hours-place">
                  <header className="hours-place-head">
                    <h3><FiMapPin aria-hidden="true" /> {place.name}</h3>
                  </header>
                  {earlier && (
                    <button
                      className="lnk"
                      type="button"
                      onClick={() => setBlocks((currentBlocks) => ({
                        ...currentBlocks,
                        [place.key]: (currentBlocks[earlier.key] || []).map((row) => ({ ...row, days: [...row.days] })),
                      }))}
                    >
                      Use the same hours as {earlier.name}
                    </button>
                  )}
                  {shifts.map((window, index) => (
                    <div key={`${place.key}-${index}`} className="hours-shift">
                      {shifts.length > 1 && (
                        <div className="hours-shift-head">
                          <strong>Time {index + 1}</strong>
                          <button
                            type="button"
                            className="x"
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
                        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((mark, day) => (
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
                        <label>From
                          <input type="time" value={window.start} onChange={(event) => patchBlock(place.key, index, { start: event.target.value })} placeholder="09:00" />
                        </label>
                        <label>To
                          <input type="time" value={window.end} onChange={(event) => patchBlock(place.key, index, { end: event.target.value })} placeholder="17:00" />
                        </label>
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
                        [place.key]: [...currentShifts, {
                          days: previous ? [...previous.days] : [],
                          start: "16:00",
                          end: "20:00",
                        }],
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
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="act">
          <Link className="btn g" to={back}>Cancel</Link>
          <div className="act-right">
            {step > 0 && <button className="btn back" type="button" onClick={() => { setError(""); setStep((value) => value - 1) }}>Back</button>}
            <button className="btn p" type="button" onClick={goNext}>{step === labels.length - 1 ? "Save person" : "Continue"}</button>
          </div>
        </div>
      </section>
    </form>
  )
}
