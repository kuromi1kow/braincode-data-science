(() => {
  "use strict";
  const rows = JSON.parse(document.querySelector("#cafe-orders").textContent).map(row => ({
    ...row, total: Number(row.total), qty: Number(row.qty)
  }));
  if (!rows.length) return;
  const format = new Intl.NumberFormat("ru-RU");
  const money = value => format.format(value) + " ₸";
  const names = {coffee: "Кофе", snack: "Закуски", tea: "Чай"};
  const shortDate = day => day.slice(8) + "." + day.slice(5, 7);
  const sum = orders => orders.reduce((total, row) => total + row.total, 0);
  const describe = row => row.id + " · " + (names[row.category] || row.category) + " · " + money(row.total);
  const largest = rows.reduce((best, row) => row.total > best.total ? row : best);
  function groupBy(key) {
    const groups = new Map();
    for (const row of rows) {
      const value = key(row);
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(row);
    }
    return [...groups.values()];
  }
  const daily = groupBy(r => r.date).sort((a,b) => a[0].date.localeCompare(b[0].date));
  const categories = groupBy(r => r.category).sort((a,b) => sum(b) - sum(a));
  const histogram = Array.from({length: Math.floor(largest.total / 500) + 1},
    (_, i) => rows.filter(r => Math.floor(r.total / 500) === i));
  const scatter = groupBy(r => r.qty + "/" + r.total).sort((a,b) => a[0].qty-b[0].qty || a[0].total-b[0].total);
  const models = {
    daily: {groups: daily, label: g => shortDate(g[0].date), value: sum, unit: "Выручка, ₸", control: "День", title: "Выручка по дням"},
    categories: {groups: categories, label: g => names[g[0].category] || g[0].category, value: sum, unit: "Выручка, ₸", control: "Категория", title: "Выручка по категориям"},
    histogram: {groups: histogram, label: (_, i) => (i*500) + "–" + (i*500+499), value: g => g.length, unit: "Число заказов", control: "Диапазон, ₸", title: "Распределение сумм заказов"},
    scatter: {groups: scatter, label: g => g[0].qty + " шт. · " + money(g[0].total), value: g => g[0].total, unit: "Сумма заказа, ₸", control: "Точка", title: "Количество товаров и сумма заказа"}
  };
  function svgNode(tag, attrs, text) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
    if (text !== undefined) el.textContent = text;
    return el;
  }

  for (const figure of document.querySelectorAll("[data-cafe-chart]")) {
    const kind = figure.dataset.cafeChart;
    const model = models[kind];
    const fallback = figure.querySelector(":scope > img, :scope > a:has(img)");
    if (!model || !fallback) continue;
    const {groups} = model;
    const values = groups.map(model.value);
    const max = Math.max(...values);
    const step = kind === "histogram" ? Math.max(1,Math.ceil(max/4)) : Math.max(500,Math.ceil(max/4/500)*500);
    const ceiling = Math.ceil(max/step)*step;
    const isDaily = kind === "daily";
    const isScatter = kind === "scatter";
    const isBar = !isDaily && !isScatter;
    let index = isScatter ? groups.findIndex(g => g.length === Math.max(...groups.map(g => g.length))) : values.indexOf(max);
    const panel = document.createElement("div");
    panel.className = "chart-explorer";
    panel.innerHTML = `<div class="chart-units"></div><svg class="data-plot" viewBox="0 0 380 159" role="img"></svg>
      <div class="chart-inspector"><label class="point-picker"><span></span><select></select></label>
      <div class="point-reading" aria-live="polite" aria-atomic="true"><strong></strong><span></span></div></div>`;
    const plot = panel.querySelector("svg");
    const picker = panel.querySelector("select");
    const reading = panel.querySelector(".point-reading");
    panel.querySelector(".chart-units").textContent = model.unit;
    panel.querySelector(".point-picker span").textContent = model.control;
    groups.forEach((group, i) => picker.add(new Option(model.label(group,i), String(i))));
    let omit;
    let scenarioKey;
    if (isDaily) {
      const label = document.createElement("label");
      label.className = "chart-scenario";
      omit = document.createElement("input");
      omit.type = "checkbox";
      label.append(omit, "Без заказа " + largest.id + " (" + money(largest.total) + ")");
      scenarioKey = document.createElement("p");
      scenarioKey.className = "chart-key";
      scenarioKey.textContent = "Пунктир — исходная выручка. Сплошная линия — результат без заказа.";
      panel.append(label, scenarioKey);
    }
    const L = 43, R = 363, T = 14, B = 125;
    const y = value => B - (B-T) * value/ceiling;
    const qties = [...new Set(rows.map(row => row.qty))].sort((a,b) => a-b);
    const scatterX = qty => L+18 + (qty-qties[0])/Math.max(1,qties.at(-1)-qties[0])*(R-L-36);
    const x = i => isScatter ? scatterX(groups[i][0].qty) : isBar ? L+(i+.5)*(R-L)/groups.length : L+12+i*(R-L-24)/Math.max(1,groups.length-1);
    function draw() {
      const filtered = isDaily && omit.checked;
      const visible = groups.map(g => filtered ? g.filter(row => row.id !== largest.id) : g);
      const amounts = visible.map(model.value);
      const chart = document.createDocumentFragment();
      const add = (tag, attrs, text) => { const el = svgNode(tag, attrs, text); chart.append(el); return el; };
      for (let tick=0; tick<=ceiling; tick+=step) {
        add("line", {x1:L, x2:R, y1:y(tick), y2:y(tick), class:"plot-grid"});
        add("text", {x:L-6, y:y(tick)+4, "text-anchor":"end"}, format.format(tick));
      }
      if (isScatter) {
        qties.forEach(q => add("text", {x:scatterX(q), y:B+19, "text-anchor":"middle"}, q + " шт."));
      } else {
        groups.forEach((g,i) => add("text", {x:x(i), y:B+19, "text-anchor":"middle"}, model.label(g,i)));
      }
      const points = series => series.map((value,i) => x(i) + "," + y(value)).join(" ");
      if (isDaily) {
        scenarioKey.hidden = !filtered;
        if (filtered) add("polyline", {points:points(values), class:"plot-original"});
        add("polygon", {points:x(0)+","+B+" "+points(amounts)+" "+x(groups.length-1)+","+B, class:"plot-area"});
        add("polyline", {points:points(amounts), class:"plot-line"});
      }
      for (const [i,value] of amounts.entries()) {
        const selected = i === index;
        const mark = add("g", {"data-point":i, class:selected ? "plot-mark selected" : "plot-mark"});
        if (isBar) {
          const w = (R-L)/groups.length*.64;
          mark.append(svgNode("rect",{x:x(i)-w/2,y:y(value),width:w,height:B-y(value),rx:2}));
          mark.append(svgNode("rect",{x:x(i)-w/1.4,y:T,width:w*1.4,height:B-T,class:"plot-hit"}));
        } else {
          if (selected || (isScatter && groups[i].length>1)) mark.append(svgNode("circle",{cx:x(i),cy:y(value),r:9,class:"plot-ring"}));
          mark.append(svgNode("circle",{cx:x(i),cy:y(value),r:selected ? 5 : 4}));
          if (isScatter && groups[i].length > 1) {
            mark.append(svgNode("text",{x:x(i)+12,y:y(value)-5,class:"stack-count"}, "×" + groups[i].length));
          }
          mark.append(svgNode("circle",{cx:x(i),cy:y(value),r:12,class:"plot-hit"}));
        }
      }
      plot.replaceChildren(chart);
      const group = visible[index];
      const stat = kind === "histogram" ? "Заказов: " + group.length : money(amounts[index]);
      const receipts = group.map(describe).join("  /  ") || "Заказов в выборке нет.";
      reading.querySelector("strong").textContent = stat;
      reading.querySelector("span").textContent = receipts;
      plot.setAttribute("aria-label", model.title + ". " + groups.map((g,i) => model.label(g,i) + " — " + format.format(amounts[i])).join("; "));
      picker.value = String(index);
      if (isDaily) {
        const caption = figure.querySelector("figcaption");
        if (caption && figure.classList.contains("lecture-chart")) caption.hidden = filtered;
      }
    }
    picker.addEventListener("change", () => { index = Number(picker.value); draw(); });
    plot.addEventListener("click", event => {
      const mark = event.target.closest("[data-point]");
      if (mark) { index = Number(mark.dataset.point); draw(); }
    });
    omit?.addEventListener("change", () => { index = groups.findIndex(g => g.includes(largest)); draw(); });
    draw();
    fallback.after(panel);
    fallback.hidden = true;
  }
})();
