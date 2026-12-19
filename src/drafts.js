const PREFIX = "vflow-draft:"
let restoredFor = ""

function draftKey() {
  return PREFIX + location.pathname
}

function formFields(form) {
  return [...form.querySelectorAll("input, select, textarea")].filter((field) => {
    return field.type !== "hidden" && field.type !== "submit" && field.type !== "button" && !field.readOnly
  })
}

function activeForm() {
  return document.querySelector("form.wizard, form.screen-form, form.card")
}

function saveDraft() {
  const form = activeForm()
  if (!form) return
  const data = formFields(form).map((field) => ({
    tag: field.tagName,
    type: field.type,
    value: field.value,
    checked: field.checked,
  }))
  sessionStorage.setItem(draftKey(), JSON.stringify(data))
}

function setFieldValue(field, value) {
  const proto = field.tagName === "SELECT" ? HTMLSelectElement.prototype : field.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set
  if (setter) setter.call(field, value)
  else field.value = value
}

function restoreDraft() {
  const form = activeForm()
  const raw = sessionStorage.getItem(draftKey())
  if (!form || !raw || restoredFor === draftKey()) return
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    return
  }
  restoredFor = draftKey()
  const fields = formFields(form)
  data.forEach((item, index) => {
    const field = fields[index]
    if (!field || field.tagName !== item.tag || field.type !== item.type) return
    if (field.type === "checkbox" || field.type === "radio") {
      if (field.checked !== item.checked) field.click()
      return
    }
    if (field.value === item.value) return
    setFieldValue(field, item.value)
    field.dispatchEvent(new Event("input", { bubbles: true }))
    field.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

function clearDraft() {
  sessionStorage.removeItem(draftKey())
  restoredFor = ""
}

document.addEventListener("input", saveDraft)
document.addEventListener("change", saveDraft)
document.addEventListener("submit", clearDraft)
document.addEventListener("click", (event) => {
  const button = event.target.closest("button, a")
  if (!button || !/save/i.test(button.textContent || "")) return
  const path = location.pathname
  window.setTimeout(() => {
    if (location.pathname !== path) sessionStorage.removeItem(PREFIX + path)
  }, 300)
})
window.addEventListener("pagehide", saveDraft)

const observer = new MutationObserver(() => {
  if (!activeForm()) {
    restoredFor = ""
    return
  }
  restoreDraft()
})
observer.observe(document.getElementById("root"), { childList: true, subtree: true })
