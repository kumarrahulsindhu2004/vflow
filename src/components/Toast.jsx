import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi"

const ToastContext = createContext(() => {})

const ICONS = { success: FiCheckCircle, error: FiAlertCircle, info: FiInfo }
const LIFETIME = { success: 3800, info: 4200, error: 6000 }

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const seq = useRef(0)

  const dismiss = useCallback((id) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, leaving: true } : item)))
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 220)
  }, [])

  const push = useCallback((title, options = {}) => {
    const tone = options.tone || "success"
    seq.current += 1
    const id = seq.current
    setItems((current) => {
      const duplicate = current.find((item) => !item.leaving && item.title === title && item.text === options.text)
      if (duplicate) return current
      return [...current.slice(-2), { id, tone, title, text: options.text || "" }]
    })
    return id
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite" aria-relevant="additions">
        {items.map((item) => <ToastItem key={item.id} item={item} onClose={() => dismiss(item.id)} />)}
      </div>
    </ToastContext.Provider>
  )
}

function ToastItem({ item, onClose }) {
  const Icon = ICONS[item.tone] || FiInfo
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || item.leaving) return undefined
    const timer = window.setTimeout(onClose, LIFETIME[item.tone] || 4000)
    return () => window.clearTimeout(timer)
  }, [paused, item.leaving, item.tone, onClose])

  return (
    <div
      className={`toast tone-${item.tone}${item.leaving ? " leaving" : ""}`}
      role={item.tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Icon className="toast-ico" aria-hidden="true" />
      <div className="toast-copy">
        <strong>{item.title}</strong>
        {item.text && <p>{item.text}</p>}
      </div>
      <button className="toast-x" type="button" aria-label="Dismiss" onClick={onClose}>
        <FiX aria-hidden="true" />
      </button>
    </div>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
