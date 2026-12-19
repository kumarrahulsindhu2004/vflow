import { useEffect, useState } from "react"

function networkState() {
  const online = navigator.onLine
  const link = navigator.connection
  const slow = Boolean(link && (link.saveData || ["slow-2g", "2g"].includes(link.effectiveType)))
  return { online, slow }
}

export default function NetBanner() {
  const [state, setState] = useState(networkState)

  useEffect(() => {
    const update = () => setState(networkState())
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    navigator.connection?.addEventListener?.("change", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
      navigator.connection?.removeEventListener?.("change", update)
    }
  }, [])

  if (state.online && !state.slow) return null

  return (
    <div className="net-banner" role="status">
      <p>{state.online ? "Network is slow. Your form entries stay on this device." : "You are offline. Your form entries stay on this device."}</p>
      <button className="btn light" type="button" onClick={() => setState(networkState())}>Retry</button>
    </div>
  )
}
