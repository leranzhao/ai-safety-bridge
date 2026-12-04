(() => {
  const composition = document.getElementById("composition");
  if (!composition) return;

  const list = composition.querySelector(".chart-tabs");
  if (!list) return;

  const tabs = Array.from(list.querySelectorAll(".chart-tab"));
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  if (!tabs.length || panels.some(panel => !panel)) return;

  function activateTab(index, moveFocus = false) {
    tabs.forEach((tab, i) => {
      const selected = index === i;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (moveFocus) tabs[index].focus();
  }

  function applyHash() {
    const index = tabs.findIndex(tab => tab.hash === window.location.hash);
    if (index !== -1) activateTab(index);
    return index !== -1;
  }

  function moveBetweenTabs(event, index) {
    const nextIndex = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    activateTab(nextIndex, true);
  }

  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", list.dataset.label);
  tabs.forEach((tab, i) => {
    const panel = panels[i];
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activateTab(i);
    });
    tab.addEventListener("keydown", event => {
      if (event.key === " ") {
        event.preventDefault();
        activateTab(i);
      } else {
        moveBetweenTabs(event, i);
      }
    });
  });

  if (!applyHash()) activateTab(0);
  window.addEventListener("hashchange", applyHash);
  composition.dataset.enhanced = "true";

  if (!window.CSS || !CSS.supports("background", "conic-gradient(black, white)")) return;

  panels.forEach(panel => {
    const pie = panel.querySelector(".pie-chart");
    if (!pie) return;

    const number = pie.querySelector(".pie-number");
    const caption = pie.querySelector(".pie-caption");
    const defaultNumber = number.textContent;
    const defaultCaption = caption.textContent;
    const rows = Array.from(panel.querySelectorAll(".pie-legend li"));
    const buttons = [];
    let pinned = -1;

    function showSlice(index) {
      const row = rows[index];
      if (!row) {
        pie.style.removeProperty("--highlight");
        number.textContent = defaultNumber;
        caption.textContent = defaultCaption;
        return;
      }

      const slices = rows.map((slice, i) => {
        const color = index === i ? slice.dataset.color : "var(--chart-track)";
        return color + " " + slice.dataset.range;
      });
      pie.style.setProperty("--highlight", slices.join(", "));
      number.textContent = row.dataset.count;
      caption.textContent = row.querySelector(".pie-share").textContent;
    }

    rows.forEach((row, index) => {
      const details = row.querySelector(".pie-row");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pie-action";
      button.setAttribute("aria-pressed", "false");
      while (details.firstChild) button.appendChild(details.firstChild);
      details.replaceWith(button);
      buttons.push(button);

      button.addEventListener("pointerenter", event => {
        if (event.pointerType === "mouse") showSlice(index);
      });
      button.addEventListener("pointerleave", () => showSlice(pinned));
      button.addEventListener("click", () => {
        pinned = pinned === index ? -1 : index;
        buttons.forEach((item, i) => item.setAttribute("aria-pressed", String(i === pinned)));
        showSlice(pinned);
      });
    });
  });
})();
