const THEME = { healthcare: "#157257", salon: "#B4405F" }

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true
}

function setTheme(color) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute("content", color)
}

function syncChrome() {
  const salon = Boolean(document.querySelector('[data-vertical="salon"]'))
  setTheme(salon ? THEME.salon : THEME.healthcare)
  document.documentElement.classList.toggle("standalone", standalone())
}

export function haptic(kind = "light") {
  const pattern = kind === "medium" ? 18 : 10
  if (window.Capacitor?.Plugins?.Haptics?.impact) {
    window.Capacitor.Plugins.Haptics.impact({ style: kind === "medium" ? "MEDIUM" : "LIGHT" }).catch(() => {})
    return
  }
  window.navigator.vibrate?.(pattern)
}

function hideSplash() {
  const splash = document.getElementById("splash")
  if (!splash) return
  splash.classList.add("hide")
  window.setTimeout(() => splash.remove(), 220)
}

function overlayOpen() {
  return Boolean(document.getElementById("more-sheet") || document.querySelector(".side.open") || document.querySelector(".modal-back"))
}

function closeOverlay() {
  document.querySelector(".more-back")?.click()
  document.querySelector(".rail-scrim")?.click()
  document.querySelector(".modal-back")?.click()
}

function onHardwareBack(event) {
  if (overlayOpen()) {
    event?.preventDefault?.()
    closeOverlay()
    return
  }
  if (window.history.length > 1) window.history.back()
}

function bindPullToRefresh() {
  let startY = 0
  let pulling = false
  let armed = false
  const indicator = document.createElement("div")
  indicator.className = "ptr"
  indicator.hidden = true
  indicator.textContent = "Release to refresh"
  document.body.appendChild(indicator)

  function scroller() {
    const main = document.querySelector(".main")
    if (main && main.scrollHeight > main.clientHeight && window.getComputedStyle(main).overflowY !== "visible") return main
    return document.scrollingElement
  }

  document.addEventListener("touchstart", (event) => {
    const box = scroller()
    if (!box || box.scrollTop > 0 || event.touches.length !== 1) return
    if (event.target instanceof Element && event.target.closest(".modal, .more-sheet, .side.open, .patient-drop-panel")) return
    startY = event.touches[0].clientY
    armed = true
  }, { passive: true })

  document.addEventListener("touchmove", (event) => {
    if (!armed) return
    const delta = event.touches[0].clientY - startY
    if (delta < 12) return
    pulling = delta > 64
    indicator.hidden = false
    indicator.classList.toggle("ready", pulling)
    indicator.textContent = pulling ? "Release to refresh" : "Pull to refresh"
  }, { passive: true })

  document.addEventListener("touchend", () => {
    if (!armed) return
    armed = false
    if (!pulling) {
      indicator.hidden = true
      return
    }
    pulling = false
    indicator.textContent = "Refreshing"
    haptic("medium")
    window.dispatchEvent(new Event("vflow:refresh"))
    window.setTimeout(() => {
      indicator.hidden = true
    }, 450)
  })
}

function bindHaptics() {
  document.addEventListener("click", (event) => {
    const target = event.target
    if (!(target instanceof Element)) return
    if (target.closest(".tab, .btn, .admin-pick, .nav-btn, .logout, .kpi, .sched-row, .bar-list-row, .chip, .slot, .day")) haptic("light")
  })
}

function registerWorker() {
  if (!("serviceWorker" in navigator)) return
  if (import.meta.env.DEV) return
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {})
  })
}

syncChrome()
bindPullToRefresh()
bindHaptics()
registerWorker()

const chromeWatch = new MutationObserver(syncChrome)
chromeWatch.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["data-vertical"] })

window.addEventListener("vflow:refresh", () => {
  window.dispatchEvent(new Event("online"))
})

document.addEventListener("backbutton", onHardwareBack)
window.Capacitor?.App?.addListener?.("backButton", onHardwareBack)

if (document.readyState === "complete") hideSplash()
else window.addEventListener("load", hideSplash)
window.setTimeout(hideSplash, 1200)
