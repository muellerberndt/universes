// The readable HTML entries are the single source for the selector.
const catalogue = document.getElementById("particles")
const chart = document.getElementById("chart")
const picker = catalogue.querySelector(".picker")
const all = document.getElementById("view-all")
const entries = [...catalogue.querySelectorAll(".particle")]
const byId = new Map(entries.map(entry => [entry.id, entry]))
const links = new Map()
const stacked = window.matchMedia("(max-width: 900px)")
let current = entries[0]
let readingAll = false

for (const [title, selector, generations] of [
  ["Leptons", ".lepton", true],
  ["Quarks", ".quark", true],
  ["Bosons", ".gauge, .scalar", false]
]) {
  const group = document.createElement("section")
  const heading = document.createElement("h2")
  heading.textContent = title
  group.append(heading)
  if (generations) {
    const order = document.createElement("span")
    order.textContent = "Generations I · II · III"
    heading.append(order)
  }
  for (const entry of entries.filter(item => item.matches(selector))) {
    const link = document.createElement("a")
    link.className = "tile " + entry.classList[1]
    link.href = "#" + entry.id
    const name = document.createElement("span")
    name.textContent = entry.querySelector("h2").textContent
    const charge = document.createElement("span")
    charge.className = "q"
    charge.textContent = entry.querySelector(".quantities b").textContent
    link.setAttribute("aria-label", name.textContent + ", charge " + charge.textContent)
    link.append(entry.querySelector(".glyph").cloneNode(true), charge, name)
    links.set(entry.id, link)
    group.append(link)
  }
  chart.append(group)
}

function show(entry, expanded = false) {
  current = entry
  readingAll = expanded
  all.setAttribute("aria-pressed", String(expanded))
  all.textContent = expanded ? "Single entry" : "Read all entries"
  for (const item of entries) {
    item.hidden = !expanded && item !== entry
    const link = links.get(item.id)
    if (!expanded && item === entry) link.setAttribute("aria-current", "true")
    else link.removeAttribute("aria-current")
  }
}

function reveal(entry) {
  entry.focus({preventScroll:true})
  const rect = entry.getBoundingClientRect()
  if (stacked.matches || rect.top < 0 || rect.top > window.innerHeight * 0.6) {
    entry.scrollIntoView({block:"start"})
  }
}

function select(entry) {
  show(entry)
  if (location.hash !== "#" + entry.id) history.pushState(null, "", "#" + entry.id)
  reveal(entry)
}

catalogue.addEventListener("click", event => {
  const link = event.target.closest("a[href^='#']")
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  const entry = byId.get(link.hash.slice(1))
  if (entry) {
    event.preventDefault()
    select(entry)
  } else if (link.hash === "#particles") {
    event.preventDefault()
    history.pushState(null, "", "#particles")
    links.get(link.closest(".particle").id).focus({preventScroll:true})
    catalogue.scrollIntoView()
  }
})

all.addEventListener("click", () => {
  show(current, !readingAll)
  history.pushState(null, "", readingAll ? "#all" : "#" + current.id)
  if (readingAll) reveal(entries[0])
  else if (stacked.matches) reveal(current)
})

function restore() {
  const id = location.hash.slice(1)
  if (id === "particles") return
  const entry = byId.get(id)
  if (id === "all" || entry || !id) show(entry ?? entries[0], id === "all")
}

picker.hidden = false
show(byId.get(location.hash.slice(1)) ?? entries[0], location.hash === "#all")
window.addEventListener("hashchange", restore)
const target = location.hash === "#all" ? entries[0] : document.getElementById(location.hash.slice(1))
if (target) target.scrollIntoView({block:"start"})
