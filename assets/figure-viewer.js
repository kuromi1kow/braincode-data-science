// Move the working figure so selections and events survive a round trip through the dialog.
(() => {
  const dialog = document.createElement("dialog");
  if (!dialog.showModal) return;
  dialog.className = "figure-dialog";
  dialog.setAttribute("aria-labelledby", "figure-dialog-title");
  dialog.innerHTML = '<header><strong id="figure-dialog-title"></strong><button type="button" aria-label="Закрыть рисунок"><span aria-hidden="true">×</span> Закрыть</button></header><div class="figure-body"></div>';
  document.body.append(dialog);
  const body = dialog.querySelector(".figure-body");
  const close = dialog.querySelector("button");
  const entries = new WeakMap();
  let serial = 0;
  let active;

  function open(entry, push) {
    if (active) return;
    const marker = document.createElement("div");
    marker.style.height = entry.content.getBoundingClientRect().height + "px";
    entry.content.before(marker);
    const caption = entry.figure.querySelector("figcaption");
    let observer;
    body.replaceChildren(entry.content);
    if (caption) {
      const description = document.createElement("p");
      description.className = "dialog-caption";
      const mirror = () => {
        description.textContent = caption.innerText || caption.textContent;
        description.hidden = caption.hidden;
      };
      mirror();
      body.append(description);
      observer = new MutationObserver(mirror);
      observer.observe(caption, {attributes:true, childList:true, subtree:true});
    }
    active = {entry, marker, observer, scroll:window.scrollY};
    dialog.querySelector("strong").textContent = entry.title;
    dialog.showModal();
    close.focus({preventScroll:true});
    if (push) {
      try { history.pushState({...history.state, courseFigure:entry.key}, ""); } catch { /* Local-file preview. */ }
    }
  }
  function dismiss() {
    if (!active) return;
    const {entry, marker, scroll, observer} = active;
    active = undefined;
    observer?.disconnect();
    dialog.close();
    marker.replaceWith(entry.content);
    body.replaceChildren();
    const restore = () => {
      if (active || !entry.trigger.isConnected) return;
      entry.trigger.focus({preventScroll:true});
      window.scrollTo({top:scroll, behavior:"instant"});
    };
    restore();
    requestAnimationFrame(restore);
  }
  function requestClose() {
    if (!active || active.closing) return;
    if (history.state?.courseFigure === active.entry.key) {
      active.closing = true;
      history.back();
    } else dismiss();
  }
  close.addEventListener("click", requestClose);
  dialog.addEventListener("cancel", event => { event.preventDefault(); requestClose(); });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) requestClose();
  });
  window.addEventListener("popstate", () => {
    const key = history.state?.courseFigure;
    const next = key && entries.get(document.getElementById(key));
    if (active && active.entry !== next) dismiss();
    if (!active && next) open(next, false);
  });
  function register(figure) {
    if (entries.has(figure)) return;
    const content = figure.querySelector(".chart-explorer,.array-content,.generated-plot") || figure.querySelector("img");
    if (!content) return;
    const title = figure.dataset.figureTitle || "Рисунок из занятия";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "figure-expand";
    trigger.textContent = "Развернуть";
    trigger.setAttribute("aria-label", "Развернуть: " + title);
    trigger.setAttribute("aria-haspopup", "dialog");
    const row = document.createElement("div");
    row.className = "figure-tools";
    if (figure.querySelector(".chart-top")) row.classList.add("above-chart");
    row.append(trigger);
    content.before(row);
    if (!figure.id) figure.id = "course-figure-" + (++serial);
    const entry = {figure, content, trigger, title, key:figure.id};
    entries.set(figure, entry);
    trigger.addEventListener("click", () => open(entry, true));
    if (content.tagName === "IMG") content.addEventListener("click", () => open(entry, true));
  }
  document.querySelectorAll("figure[data-cafe-chart],figure[data-array-figure],figure[data-static-chart]").forEach(register);
  document.addEventListener("course-plot", event => register(event.target));
})();
