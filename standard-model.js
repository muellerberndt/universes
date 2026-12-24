const table = document.getElementById("particles")
const groups = [...table.tBodies]
const entries = [...table.querySelectorAll("tr.particle")]
const filter = document.getElementById("family")
const expand = document.getElementById("view-all")
const visible = () => entries.filter(row => !row.parentElement.hidden)

function openRow(row, open) {
  row.classList.toggle("expanded", open)
  row.querySelector(".inspect").setAttribute("aria-expanded", String(open))
}
function refresh() {
  const selection = visible()
  expand.textContent = selection.every(row => row.classList.contains("expanded")) ? "Collapse all" : "Expand all"
}
function changeFamily(value) {
  filter.value = value
  for (const group of groups) group.hidden = !!value && group.dataset.family !== value
  refresh()
}
function setHash(value) {
  history.replaceState(null, "", location.pathname + location.search + (value ? "#" + value : ""))
}
function followLink() {
  const key = location.hash.slice(1)
  const target = document.getElementById(key)
  if (key === "all") {
    changeFamily("")
    entries.forEach(row => openRow(row, true))
  } else if (target?.matches(".particle")) {
    if (target.parentElement.hidden) changeFamily("")
    openRow(target, true)
    target.scrollIntoView({block:"start"})
  } else if (target instanceof HTMLDetailsElement) {
    target.open = true
    target.scrollIntoView({block:"start"})
  }
  refresh()
}

for (const group of groups) filter.add(new Option(group.dataset.family, group.dataset.family))
for (const row of entries) openRow(row, false)
table.addEventListener("click", event => {
  const row = event.target.closest(".particle")
  if (!row || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const opening = !row.classList.contains("expanded")
  openRow(row, opening)
  setHash(opening ? row.id : "")
  refresh()
})
filter.addEventListener("change", () => {
  changeFamily(filter.value)
  setHash("")
})
expand.addEventListener("click", () => {
  const selection = visible()
  const open = selection.some(row => !row.classList.contains("expanded"))
  selection.forEach(row => openRow(row, open))
  setHash(open && !filter.value ? "all" : "")
  refresh()
})
document.addEventListener("click", event => {
  const anchor = event.target.closest('a[href^="#"]')
  if (anchor?.hash && anchor.hash === location.hash && !event.defaultPrevented) followLink()
})
for (const panel of document.querySelectorAll(".context")) {
  panel.addEventListener("toggle", () => {
    if (!panel.open && location.hash === "#" + panel.id) setHash("")
  })
}
window.addEventListener("hashchange", followLink)
document.getElementById("filters").hidden = false
document.body.classList.add("ready")
followLink()
