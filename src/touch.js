function viewportBox() {
  const view = window.visualViewport
  if (view) {
    return {
      top: view.offsetTop,
      height: view.height,
      width: view.width,
    }
  }
  return {
    top: 0,
    height: window.innerHeight,
    width: window.innerWidth,
  }
}

function scrollerFor(field) {
  for (let node = field.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowY } = window.getComputedStyle(node)
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node
  }
  return document.scrollingElement
}

function keepVisible(field) {
  if (!(field instanceof HTMLElement)) return
  const pad = 16
  const box = viewportBox()
  const rect = field.getBoundingClientRect()
  const bar = document.querySelector(".act")
  const barTop = bar ? bar.getBoundingClientRect().top : box.top + box.height
  const top = box.top + pad
  const bottom = Math.min(box.top + box.height, barTop) - pad
  if (rect.top >= top && rect.bottom <= bottom) return
  const scroller = scrollerFor(field)
  if (scroller && scroller !== document.scrollingElement && scroller !== document.documentElement && scroller !== document.body) {
    const hold = scroller.getBoundingClientRect()
    const visibleBottom = Math.min(hold.bottom, bottom)
    const delta = rect.top < hold.top + pad
      ? rect.top - hold.top - pad
      : rect.bottom - visibleBottom + pad
    scroller.scrollTop += delta
    return
  }
  field.scrollIntoView({ block: "nearest", inline: "nearest" })
}

function syncKeyboard() {
  const box = viewportBox()
  const covered = Math.max(0, window.innerHeight - box.height - box.top)
  const root = document.documentElement
  root.style.setProperty("--kb", `${covered}px`)
  root.style.setProperty("--vvh", `${Math.round(box.height)}px`)
  root.style.setProperty("--vv-top", `${Math.round(box.top)}px`)
  document.body.classList.toggle("kb-open", covered > 80)
  const active = document.activeElement
  if (active instanceof HTMLElement && active.matches("input, select, textarea")) keepVisible(active)
}

document.addEventListener("focusin", (event) => {
  const field = event.target
  if (field instanceof HTMLElement && field.matches("input, select, textarea")) {
    syncKeyboard()
    window.setTimeout(() => {
      syncKeyboard()
      keepVisible(field)
    }, 280)
  }
})

document.addEventListener("focusout", () => {
  window.setTimeout(syncKeyboard, 80)
})

window.visualViewport?.addEventListener("resize", syncKeyboard)
window.visualViewport?.addEventListener("scroll", syncKeyboard)
window.addEventListener("resize", syncKeyboard)
window.addEventListener("orientationchange", () => {
  window.setTimeout(syncKeyboard, 250)
})
syncKeyboard()
