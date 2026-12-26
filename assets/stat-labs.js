"use strict";
for (const lab of document.querySelectorAll("[data-stat-lab]")) {
  const input = lab.querySelector("input");
  const chart = lab.querySelector(".stat-chart");
  const format = n => n.toLocaleString("ru-RU", {maximumFractionDigits: 2});
  function bar(label, value, max, start = 0) {
    const row = document.createElement("div");
    const title = document.createElement("span");
    title.textContent = label;
    const track = document.createElement("div");
    const fill = document.createElement("i");
    fill.style.marginLeft = start / max * 100 + "%";
    fill.style.width = (value - start) / max * 100 + "%";
    track.append(fill);
    row.append(title, track);
    chart.append(row);
  }
  function render() {
    const x = input.valueAsNumber;
    lab.querySelector("output").textContent = format(x);
    chart.replaceChildren();
    let summary;
    switch (lab.dataset.statLab) {
      case "center": {
        const mean = (28 + x) / 5;
        bar("Среднее · " + format(mean) + " мин", mean, 20);
        bar("Медиана · 8 мин", 8, 20);
        summary = "Среднее равно " + format(mean) + " мин, медиана — 8 мин. " +
          (mean === 8 ? "Они совпадают." : "Разница составляет " + format(mean - 8) + " мин.");
        break;
      }
      case "bayes": {
        const hits = 80 * x, falseAlarms = 10 * (100 - x);
        const total = hits + falseAlarms;
        bar("Верные · " + format(hits), hits, total);
        bar("Ложные · " + format(falseAlarms), falseAlarms, total);
        summary = "Из " + format(total) + " сигналов верны " + format(hits) +
          ". Вероятность дефицита при сигнале равна " + format(100 * hits / total) + "%.";
        break;
      }
      case "interval": {
        bar("95%-й интервал · 1,75–6,25", 6.25, 8, 1.75);
        bar("Порог · " + format(x), x, 8);
        summary = x <= 1.75 ? "Весь интервал лежит на уровне порога или выше. Данные поддерживают такой минимум."
          : x > 6.25 ? "Весь интервал ниже порога. Такой выигрыш не согласуется с данными на выбранном уровне."
          : "Интервал включает порог и меньшие значения. Данных недостаточно, чтобы подтвердить такой минимум.";
        break;
      }
    }
    lab.querySelector(".stat-summary").textContent = summary;
  }
  input.addEventListener("input", render);
  lab.querySelector("button").addEventListener("click", () => {
    input.value = input.defaultValue;
    render();
    input.focus();
  });
  render();
  lab.hidden = false;
}
