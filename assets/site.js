"use strict";

if (document.body.dataset.page === "home") {
  function followOldBookmark() {
    const destination = document.getElementById(location.hash.slice(1))?.dataset.movedTo;
    if (destination) location.replace(destination);
  }
  followOldBookmark();
  window.addEventListener("hashchange", followOldBookmark);
}

const tools = document.querySelector("#catalog-tools");
if (tools) {
  const field = tools.querySelector("input");
  const filters = [...tools.querySelectorAll("[data-module]")];
  const reset = document.querySelector("#reset-search");
  const status = document.querySelector("#found");
  const catalogCount = status.textContent;
  const normalize = text => text.toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/[()№#]/g, " ").replace(/\s+/g, " ").trim();
  function queryTerms(query) {
    const words = query.match(/(?:слайд|лекция|занятие) \d+|\S+/g) || [];
    return words.map(word => {
      if (/^(?:[a-z]|слайд |лекция |занятие )?\d+$/.test(word)) {
        const exact = new RegExp("(^|[^\\p{L}\\p{N}_])" + word + "(?![\\p{L}\\p{N}_])", "u");
        return text => exact.test(text);
      }
      return text => text.includes(word);
    });
  }
  const modules = [...document.querySelectorAll(".module")].map(module => {
    const heading = module.querySelector("h2").textContent;
    const lessons = [...module.querySelectorAll("[data-lesson]")].map(item => {
      const main = item.querySelector(".lesson-link");
      const num = item.dataset.lessonNumber;
      const lecture = num ? "лекция " + Number(num) + " занятие " + Number(num) : "";
      const metadata = normalize([heading, main.textContent, item.dataset.lesson, lecture].join(" "));
      const results = item.querySelector(".search-hits");
      const more = results.querySelector(".more-hits");
      const sections = [...results.querySelectorAll("li")].map(row => ({
        row, title: normalize(row.textContent), terms: normalize(row.textContent + " " + row.dataset.terms)
      }));
      let matched = [];
      const limit = 3;
      function show(expanded) {
        matched.forEach((hit, index) => { hit.row.hidden = !expanded && index >= limit; });
        more.hidden = matched.length <= limit;
        more.setAttribute("aria-expanded", String(expanded));
        if (!more.hidden) more.textContent = expanded ? "Свернуть список" : "Показать ещё (" + (matched.length - limit) + ")";
      }
      more.addEventListener("click", () => {
        const expand = more.getAttribute("aria-expanded") !== "true";
        show(expand);
        if (expand) matched[limit].row.querySelector("a").focus();
      });
      function filter(terms) {
        matched = [];
        if (terms.length) {
          for (const hit of sections) {
            const relevant = terms.some(matches => matches(hit.terms))
              && terms.every(matches => matches(metadata) || matches(hit.terms));
            hit.row.hidden = !relevant;
            if (relevant) matched.push(hit);
          }
          const score = hit => terms.filter(matches => matches(hit.title)).length;
          matched.sort((a, b) => score(b) - score(a));
          for (const hit of matched) hit.row.parentElement.append(hit.row);
        }
        results.hidden = !matched.length;
        if (matched.length) show(false);
        return matched.length > 0 || terms.every(matches => matches(metadata));
      }
      return {item, filter};
    });
    return {module, lessons};
  });
  let selected = "";

  function restoreFilters() {
    const params = new URLSearchParams(location.search);
    field.value = params.get("q") || "";
    const module = params.get("module");
    selected = filters.some(button => button.dataset.module === module) ? module : "";
    applyFilters();
  }

  function applyFilters() {
    const query = normalize(field.value);
    const terms = queryTerms(query);
    let total = 0;
    for (const {module, lessons} of modules) {
      let matches = 0;
      for (const {item, filter} of lessons) {
        const inSection = selected === "reading" ? !item.dataset.lessonNumber : !selected || selected === module.id;
        const visible = inSection && filter(terms);
        item.hidden = !visible;
        if (visible) matches++;
      }
      module.hidden = matches === 0;
      total += matches;
    }
    for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.module === selected));
    const chosen = filters.find(button => button.dataset.module === selected);
    tools.querySelector(".module-picker summary span").textContent = selected ? " · " + chosen.textContent : "";
    reset.hidden = !field.value && !selected;
    status.textContent = !query && !selected ? catalogCount :
      total ? "Найдено материалов: " + total : "Ничего не найдено. Измените запрос или сбросьте фильтры.";
  }
  function saveFilters() {
    applyFilters();
    const url = new URL(location.href);
    for (const [key, value] of [["q", field.value], ["module", selected]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) {
      try { history.replaceState(history.state, "", url); }
      catch { /* Searching still works in local files and restricted browsers. */ }
    }
  }

  field.addEventListener("input", saveFilters);
  for (const button of filters) button.addEventListener("click", () => {
    selected = button.dataset.module;
    saveFilters();
  });
  reset.addEventListener("click", () => {
    selected = "";
    field.value = "";
    saveFilters();
    field.focus();
  });
  const meter = tools.querySelector(".course-meter");
  function refreshPractice() {
    let solved = 0, total = 0, next;
    try {
      for (const item of document.querySelectorAll("[data-lesson][data-slug]")) {
        const raw = localStorage.getItem("braincode:practice:v1:" + item.dataset.slug);
        let done = [];
        try { done = JSON.parse(raw) || []; } catch {}
        const count = Array.isArray(done) ? [0,1].filter(i => done.includes(i)).length : 0;
        const badge = item.querySelector(".solved-count");
        badge.hidden = !count;
        badge.textContent = count === 2 ? "✓ Обе задачи решены" : "Решено 1 из 2";
        if (!item.dataset.lessonNumber) continue;
        total += 2;
        solved += count;
        if (count === 1 || (!next && !count)) {
          if (!next || !next.partial) next = {item, partial: count === 1};
        }
      }
    } catch { return; }
    const bar = meter.querySelector("progress");
    bar.max = total;
    bar.value = solved;
    meter.querySelector("span").textContent = solved + " из " + total;
    const link = meter.querySelector("a");
    link.hidden = !next;
    if (next) {
      link.href = next.item.querySelector(".topic-links a").href;
      link.textContent = "К задачам занятия " + Number(next.item.dataset.lessonNumber) + " →";
    }
    meter.hidden = false;
  }
  window.addEventListener("pageshow", refreshPractice);
  window.addEventListener("storage", refreshPractice);
  tools.hidden = false;
  tools.querySelector(".module-picker").open = window.matchMedia("(min-width: 801px)").matches;
  restoreFilters();
  window.addEventListener("pageshow", restoreFilters);
  window.addEventListener("popstate", restoreFilters);
}

const placeKey = "braincode-reading-place-v1";
const resume = document.querySelector("[data-resume]");
if (resume) {
  const firstLesson = new URL(resume.href);
  const startLabel = resume.textContent;
  const description = document.querySelector("#reading-place");
  const knownLessons = resume.dataset.resume.split(" ");
  function refreshResume() {
    resume.href = firstLesson.href;
    resume.textContent = startLabel;
    resume.removeAttribute("aria-describedby");
    description.hidden = true;
    try {
      const place = JSON.parse(localStorage.getItem(placeKey));
      if (!place || !knownLessons.includes(place.slug) || !/^[a-z][a-z0-9-]*$/.test(place.anchor)
          || typeof place.title !== "string" || typeof place.section !== "string") return;
      const target = new URL(place.slug + ".html", firstLesson);
      target.search = firstLesson.search;
      target.hash = place.anchor;
      resume.href = target.href;
      resume.textContent = "Продолжить чтение";
      description.textContent = place.title + " · " + place.section;
      description.hidden = false;
      resume.setAttribute("aria-describedby", description.id);
    } catch { /* Reading remains available when storage is disabled. */ }
  }
  refreshResume();
  window.addEventListener("pageshow", refreshResume);
  window.addEventListener("storage", event => {
    if (event.key === placeKey || event.key === null) refreshResume();
  });
}

const sectionMenu = document.querySelector(".section-menu");
if (sectionMenu) {
  const smallScreen = window.matchMedia("(max-width: 800px)");
  const setLayout = () => { sectionMenu.open = !smallScreen.matches; };
  setLayout();
  sectionMenu.closest(".rail").classList.add("interactive-rail");
  smallScreen.addEventListener("change", setLayout);
  sectionMenu.addEventListener("keydown", event => {
    if (event.key === "Escape" && smallScreen.matches && sectionMenu.open) {
      sectionMenu.open = false;
      sectionMenu.querySelector("summary").focus();
    }
  });
  sectionMenu.querySelector("nav").addEventListener("click", event => {
    const anchor = event.target.closest("a");
    if (!anchor || !smallScreen.matches) return;
    sectionMenu.open = false;
    const section = document.getElementById(anchor.hash.slice(1));
    if (section) {
      section.tabIndex = -1;
      section.focus({preventScroll:true});
    }
  });
}

document.querySelectorAll(".codebar button").forEach(button => {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const code = button.closest(".codebox").querySelector("code");
    const editor = button.closest(".codebox").querySelector(".python-editor");
    try {
      await navigator.clipboard.writeText(editor ? editor.value : code.textContent);
      button.textContent = "Скопировано";
    } catch {
      if (editor) editor.select();
      else {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      button.textContent = "Код выделен";
    }
    window.setTimeout(() => { button.textContent = "Скопировать"; }, 2200);
  });
});
const price = document.querySelector("#order-price");
if (price) {
  const update = () => {
    const value = price.valueAsNumber;
    let result = "Введите целую сумму в тенге.";
    if (Number.isSafeInteger(value)) {
      if (value < 0) result = "Сумма меньше нуля. Введите целую сумму от 0 ₸.";
      else if (value >= 10000) result = "Сумма от 10 000 ₸. Доставка бесплатная, 0 ₸.";
      else if (value >= 5000) result = "Сумма от 5 000 до 9 999 ₸. Доставка стоит 500 ₸.";
      else result = "Сумма от 0 до 4 999 ₸. Доставка стоит 1 000 ₸.";
    }
    document.querySelector("#fee").textContent = result;
  };
  price.addEventListener("input",update);
  document.querySelectorAll("[data-price]").forEach(button=>button.addEventListener("click",()=>{price.value=button.dataset.price;update();}));
  update();
}
const loop = document.querySelector("#loop-next");
if (loop) {
  const values = [1000,0,2500,500];
  let step = 0;
  const show = () => {
    const total = values.slice(0,step).reduce((a,b)=>a+b,0);
    document.querySelector("#loop-state").textContent = step ? "Шаг " + step + ". Взяли " + values[step-1] + " ₸. Накопленная сумма " + total + " ₸." + (step === values.length ? " Элементы закончились." : "") : "До первой итерации сумма равна 0 ₸.";
    loop.disabled = step === values.length;
  };
  loop.addEventListener("click",()=>{step++;show();});
  document.querySelector("#loop-reset").addEventListener("click",()=>{step=0;show();});
}
const axis = document.querySelector("#axis-demo");
if (axis) {
  const array = [[1,3,2],[4,2,3]];
  const fig = axis.querySelector("figure");
  fig.dataset.figureTitle = "Сложение по осям NumPy";
  const content = document.createElement("div");
  content.className = "array-content";
  const matrix = document.createElement("div");
  matrix.className = "array-matrix";
  const img = fig.querySelector("img");
  const caption = fig.querySelector("figcaption");
  fig.prepend(content);
  const controls = fig.querySelector(".controls"), result = fig.querySelector("output");
  content.append(matrix, controls, result);
  img.hidden = true;
  caption.textContent = "Выберите ось, затем ячейку, чтобы увидеть слагаемые.";
  let axisNumber = 1, chosen = 0;
  const cells = array.flatMap((row,r)=>row.map((n,c)=>{
    const button=document.createElement("button");
    button.type="button";button.textContent=String(n);
    button.setAttribute("aria-label","A["+r+", "+c+"] = "+n);
    const select=()=>{chosen=axisNumber===1?r:c;update();};
    button.addEventListener("click",select);
    button.addEventListener("focus",select);
    button.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse") select();});
    matrix.append(button);return {button,r,c};
  }));
  function update() {
    const groups = axisNumber===1 ? array : array[0].map((_,i)=>array.map(row=>row[i]));
    const totals=groups.map(g=>g.reduce((a,b)=>a+b,0));
    for(const {button,r,c} of cells) button.classList.toggle("in-sum",(axisNumber===1?r:c)===chosen);
    for(const b of controls.querySelectorAll("button")) b.setAttribute("aria-pressed",String(Number(b.dataset.axis)===axisNumber));
    result.textContent="A.sum(axis="+axisNumber+") → ["+totals.join(", ")+"]. "+(axisNumber===1?"Ряд ":"Столбец ")+(chosen+1)+": "+groups[chosen].join(" + ")+" = "+totals[chosen]+".";
  }
  controls.querySelectorAll("[data-axis]").forEach(b=>b.addEventListener("click",()=>{axisNumber=Number(b.dataset.axis);chosen=0;update();}));
  update();
}
const normalType = document.querySelector("#normal-type");
if (normalType) {
  normalType.closest(".reader-tools").hidden = false;
  const article = document.querySelector(".reading");
  const largeType = document.querySelector("#large-type");
  const setType = large => {
    article.classList.toggle("type-large", large);
    normalType.setAttribute("aria-pressed", String(!large));
    largeType.setAttribute("aria-pressed", String(large));
    try { localStorage.setItem("braincode-reading-size", large ? "large" : "normal"); } catch {}
  };
  try { setType(localStorage.getItem("braincode-reading-size") === "large"); } catch {}
  normalType.addEventListener("click",()=>setType(false));
  largeType.addEventListener("click",()=>setType(true));
}
const chapterNav = [...document.querySelectorAll(".rail a")].map(link=>[link,document.getElementById(link.hash.slice(1))]).filter(pair=>pair[1]);

function addSectionLinks(points) {
  const feedback = document.createElement("div");
  feedback.className = "share-feedback";
  feedback.setAttribute("role", "status");
  document.body.append(feedback);

  const fallback = document.createElement("dialog");
  fallback.className = "share-dialog";
  fallback.setAttribute("aria-labelledby", "share-dialog-title");
  fallback.innerHTML = `<form method="dialog">
    <label for="section-url" id="share-dialog-title">Ссылка на раздел</label>
    <input id="section-url" type="url" readonly>
    <button type="submit">Готово</button>
  </form>`;
  document.body.append(fallback);
  const urlField = fallback.querySelector("input");
  let clearFeedback;

  for (const point of points) {
    const heading = point.matches("h3, h4") ? point : point.querySelector("h2, h3, h4");
    if (!heading) continue;
    const row = document.createElement("div");
    row.className = "share-heading";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "share-section";
    button.title = "Скопировать ссылку";
    button.setAttribute("aria-label", "Скопировать ссылку на раздел «" + heading.textContent + "»");
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    heading.before(row);
    row.append(heading, button);

    button.addEventListener("click", async () => {
      const url = new URL(location.href);
      url.search = "";
      url.hash = point.id;
      try {
        await navigator.clipboard.writeText(url.href);
      } catch {
        urlField.value = url.href;
        fallback.showModal();
        urlField.focus();
        urlField.select();
        return;
      }
      clearTimeout(clearFeedback);
      feedback.textContent = "Ссылка на раздел скопирована";
      clearFeedback = setTimeout(() => { feedback.textContent = ""; }, 2500);
    });
  }
}

if (chapterNav.length) {
  const article = document.querySelector(".reading");
  for (const [, section] of chapterNav) {
    const back = document.createElement("a");
    back.className = "return-to-outline";
    back.href = "#section-index";
    back.textContent = "↑ К содержанию";
    back.addEventListener("click", () => {
      sectionMenu.open = true;
      sectionMenu.querySelector("summary").focus({preventScroll:true});
    });
    section.append(back);
  }
  const points = document.body.dataset.page === "lesson"
    ? [...article.querySelectorAll("section[id], .unit[id], h3[id], h4[id]")] : [];
  if (points.length) addSectionLinks(points);
  const slug = location.pathname.split("/").pop().replace(/\.html$/, "");
  const title = document.querySelector("h1").textContent;
  const currentSection = sectionMenu.querySelector(".current-section");
  let lastPoint, lastLink;
  let scheduled=false;
  function locate() {
    scheduled=false;
    const line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 6;
    let found=chapterNav[0][0];
    for (const [link,section] of chapterNav) {
      if (section.getBoundingClientRect().top > line) break;
      found=link;
    }
    if (found !== lastLink) {
      lastLink?.removeAttribute("aria-current");
      found.setAttribute("aria-current","location");
      currentSection.textContent = found.textContent;
      lastLink = found;
    }
    if (document.visibilityState !== "visible") return;
    let point;
    for (const candidate of points) {
      if (candidate.getBoundingClientRect().top > line) break;
      point = candidate;
    }
    if (point && point !== lastPoint) {
      lastPoint = point;
      const section = (point.querySelector("h2, h3, h4") || point).textContent;
      try { localStorage.setItem(placeKey, JSON.stringify({slug, title, anchor: point.id, section})); } catch {}
    }
  }
  const schedule = () => { if (!scheduled) { scheduled=true; requestAnimationFrame(locate); } };
  window.addEventListener("scroll", schedule, {passive:true});
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  locate();
}

const orders = document.querySelector("#order-lab");
if (orders) {
  const select = orders.querySelector("select");
  const rows = [...orders.querySelectorAll("tbody tr")];
  const update = () => {
    let count = 0;
    for (const row of rows) {
      row.hidden = select.value !== "all" && row.dataset.orderGroup !== select.value;
      if (!row.hidden) count++;
    }
    orders.querySelector("output").textContent = "Показано строк: " + count + " из " + rows.length + ".";
  };
  select.closest("label").hidden = false;
  select.addEventListener("change", update);
  update();
}

const revenue = document.querySelector("#revenue-lab");
if (revenue) {
  const select = revenue.querySelector("select");
  const rows = [...revenue.querySelectorAll("tbody tr")];
  const format = new Intl.NumberFormat("ru-RU");
  const update = () => {
    const option = select.selectedOptions[0];
    const amounts = option.dataset.amounts.split(",").map(Number);
    rows.forEach((row, index) => {
      row.querySelector(".bar-track i").style.width = (100 * amounts[index] / Number(revenue.dataset.maximum)) + "%";
      row.querySelector(".bar-value").textContent = format.format(amounts[index]);
    });
    const total = amounts.reduce((a, b) => a + b, 0);
    revenue.querySelector("output").textContent = "Заказов: " + option.dataset.orders + ". Выручка: " + format.format(total) + " ₸.";
  };
  select.closest("label").hidden = false;
  select.addEventListener("change", update);
  update();
}
