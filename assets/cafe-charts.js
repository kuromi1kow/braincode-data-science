(() => {
  "use strict";
  const orders = JSON.parse(document.querySelector("#cafe-orders").textContent).map(row => ({
    ...row, total: Number(row.total), qty: Number(row.qty)
  }));
  if (!orders.length) return;
  const pending = JSON.parse(document.querySelector("#cafe-pending")?.textContent || "[]");
  const fmt = value => value.toLocaleString("ru-RU");
  const money = n => fmt(n) + " ₸";
  const sum = rows => rows.reduce((n,r) => n+r.total, 0);
  const names = {coffee:"Кофе", tea:"Чай", snack:"Закуски"};
  const dateLabel = date => date.slice(8) + "." + date.slice(5,7);
  const describe = r => r.id+" · "+(names[r.category] || r.category)+" · "+money(r.total);
  const dates = [...new Set(orders.map(r => r.date))].sort();
  const largest = orders.reduce((a,b) => a.total >= b.total ? a : b);
  const group = (label, rows, value=sum(rows)) => ({label,rows,value});
  const days = dates.map(d => group(dateLabel(d),orders.filter(r=>r.date===d)));
  const categories = [...new Set(orders.map(r=>r.category))].map(key =>
    group(names[key] || key,orders.filter(r=>r.category===key))).sort((a,b)=>b.value-a.value);
  const points = [];
  for (const r of orders) {
    let p = points.find(p=>p.qty===r.qty && p.value===r.total);
    if (!p) { p = {...group(r.qty+" шт. · "+money(r.total),[],r.total), qty:r.qty}; points.push(p); }
    p.rows.push(r);
  }
  points.sort((a,b)=>a.qty-b.qty || a.value-b.value);
  function bins(width) {
    return Array.from({length:Math.floor(largest.total/width)+1}, (_,i) => {
      const rows = orders.filter(row=>Math.floor(row.total/width)===i);
      return group(i*width+"–"+((i+1)*width-1),rows,rows.length);
    });
  }
  const charts = {
    daily: {type:"line", title:"Выручка по дням", control:"День"},
    "calendar-gap": {type:"line", title:"День без выгрузки", control:"День", toggle:["Данные за 27.11","Нет выгрузки","Сценарий: касса подтвердила 0 ₸"]},
    "eda-cafe-daily": {type:"line", title:"Подтверждённая выручка", control:"День"},
    "period-categories": {type:"bar", title:"Выручка за выбранный период", control:"Категория"},
    categories: {type:"bar", title:"Выручка по категориям", control:"Категория"},
    "axis-baselines": {type:"bar", title:"Как начало оси меняет сравнение", control:"Категория", toggle:["Начало оси","От 0 ₸","От 1 000 ₸"]},
    histogram: {type:"hist", title:"Распределение сумм заказов", control:"Диапазон, ₸"},
    "bin-widths": {type:"hist", title:"Ширина интервала и частота", control:"Диапазон, ₸", toggle:["Ширина интервала","500 ₸","1 000 ₸"]},
    scatter: {type:"scatter", title:"Количество товаров и сумма заказа", control:"Точка"},
    "overlapping-orders": {type:"scatter", title:"Заказы в одной точке", control:"Точка", toggle:["Размер маркера","По числу заказов","Одинаковый"]}
  };
  function svg(tag, attrs, text) {
    const el = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,v] of Object.entries(attrs)) el.setAttribute(key,v);
    if (text != null) el.textContent = text;
    return el;
  }
  function series(kind, alt, day) {
    switch (kind) {
      case "daily": return days.map(d=>group(d.label,d.rows.filter(r=>!alt || r.id!==largest.id)));
      case "calendar-gap": return [...days,group("27.11",[],alt ? 0 : null)];
      case "eda-cafe-daily": return days.map(d=>({...d,pending:pending.filter(r=>dateLabel(r.date)===d.label)}));
      case "categories": return categories;
      case "period-categories": return categories.map(g => group(g.label,g.rows.filter(r=>!day || r.date===day)));
      case "axis-baselines": return ["Чай","Закуски"].map(name=>categories.find(g=>g.label===name));
      case "histogram": case "bin-widths": return bins(alt ? 1000 : 500);
      default: return points;
    }
  }
  for (const figure of document.querySelectorAll("[data-cafe-chart]")) {
    const kind = figure.dataset.cafeChart;
    const config = charts[kind];
    if (!config) continue;
    const {type,title} = config;
    const unit = type==="hist" ? "Число заказов" : type==="scatter" ? "Сумма заказа, ₸" : kind==="eda-cafe-daily" ? "Подтверждённая выручка, ₸" : "Выручка, ₸";
    const panel = document.createElement("div");
    panel.className = "chart-explorer";
    panel.innerHTML = `<div class="chart-top"><span class="chart-units"></span></div>
      <div class="plot-stage"><svg class="data-plot" viewBox="0 0 400 174" tabindex="0" role="group"></svg>
      <div class="plot-tip" hidden aria-hidden="true"><span></span><strong></strong></div></div>
      <div class="chart-inspector"><label class="point-picker"><span></span><select></select></label>
      <div class="point-reading"><strong></strong><span></span></div></div>
      <div class="chart-compare"><button type="button" aria-pressed="false">Закрепить для сравнения</button><span></span></div>`;
    figure.dataset.figureTitle = title;
    panel.querySelector(".chart-units").textContent = unit;
    const period = figure.querySelector(".lab-toolbar");
    if (period) panel.prepend(period);
    const periodSelect = period?.querySelector("select");
    const stage = panel.querySelector(".plot-stage"), plot = panel.querySelector("svg");
    const tip = panel.querySelector(".plot-tip"), picker = panel.querySelector(".point-picker select");
    const readout = panel.querySelector(".point-reading");
    panel.querySelector(".point-picker span").textContent = config.control;
    plot.setAttribute("aria-label", title + ". Стрелками выберите значение.");
    const compare = panel.querySelector(".chart-compare button");
    const delta = panel.querySelector(".chart-compare span");
    const announce = document.createElement("span");
    announce.className = "sr-only";
    announce.setAttribute("role","status");
    panel.append(announce);
    let pinned = null;
    let alt = false, selected = 0, displayed = -1, groups, positions, marks, guide, baseline;
    const note = document.createElement("p");
    note.className = "chart-key";
    if (config.toggle) {
      const toolbar = document.createElement("label");
      toolbar.className = "chart-mode";
      const mode = document.createElement("select");
      const [label,...choices] = config.toggle;
      choices.forEach((c,i)=>mode.add(new Option(c,String(i))));
      toolbar.append(label, mode);
      panel.querySelector(".chart-top").after(toolbar);
      mode.addEventListener("change",()=>{alt = mode.value==="1"; draw();});
    }
    if (kind==="daily") {
      const label = document.createElement("label");
      label.className = "chart-scenario";
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.addEventListener("change",()=>{alt=toggle.checked;draw();});
      label.append(toggle,"Без заказа "+largest.id+" ("+money(largest.total)+")");
      panel.append(label);
    }
    panel.append(note);

    function detail(g) {
      if (g.value===null) return ["Нет данных","В выгрузке за 27 ноября нет строк. Выручка за этот день неизвестна."];
      if (kind==="calendar-gap" && !g.rows.length) return ["0 ₸ · сценарий","Учебное допущение: касса подтвердила нулевую выручку. В исходном файле сумма неизвестна."];
      const value = type==="hist" ? "Заказов: "+g.value+" из "+orders.length+" · "+fmt(100*g.value/orders.length)+"%" : money(g.value);
      const receipts = g.rows.map(describe).join(" / ");
      const review = g.pending?.length ? " На проверке: "+g.pending.map(r=>r.id).join(", ")+". Их суммы пока неизвестны." : "";
      return [value,(receipts || "В этой группе нет заказов.")+review];
    }
    function inspect(i, floating=false) {
      if (!groups[i]) return;
      const g = groups[i], [value,rows] = detail(g);
      if (i!==displayed) {
        marks[displayed]?.classList.remove("selected");
        marks[i].classList.add("selected");
        readout.querySelector("strong").textContent=value;
        readout.querySelector("span").textContent=rows;
        picker.value=String(i);
        displayed=i;
      }
      let difference = "";
      if (pinned !== null) {
        const base = groups[pinned];
        const change = g.value - base.value;
        const signed = (change>0?"+":"") + fmt(change) + (type==="hist"?" шт.":" ₸");
        difference = base.value===null || g.value===null ? "Для сравнения нужны обе суммы" : signed;
        delta.textContent = "Относительно «"+base.label+"»: "+difference;
      } else delta.textContent = "";
      const baseVisible = pinned !== null && groups[pinned].value !== null;
      baseline.setAttribute("visibility",baseVisible ? "visible" : "hidden");
      if (baseVisible) {
        baseline.setAttribute("y1",positions[pinned].y);
        baseline.setAttribute("y2",positions[pinned].y);
      }
      guide.setAttribute("visibility",floating ? "visible" : "hidden");
      guide.setAttribute("x1",positions[i].x);guide.setAttribute("x2",positions[i].x);
      tip.hidden=!floating;
      if (!floating) return;
      tip.firstElementChild.textContent=g.label+(type==="hist" ? " ₸" : "");
      tip.lastElementChild.textContent=value+(g.pending?.length ? " · на проверке" : "");
      tip.dataset.delta=difference;
      const {x,y} = positions[i];
      const anchor = new DOMPoint(x,y).matrixTransform(plot.getScreenCTM());
      const rect = stage.getBoundingClientRect();
      tip.style.left=Math.max(4,Math.min(rect.width-tip.offsetWidth-4,anchor.x-rect.left-tip.offsetWidth/2))+"px";
      const above=anchor.y-rect.top-tip.offsetHeight-10;
      tip.style.top=Math.max(0,above>=0 ? above : Math.min(rect.height-tip.offsetHeight,anchor.y-rect.top+10))+"px";
    }
    function draw() {
      const previousHeights = kind==="period-categories" && marks ? marks.map(mark=>Number(mark.firstChild.getAttribute("height"))) : null;
      pinned=null;
      compare.setAttribute("aria-pressed","false");
      compare.textContent="Закрепить для сравнения";
      groups=series(kind,alt,periodSelect?.selectedOptions[0]?.dataset.day);
      const vals=groups.map(g=>g.value);
      let lower=0;
      const max=kind==="period-categories" ? categories[0].value : kind==="daily" ? Math.max(...days.map(d=>d.value)) : Math.max(...vals);
      let step=type==="hist" ? 1 : Math.max(500,Math.ceil(max/2000)*500);
      let upper=Math.ceil(max/step)*step;
      if (kind==="axis-baselines") { lower=alt?1000:0;upper=1400;step=alt?100:350; }
      if (kind==="bin-widths") upper=Math.max(...bins(1000).map(g=>g.value),...bins(500).map(g=>g.value));
      const l=46,r=378,t=15,b=138, w=r-l;
      const y=n=>b-(n-lower)/(upper-lower)*(b-t);
      const quantities=[...new Set(points.map(p=>p.qty))];
      const qx=q=>l+16+(q-quantities[0])/Math.max(1,quantities.at(-1)-quantities[0])*(w-32);
      const x=i=>type==="scatter" ? qx(groups[i].qty) : type==="line" ? l+12+i*(w-24)/Math.max(1,groups.length-1) : l+(i+.5)*w/groups.length;
      positions=groups.map((g,i)=>({x:x(i),y:g.value===null ? (t+b)/2 : y(g.value)}));
      const frag=document.createDocumentFragment();
      const add=(tag,attrs,text)=>{const el=svg(tag,attrs,text);frag.append(el);return el;};
      for(let n=lower;n<=upper;n+=step) {
        add("line",{x1:l,x2:r,y1:y(n),y2:y(n),class:"plot-grid"});
        add("text",{x:l-6,y:y(n)+4,"text-anchor":"end"},fmt(n));
      }
      if(type==="scatter") quantities.forEach(q=>add("text",{x:qx(q),y:b+20,"text-anchor":"middle"},q+" шт."));
      else groups.forEach((g,i)=>add("text",{x:x(i),y:b+20,"text-anchor":"middle"},g.label));
      if(type==="line") {
        const path=positions.filter((_,i)=>vals[i]!==null).map(p=>p.x+","+p.y).join(" ");
        if(kind==="daily" && alt) add("polyline",{points:days.map((d,i)=>x(i)+","+y(d.value)).join(" "),class:"plot-original"});
        const end=vals.findLastIndex(v=>v!==null);
        add("polygon",{points:x(0)+","+b+" "+path+" "+x(end)+","+b,class:"plot-area"});
        add("polyline",{points:path,class:"plot-line"});
      }
      baseline=add("line",{x1:l,x2:r,class:"comparison-rule",visibility:"hidden"});
      guide=add("line",{y1:t,y2:b,class:"plot-guide",visibility:"hidden"});
      marks=groups.map((g,i)=>{
        const pos=positions[i], mark=add("g",{"data-point":i,class:"plot-mark"});
        const child=(tag,attrs,text)=>mark.append(svg(tag,attrs,text));
        if(type==="bar" || type==="hist") {
          const bw=w/groups.length*(type==="hist"?.94:.64);
          child("rect",{x:pos.x-bw/2,y:pos.y,width:bw,height:b-pos.y,rx:2});
        } else if(g.value!==null) {
          const radius=kind==="overlapping-orders" && !alt ? 5*Math.sqrt(g.rows.length) : 4.4;
          child("circle",{cx:pos.x,cy:pos.y,r:radius+3.2,class:"plot-halo"});
          child("circle",{cx:pos.x,cy:pos.y,r:radius});
          if(type==="scatter" && g.rows.length>1) child("text",{x:pos.x+10,y:pos.y-7,class:"stack-count"},"×"+g.rows.length);
          if(g.pending?.length) child("text",{x:pos.x-8,y:pos.y-14,"text-anchor":"end",class:"stack-count"},"На проверке");
        } else child("text",{x:pos.x,y:pos.y,"text-anchor":"middle",class:"gap-label"},"Нет данных");
        if(type==="scatter") child("circle",{cx:pos.x,cy:pos.y,r:13,class:"plot-hit"});
        else {
          const left=i===0?l:(x(i-1)+pos.x)/2, right=i===groups.length-1?r:(pos.x+x(i+1))/2;
          child("rect",{x:left,y:t,width:right-left,height:b-t+22,class:"plot-hit"});
        }
        return mark;
      });
      frag.append(baseline);
      plot.replaceChildren(frag);
      if(previousHeights && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        marks.forEach((mark,i)=>{
          const bar=mark.firstChild, h=Number(bar.getAttribute("height"));
          bar.animate([{height:previousHeights[i]+"px",y:(b-previousHeights[i])+"px"},{height:h+"px",y:(b-h)+"px"}],{duration:200,easing:"ease-out"});
        });
      }
      picker.replaceChildren(...groups.map((g,i)=>new Option(g.label,String(i))));
      selected=vals.indexOf(max);
      if(type==="scatter") selected=groups.findIndex(g=>g.rows.length===Math.max(...groups.map(p=>p.rows.length)));
      if(kind==="calendar-gap") selected=groups.length-1;
      if(kind==="eda-cafe-daily") selected=groups.findIndex(g=>g.pending.length);
      if(kind==="daily" && alt) selected=days.findIndex(d=>d.rows.includes(largest));
      selected=Math.max(0,selected);
      note.textContent="";
      if(kind==="daily" && alt) note.textContent="Пунктир — исходная выручка. Сплошная линия — результат без заказа.";
      if(kind==="axis-baselines") {
        const [tea,snack]=vals;
        note.textContent="Разница "+money(snack-tea)+". Отношение сумм "+(snack/tea).toFixed(2).replace(".",",")+"×. Отношение видимых высот "+((snack-lower)/(tea-lower)).toFixed(2).replace(".",",")+"×.";
      }
      if(kind==="bin-widths") note.textContent="Частоты: "+vals.join(" + ")+" = "+orders.length+" заказов.";
      if(kind==="overlapping-orders") note.textContent=orders.length+" заказов занимают "+groups.length+" разных положений.";
      note.hidden=!note.textContent;
      const caption=figure.querySelector("figcaption");
      if(caption && figure.classList.contains("lecture-chart")) caption.hidden=alt;
      displayed=-1;inspect(selected);
    }
    function pin(i) {
      if(pinned !== null) marks[pinned].classList.remove("pinned");
      pinned=i;
      if(i !== null) marks[i].classList.add("pinned");
      compare.setAttribute("aria-pressed",String(i!==null));
      compare.textContent=i===null?"Закрепить для сравнения":"Снять закрепление";
      inspect(selected,true);
    }
    function saySelection() {
      announce.textContent=groups[selected].label+". "+detail(groups[selected]).join(". ")+". "+delta.textContent;
    }
    compare.addEventListener("click",()=>{pin(pinned===null ? selected : null);saySelection();});
    periodSelect?.addEventListener("change",draw);
    picker.addEventListener("change",()=>{selected=Number(picker.value);inspect(selected);saySelection();});
    function pointAt(event) {
      const hit = event.target.closest("[data-point]");
      if (!hit) return null;
      if (type !== "scatter") return Number(hit.dataset.point);
      const at = new DOMPoint(event.clientX,event.clientY).matrixTransform(plot.getScreenCTM().inverse());
      let best = 0;
      for (let i=1;i<positions.length;i++) {
        const distance = p => Math.hypot(p.x-at.x,p.y-at.y);
        if (distance(positions[i]) < distance(positions[best])) best = i;
      }
      return best;
    }
    plot.addEventListener("pointermove",event=>{
      if(event.pointerType==="touch") return;
      const index=pointAt(event);
      if(index!==null) inspect(index,true); else inspect(selected);
    });
    plot.addEventListener("pointerleave",()=>inspect(selected));
    plot.addEventListener("click",event=>{
      const index=pointAt(event);
      if(index!==null) {
        selected=index;
        if(pinned===null) pin(selected); else inspect(selected,true);
        saySelection();
      }
    });
    plot.addEventListener("focus",()=>inspect(selected,true));
    plot.addEventListener("blur",()=>inspect(selected));
    plot.addEventListener("keydown",event=>{
      const dest={ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:groups.length-1}[event.key];
      if(dest!==undefined) {event.preventDefault();selected=Math.max(0,Math.min(groups.length-1,dest));inspect(selected,true);saySelection();}
      if(event.key==="Enter" || event.key===" ") {event.preventDefault();pin(pinned===null ? selected : null);saySelection();}
      if(event.key==="Escape") inspect(selected);
    });
    draw();
    const fallback=figure.querySelector("img, .bar-table");
    fallback.after(panel);fallback.hidden=true;
  }
})();
