// Each particle is a native disclosure, including when JavaScript is disabled.
const entries = [...document.querySelectorAll("details.particle")]
const all = document.getElementById("view-all")

function refreshButton() {
  all.textContent = entries.every(entry => entry.open) ? "Collapse all" : "Expand all"
}

function showFragment() {
  const id = location.hash.slice(1)
  if (id === "all") {
    for (const entry of entries) entry.open = true
  } else {
    const target = document.getElementById(id)
    if (target instanceof HTMLDetailsElement) {
      target.open = true
      target.scrollIntoView({block:"start"})
    }
  }
  refreshButton()
}

all.hidden = false
all.addEventListener("click", () => {
  const expand = !entries.every(entry => entry.open)
  for (const entry of entries) entry.open = expand
  history.replaceState(null, "", expand ? "#all" : location.pathname + location.search)
  refreshButton()
})

for (const entry of entries) {
  entry.addEventListener("toggle", refreshButton)
  entry.querySelector("summary").addEventListener("click", () => {
    const hash = entry.open ? location.pathname + location.search : "#" + entry.id
    history.replaceState(null, "", hash)
  })
}
window.addEventListener("hashchange", showFragment)
showFragment()
