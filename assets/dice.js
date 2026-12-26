(() => {
  const root = document.querySelector(".dice-body");
  const bars = root.querySelector(".sums");
  const faces = root.querySelectorAll(".faces div");
  const dots = [[], [5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]];
  const counts = Array(13).fill(0);
  const percent = new Intl.NumberFormat("ru", {style:"percent", maximumFractionDigits:1});
  const chance = n => (6 - Math.abs(n - 7)) / 36;
  const roll = () => 1 + Math.floor(Math.random() * 6);
  let total = 0, selected = 7, left = 3, right = 4;

  function render() {
    [left,right].forEach((n,i) => {
      faces[i].replaceChildren(...dots[n].map(pos => {
        const dot = document.createElement("i");
        dot.style.gridArea = Math.ceil(pos / 3) + " / " + ((pos - 1) % 3 + 1);
        return dot;
      }));
    });
    root.querySelector(".faces strong").textContent = left + right;
    root.querySelector(".throw span b").textContent = total.toLocaleString("ru");
    root.querySelector('[data-roll="0"]').disabled = !total;
    const scale = Math.max(0.2, Math.max(...counts) / (total || 1));
    [...bars.children].forEach((button, i) => {
      const n = i + 2;
      const frequency = counts[n] / (total || 1);
      button.style.setProperty("--chance", chance(n) / scale * 100 + "%");
      button.style.setProperty("--observed", frequency / scale * 100 + "%");
      button.setAttribute("aria-pressed", n === selected);
      button.setAttribute("aria-label", "Сумма " + n + ", вероятность " + percent.format(chance(n)) +
        (total ? ", частота " + percent.format(frequency) : ""));
    });
    const detail = total
      ? "Выпало " + counts[selected].toLocaleString("ru") + " из " + total.toLocaleString("ru") +
        " (" + percent.format(counts[selected] / total) + ")."
      : "Бросьте кубики или выберите сумму на графике.";
    root.querySelector(".dice-result").textContent = "Сумма " + selected + " · " +
      (6 - Math.abs(selected - 7)) + " из 36 пар (" + percent.format(chance(selected)) + "). " + detail;
  }

  for (let n = 2; n <= 12; n++) {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = "<i></i><span>" + n + "</span>";
    button.addEventListener("click", () => { selected = n; render(); });
    bars.append(button);
  }
  for (const button of root.querySelectorAll("[data-roll]")) {
    button.addEventListener("click", () => {
      const times = Number(button.dataset.roll);
      if (!times) {
        counts.fill(0);
        total = 0; selected = 7; left = 3; right = 4;
      }
      for (let i = 0; i < times; i++) {
        left = roll(); right = roll();
        counts[left + right]++;
      }
      total += times;
      if (times === 1) selected = left + right;
      render();
    });
  }
  render();
  root.hidden = false;
})();
