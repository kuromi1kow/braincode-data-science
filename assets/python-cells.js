(() => {
  "use strict";
  if (!window.Worker || !window.WebAssembly) return;
  const workerURL = new URL(document.currentScript.dataset.worker, document.baseURI);
  const plotHelper = new URL(document.currentScript.dataset.plotHelper,document.baseURI).href;
  let worker;
  let active;
  let timer;
  const unavailable = "Не удалось загрузить Python или данные. Проверьте соединение и повторите запуск. Пример также доступен в блокноте занятия.";
  function stop(message) {
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
    active?.finish(message);
    active = undefined;
  }

  for (const [index, box] of document.querySelectorAll("[data-run-python]").entries()) {
    const original = box.querySelector("pre code").textContent;
    const pre = box.querySelector("pre");
    const panel = document.createElement("div");
    panel.className = "cell-panel";
    panel.innerHTML = `<div class="editor-frame"><div class="line-numbers" aria-hidden="true" hidden></div><textarea class="python-editor" aria-label="Редактор Python" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea></div>
      <div class="cell-actions"><button type="button" class="run-cell"><span aria-hidden="true">▶</span> Запустить</button>
      <button type="button" class="reset-cell" hidden>Сбросить код</button></div>
      <div class="cell-result" hidden><strong role="status"></strong><pre class="cell-stdout" tabindex="0" aria-label="Вывод программы" hidden></pre></div>`;
    const editor = panel.querySelector("textarea");
    const run = panel.querySelector(".run-cell");
    const reset = panel.querySelector(".reset-cell");
    const result = panel.querySelector(".cell-result");
    const status = result.querySelector("strong");
    const stdout = result.querySelector("pre");
    const copy = box.querySelector(".codebar button");
    let guess;
    let running = false;
    editor.rows = Math.max(3, Math.min(14, original.split("\n").length + 1));
    editor.value = original;
    const draftKey = "braincode:draft:" + location.pathname + ":" + index;
    const draft = document.createElement("small");
    draft.className = "setup-note";
    draft.hidden = true;
    panel.querySelector(".cell-actions").after(draft);
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey));
      if (saved?.original === original && typeof saved.code === "string") {
        editor.value = saved.code;
        reset.hidden = draft.hidden = false;
        draft.textContent = "Восстановлен ваш код из этой вкладки.";
      }
    } catch {}
    function saveDraft() {
      draft.hidden = editor.value === original;
      try {
        if (draft.hidden) sessionStorage.removeItem(draftKey);
        else sessionStorage.setItem(draftKey, JSON.stringify({original, code: editor.value}));
        draft.textContent = "Черновик сохранён в этой вкладке.";
      } catch {
        draft.textContent = "Браузер не сохранил черновик. Скопируйте код перед выходом.";
      }
    }
    const gutter = panel.querySelector(".line-numbers");
    function updateLines() {
      const count = editor.value.split("\n").length;
      gutter.hidden = count < 4;
      gutter.textContent = gutter.hidden ? "" : Array.from({length: count}, (_, i) => i + 1).join("\n");
      gutter.scrollTop = editor.scrollTop;
    }
    updateLines();
    editor.addEventListener("scroll", () => { gutter.scrollTop = editor.scrollTop; });
    if (box.hasAttribute("data-prediction")) {
      const challenge = document.createElement("details");
      challenge.className = "cell-prediction";
      challenge.innerHTML = '<summary>Записать прогноз</summary><label>Какой вывод вы ожидаете?<textarea rows="2" spellcheck="false" placeholder="Каждая строка вывода — с новой строки"></textarea></label>';
      guess = challenge.querySelector("textarea");
      panel.querySelector(".cell-actions").before(challenge);
    }
    const media = document.createElement("div");
    media.className = "cell-media"; result.append(media);
    let urls = [];
    function showMedia(data) {
      for (const [i,plot] of data.plots.entries()) {
        const fig = document.createElement("figure");
        fig.dataset.figureTitle = "Результат Python · рисунок " + (i+1);
        const view = document.createElement("div");
        view.className = "generated-plot";
        const surface = document.createElement("div");
        surface.className = "plot-image";
        const img = new Image(); img.alt = fig.dataset.figureTitle;
        img.src = "data:image/png;base64," + plot.image;
        surface.append(img);
        const tip = document.createElement("span");
        tip.className = "output-tip";
        tip.hidden = true;
        tip.setAttribute("aria-hidden","true");
        surface.append(tip);
        const live = document.createElement("output");
        live.setAttribute("aria-live","polite");
        live.textContent = plot.marks.length ? "Наведите на отметку или коснитесь её." : "";
        for (const [x,y,w,h,label] of plot.marks) {
          const mark = document.createElement("button");
          mark.type="button";mark.className="result-mark";mark.setAttribute("aria-label",label);
          mark.style.left=x*100+"%";mark.style.top=y*100+"%";
          if (w>0) mark.style.width=w*100+"%";
          if (h>0) mark.style.height=h*100+"%";
          const inspect = () => {
            live.textContent = label;
            tip.textContent = label;
            tip.hidden = false;
            const width = surface.clientWidth;
            const height = surface.clientHeight;
            const left = Math.max(4, Math.min(width - tip.offsetWidth - 4, width*x - tip.offsetWidth/2));
            const top = Math.max(2, height*(y-h/2) - tip.offsetHeight - 6);
            tip.style.left = left + "px";
            tip.style.top = top + "px";
          };
          mark.addEventListener("pointerleave",()=>{tip.hidden=true;});
          mark.addEventListener("blur",()=>{tip.hidden=true;});
          mark.addEventListener("keydown",event=>{if(event.key==="Escape") tip.hidden=true;});
          mark.addEventListener("pointerenter",inspect);mark.addEventListener("focus",inspect);mark.addEventListener("click",inspect);
          surface.append(mark);
        }
        const download = document.createElement("a");
        download.href = img.src;
        download.download = "figure-" + (i+1) + ".png";
        download.textContent = "Скачать PNG";
        const footer = document.createElement("div");
        footer.className = "plot-footer";
        footer.append(live, download);
        view.append(surface,footer);fig.append(view);media.append(fig);
        fig.dispatchEvent(new Event("course-plot",{bubbles:true}));
      }
      for (const file of data.files) {
        const a=document.createElement("a");a.download=file.name;
        const url=URL.createObjectURL(new Blob([file.bytes]));urls.push(url);a.href=url;
        a.textContent="Скачать "+file.name;media.append(a);
      }
    }
    function clearResult() {
      urls.forEach(url=>URL.revokeObjectURL(url)); urls=[]; media.replaceChildren();
      result.hidden = true;
      delete result.dataset.tone;
      stdout.hidden = true;
      status.textContent = "";
      stdout.textContent = "";
    }
    function finish(message) {
      running = false;
      editor.readOnly = false;
      if (guess) guess.readOnly = false;
      reset.hidden = editor.value === original;
      run.innerHTML = '<span aria-hidden="true">▶</span> Запустить';
      status.textContent = message;
    }
    function execute() {
      if (running) { stop("Выполнение остановлено."); return; }
      if (active) stop("Выполнение остановлено при запуске другого примера.");
      clearResult();
      const predicted = guess?.value.replace(/\r\n/g, "\n").trimEnd();
      running = true;
      active = {finish};
      editor.readOnly = true;
      if (guess) guess.readOnly = true;
      reset.hidden = true;
      result.hidden = false;
      run.innerHTML = '<span aria-hidden="true">■</span> Остановить';
      status.textContent = "Подключаем Python… Первый запуск требует интернета.";
      const group = box.dataset.series;
      const before = [];
      if (group) for (const other of document.querySelectorAll("[data-series]")) {
        if(other===box) break;
        if(other.dataset.series===group) before.push(other.querySelector(".python-editor").value);
      }
      try {
        worker ??= new Worker(workerURL, {type: "module"});
        worker.onerror = () => stop(unavailable);
        worker.onmessage = ({data}) => {
          if (data.stage === "unavailable") { stop(unavailable); return; }
          if (data.stage === "packages") { status.textContent = "Подключаем " + data.name + "…"; return; }
          if (data.stage === "running") {
            status.textContent = "Выполняем код…";
            clearTimeout(timer);
            timer = setTimeout(() => stop("Время вышло. Проверьте условие цикла и запустите снова."), /matplotlib/.test(before.join("\n")+editor.value) ? 20000 : 5000);
            return;
          }
          if (data.stage !== "done") return;
          clearTimeout(timer);
          active = undefined;
          const actual = data.output.replace(/\r\n/g, "\n").trimEnd();
          stdout.textContent = [data.output.trimEnd(), data.clipped ? "… Вывод сокращён." : "", data.error].filter(Boolean).join("\n");
          stdout.hidden = !stdout.textContent;
          let message = actual ? "Вывод программы" : "Готово. Программа ничего не напечатала.";
          showMedia(data);
          if (data.plots.length) message = "График построен.";
          if (data.error) message = "Ошибка Python. Исправьте код и повторите запуск.";
          else if (predicted && !data.clipped) {
            if (predicted === actual) message = "Прогноз совпал с выводом.";
            else {
              const expected = predicted.split("\n");
              const lines = actual ? actual.split("\n") : [];
              let i = 0;
              while (i < expected.length && i < lines.length && lines[i] === expected[i]) i++;
              result.dataset.tone = "review";
              message = "Строка вывода " + (i + 1) + ". Вы ожидали: " + (expected[i] ?? "нет строки") + ". Получилось: " + (lines[i] ?? "нет строки") + ".";
            }
          }
          if (data.error) result.dataset.tone = "review";
          finish(message);
        };
        timer = setTimeout(() => stop(unavailable), 90000);
        worker.postMessage({source: editor.value, before, plotHelper,
          file: box.dataset.file ? new URL(box.dataset.file, document.baseURI).href : null});
      } catch { stop(unavailable); }
    }
    editor.addEventListener("input", () => { reset.hidden = editor.value === original; saveDraft(); updateLines(); clearResult(); });
    guess?.addEventListener("input", clearResult);
    run.addEventListener("click", execute);
    editor.addEventListener("keydown", event => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); execute(); }
    });
    reset.addEventListener("click", () => { editor.value = original; reset.hidden = true; saveDraft(); updateLines(); clearResult(); editor.focus(); });
    box.querySelector(".codebar span").textContent = "Python · редактор";
    copy.setAttribute("aria-label", "Скопировать код из редактора");
    if (box.dataset.series && box.parentElement && [...document.querySelectorAll("[data-series]")].some(other=>other!==box && other.dataset.series===box.dataset.series && (other.compareDocumentPosition(box)&Node.DOCUMENT_POSITION_FOLLOWING))) {
      const note=document.createElement("small");note.className="setup-note";note.textContent="Предыдущие шаги примера выполнятся автоматически.";
      panel.querySelector(".cell-actions").after(note);
    }
    pre.hidden = true;
    box.append(panel);
  }
})();
