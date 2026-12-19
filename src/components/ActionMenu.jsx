import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { FiCheck, FiEdit2, FiEye, FiMoreVertical, FiSlash, FiX } from "react-icons/fi"

const ACTION_ICONS = {
  View: FiEye,
  Edit: FiEdit2,
  "Edit hours": FiEdit2,
  Confirmed: FiCheck,
  Approve: FiCheck,
  Reject: FiX,
  Activate: FiCheck,
  Deactivate: FiSlash,
}

export function useActionMenu() {
  const [menu, setMenu] = useState(null)
  useEffect(() => {
    if (menu == null) return undefined
    function onKey(event) {
      if (event.key === "Escape") setMenu(null)
    }
    function onPointer(event) {
      if (!(event.target instanceof Element) || !event.target.closest(".row-actions")) setMenu(null)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onPointer)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onPointer)
    }
  }, [menu])
  return [menu, setMenu]
}

export function RowAction({ label, to, onClick, className = "btn light" }) {
  const Icon = ACTION_ICONS[label]
  const body = (
    <>
      {Icon ? <Icon aria-hidden="true" /> : null}
      {label}
    </>
  )
  if (to) {
    return <Link className={className} to={to} aria-label={label}>{body}</Link>
  }
  return <button className={className} type="button" onClick={onClick} aria-label={label}>{body}</button>
}

export function ActionMenu({ id, menu, setMenu, options, more = false }) {
  const open = menu === id
  return (
    <div className="menu-cell row-actions">
      <div className="row-mobile-actions">
        {options.map((option) => (
          <RowAction key={option.label} label={option.label} to={option.to} onClick={option.onClick} />
        ))}
      </div>
      {more && (
        <button
          className="icon-btn row-more"
          type="button"
          aria-label="Action"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setMenu(open ? null : id)}
        >
          <FiMoreVertical />
        </button>
      )}
      {more && open && (
        <div className="menu" role="menu">
          {options.map((option) => option.to ? (
            <Link key={option.label} role="menuitem" to={option.to} onClick={() => setMenu(null)}>{option.label}</Link>
          ) : (
            <button key={option.label} type="button" role="menuitem" onClick={() => { option.onClick(); setMenu(null) }}>{option.label}</button>
          ))}
        </div>
      )}
    </div>
  )
}
