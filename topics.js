"use strict";

(() => {
  const tabs = Array.from(document.querySelectorAll(".topic-nav [role=tab]"));
  const panels = Array.from(document.querySelectorAll(".topic-panel"));
  const chooser = document.getElementById("section-chooser");
  // The Start tab keeps the page's own title, which is the one search engines show.
  const pageTitle = document.title;
  // The baby universe shown in the single-level exhibits. A row of a comparison
  // board, or an exhibit's own chooser, selects it.
  window.ophTestedLevel = 7;
  window.addEventListener("oph:level", e => {
    const n = Number(e.detail.level);
    if (Number.isInteger(n) && n >= 4 && n <= 8) window.ophTestedLevel = n;
  });

  function activate(anchor, followLink) {
    const target = document.getElementById(anchor || "sketch");
    const next = target?.closest(".topic-panel") || panels[0];
    const previous = panels.find(p => !p.hidden);
    if (previous !== next && previous?.id === "growth") {
      const play = document.getElementById("history-play");
      if (play.getAttribute("aria-pressed") === "true") play.click();
    }
    for (const panel of panels) panel.hidden = panel !== next;
    if (followLink && target) {
      for (let node = target; node && node !== next; node = node.parentElement) {
        if (node.tagName === "DETAILS") node.open = true;
      }
    }
    for (const tab of tabs) {
      const selected = tab.getAttribute("aria-controls") === next.id;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    chooser.value = next.id;
    document.title = next.id === "sketch" ? pageTitle :
      tabs.find(t => t.getAttribute("aria-controls") === next.id).textContent + " · Universes";
    window.dispatchEvent(new CustomEvent("oph:tab", {detail:{panel:next.id}}));
    requestAnimationFrame(() => {
      window.dispatchEvent(new Event("resize"));
      if (followLink && target) {
        if (target === next || target.id === "top") window.scrollTo(0, 0);
        else target.scrollIntoView({block: "start"});
      }
    });
  }
  function navigate(tab) {
    const id = tab.getAttribute("aria-controls");
    history.pushState(null, "", "#" + id);
    activate(id, false);
  }
  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener("click", e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(tab);
    });
    tab.addEventListener("keydown", e => {
      const index = {ArrowLeft:(i + tabs.length - 1) % tabs.length,
        ArrowRight:(i + 1) % tabs.length, Home:0, End:tabs.length - 1}[e.key];
      if (index === undefined) return;
      e.preventDefault();
      tabs[index].focus();
      navigate(tabs[index]);
    });
  }
  chooser.addEventListener("change", () => navigate(tabs.find(tab => tab.getAttribute("aria-controls") === chooser.value)));
  document.addEventListener("toggle", event => {
    if (event.target instanceof HTMLDetailsElement && event.target.open) window.dispatchEvent(new Event("resize"));
  }, true);
  // Addresses that moved: the gravity page answered at #bet until 28 December 2026.
  const MOVED = {bet:"gravity", "bet-score":"why-gravity", "bet-proof":"gravity-two-rulers", "bet-bench":"gravity-baby-universes"};
  function restore() {
    const anchor = location.hash.slice(1);
    if (MOVED[anchor]) history.replaceState(null, "", "#" + MOVED[anchor]);
    activate(MOVED[anchor] || anchor, true);
  }
  window.addEventListener("hashchange", restore);
  window.addEventListener("popstate", restore);
  restore();
})();
