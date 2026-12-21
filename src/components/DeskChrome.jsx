import { useEffect, useState } from "react"
import { NavLink, useLocation, useNavigate } from "react-router-dom"
import { FiArrowLeft, FiLogOut, FiMenu, FiMoreHorizontal, FiX } from "react-icons/fi"
import { BrandMark } from "./Brand.jsx"
import { initials } from "../lib/format.js"
import { PHONE_TABS, navGroups, pathActive, sectionRoot } from "../lib/nav.js"

const TAB_LABELS = { Appointments: "Bookings" }

function NavItems({ items, home, counts, onPick }) {
  return navGroups(items).map((group) => (
    <div key={group.name || "main"} className="nav-group">
      {group.name && <p className="nav-label">{group.name}</p>}
      {group.items.map(([path, label, key, Icon]) => (
        <NavLink key={path} to={path} end={path === home} onClick={onPick} className={({ isActive }) => `nav-btn ${isActive ? "active" : ""}`}>
          {Icon && <Icon aria-hidden="true" />}
          <span className="nav-text">{label}</span>
          {key && counts && counts[key] > 0 && <span className="nav-count">{counts[key]}</span>}
        </NavLink>
      ))}
    </div>
  ))
}

export default function DeskChrome({ title, items, counts, onLogout, home, clinic, clinicMeta, who, whoMeta, whoMark, phoneTabs = PHONE_TABS }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const [railOpen, setRailOpen] = useState(false)
  const nested = pathname !== home && pathname !== sectionRoot(pathname, items)
  const phoneItems = items.filter(([path]) => phoneTabs.includes(path) || path === home)
  const moreItems = items.filter(([path]) => !phoneItems.some(([itemPath]) => itemPath === path))
  const moreActive = moreItems.some(([path]) => pathActive(pathname, path, home))

  function closeOverlay() {
    if (window.history.state?.vflowOverlay) window.history.back()
    else {
      setMoreOpen(false)
      setRailOpen(false)
    }
  }

  useEffect(() => {
    setMoreOpen(false)
    setRailOpen(false)
    const state = window.history.state
    if (state?.vflowOverlay) {
      const next = { ...state }
      delete next.vflowOverlay
      window.history.replaceState(next, "")
    }
  }, [pathname])

  useEffect(() => {
    if (!moreOpen && !railOpen) return undefined
    function onKey(event) {
      if (event.key === "Escape") closeOverlay()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [moreOpen, railOpen])

  useEffect(() => {
    if (!moreOpen && !railOpen) return undefined
    if (!window.history.state?.vflowOverlay) {
      window.history.pushState({ ...(window.history.state || {}), vflowOverlay: true }, "")
    }
    function onPop() {
      setMoreOpen(false)
      setRailOpen(false)
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [moreOpen, railOpen])

  const account = (
    <div className="side-foot">
      <span className="avatar" aria-hidden="true">{whoMark}</span>
      <span className="side-foot-copy">
        <strong>{who}</strong>
        {whoMeta && <small>{whoMeta}</small>}
      </span>
      <button className="logout" type="button" onClick={onLogout} aria-label="Sign out" title="Sign out">
        <FiLogOut aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        {nested ? (
          <button className="top-back" type="button" aria-label="Back" onClick={() => navigate(sectionRoot(pathname, items))}>
            <FiArrowLeft aria-hidden="true" />
          </button>
        ) : (
          <span className="top-mark"><BrandMark size={28} /></span>
        )}
        <button className="rail-toggle" type="button" aria-label="Open menu" aria-expanded={railOpen} onClick={() => setRailOpen((value) => !value)}>
          <FiMenu aria-hidden="true" />
        </button>
        <div className="topbar-title">
          <strong>{title}</strong>
          {clinic && <small>{clinic}</small>}
        </div>
        <span className="avatar sm top-avatar" aria-label={who}>{whoMark}</span>
      </header>
      {railOpen && <button className="rail-scrim" type="button" aria-label="Close menu" onClick={closeOverlay} />}
      <aside className={`side ${railOpen ? "open" : ""}`} aria-label="Main navigation">
        <div className="side-head">
          <span className="brand"><BrandMark size={30} /><span className="brand-name">VFlow</span></span>
          <button className="icon-btn side-close" type="button" aria-label="Close menu" onClick={closeOverlay}><FiX aria-hidden="true" /></button>
        </div>
        {clinic && (
          <div className="side-org">
            <span className="org-mark" aria-hidden="true">{initials(clinic)}</span>
            <span className="side-org-copy">
              <strong>{clinic}</strong>
              {clinicMeta && <small>{clinicMeta}</small>}
            </span>
          </div>
        )}
        <nav className="side-nav">
          <NavItems items={items} home={home} counts={counts} />
        </nav>
        {account}
      </aside>
      <nav className="tabbar" aria-label="Primary">
        {phoneItems.map(([path, label, , Icon]) => (
          <NavLink key={path} to={path} end={path === home} aria-label={label} className={({ isActive }) => `tab ${isActive ? "active" : ""}`}>
            {Icon && <Icon aria-hidden="true" />}
            <span>{TAB_LABELS[label] || label}</span>
          </NavLink>
        ))}
        <button className={`tab ${moreActive || moreOpen ? "active" : ""}`} type="button" aria-expanded={moreOpen} aria-controls="more-sheet" onClick={() => moreOpen ? closeOverlay() : setMoreOpen(true)}>
          <FiMoreHorizontal aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
      {moreOpen && (
        <div className="more-back" onClick={closeOverlay}>
          <div className="more-sheet" id="more-sheet" role="dialog" aria-modal="true" aria-label="More" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="more-grid">
              {moreItems.map(([path, label, key, Icon]) => (
                <NavLink key={path} to={path} className={({ isActive }) => `nav-btn ${isActive ? "active" : ""}`} onClick={() => setMoreOpen(false)}>
                  {Icon && <Icon aria-hidden="true" />}
                  <span className="nav-text">{label}</span>
                  {key && counts && counts[key] > 0 && <span className="nav-count">{counts[key]}</span>}
                </NavLink>
              ))}
            </div>
            {account}
          </div>
        </div>
      )}
    </>
  )
}
