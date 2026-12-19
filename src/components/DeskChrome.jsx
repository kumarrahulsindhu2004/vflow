import { useEffect, useState } from "react"
import { NavLink, useLocation, useNavigate } from "react-router-dom"
import { FiArrowLeft, FiLogOut, FiMenu, FiMoreHorizontal } from "react-icons/fi"
import { PHONE_TABS, pathActive, sectionRoot } from "../lib/nav.js"

export default function DeskChrome({ title, items, counts, onLogout, home, clinic, who, whoMark, phoneTabs = PHONE_TABS }) {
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

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        {nested && (
          <button className="top-back" type="button" aria-label="Back" onClick={() => navigate(sectionRoot(pathname, items))}>
            <FiArrowLeft aria-hidden="true" />
          </button>
        )}
        <button className="rail-toggle" type="button" aria-label="Open menu" aria-expanded={railOpen} onClick={() => setRailOpen((value) => !value)}>
          <FiMenu aria-hidden="true" />
        </button>
        <div className="logo">VFlow</div>
        <div className="place">{title}</div>
        <div className="top-spacer" />
        {clinic && <div className="clinic">{clinic}</div>}
        {who && (
          <div className="who">
            <span className="avatar sm">{whoMark}</span>
            {who}
          </div>
        )}
      </header>
      {railOpen && <button className="rail-scrim" type="button" aria-label="Close menu" onClick={closeOverlay} />}
      <aside className={`side ${railOpen ? "open" : ""}`}>
        {items.map(([path, label, key, Icon]) => (
          <NavLink key={path} to={path} end={path === home} className={({ isActive }) => `nav-btn ${isActive ? "active" : ""}`}>
            {Icon && <Icon aria-hidden="true" />}
            {label}
            {key && counts && <span className="nav-count">{counts[key]}</span>}
          </NavLink>
        ))}
        <button className="logout" type="button" onClick={onLogout}>
          <FiLogOut aria-hidden="true" />
          Logout
        </button>
      </aside>
      <nav className="tabbar" aria-label="Primary">
        {phoneItems.map(([path, label, key, Icon]) => (
          <NavLink key={path} to={path} end={path === home} className={({ isActive }) => `tab ${isActive ? "active" : ""}`}>
            {Icon && <Icon aria-hidden="true" />}
            <span>{label}</span>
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
            {moreItems.map(([path, label, key, Icon]) => (
              <NavLink key={path} to={path} className={({ isActive }) => `nav-btn ${isActive ? "active" : ""}`} onClick={() => setMoreOpen(false)}>
                {Icon && <Icon aria-hidden="true" />}
                {label}
                {key && counts && <span className="nav-count">{counts[key]}</span>}
              </NavLink>
            ))}
            <button className="logout" type="button" onClick={onLogout}>
              <FiLogOut aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}
    </>
  )
}
