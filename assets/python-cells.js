(() => {
  "use strict";
  if (!window.Worker || !window.WebAssembly) return;
  const workerURL = new URL(document.currentScript.dataset.worker, document.baseURI);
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

  for (const box of document.querySelectorAll("[data-run-python]")) {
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
    function clearResult() {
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
      try {
        worker ??= new Worker(workerURL, {type: "module"});
        worker.onerror = () => stop(unavailable);
        worker.onmessage = ({data}) => {
          if (data.stage === "unavailable") { stop(unavailable); return; }
          if (data.stage === "packages") { status.textContent = "Подключаем " + data.name + "…"; return; }
          if (data.stage === "running") {
            status.textContent = "Выполняем код…";
            clearTimeout(timer);
            timer = setTimeout(() => stop("Время вышло. Проверьте условие цикла и запустите снова."), 5000);
            return;
          }
          if (data.stage !== "done") return;
          clearTimeout(timer);
          active = undefined;
          const actual = data.output.replace(/\r\n/g, "\n").trimEnd();
          stdout.textContent = [data.output.trimEnd(), data.clipped ? "… Вывод сокращён." : "", data.error].filter(Boolean).join("\n");
          stdout.hidden = !stdout.textContent;
          let message = actual ? "Вывод программы" : "Готово. Программа ничего не напечатала.";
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
        worker.postMessage({source: editor.value, packages: box.dataset.packages,
          file: box.dataset.file ? new URL(box.dataset.file, document.baseURI).href : null});
      } catch { stop(unavailable); }
    }
    editor.addEventListener("input", () => { reset.hidden = editor.value === original; updateLines(); clearResult(); });
    guess?.addEventListener("input", clearResult);
    run.addEventListener("click", execute);
    editor.addEventListener("keydown", event => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); execute(); }
    });
    reset.addEventListener("click", () => { editor.value = original; reset.hidden = true; updateLines(); clearResult(); editor.focus(); });
    box.querySelector(".codebar span").textContent = "Python · редактор";
    copy.setAttribute("aria-label", "Скопировать код из редактора");
    pre.hidden = true;
    box.append(panel);
  }
})();
