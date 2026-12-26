// Each exercise has a first construction and a second problem that changes one condition.
for (const activity of document.querySelectorAll("[data-practice]")) {
  const rounds = [...activity.querySelectorAll(".practice-round")];
  const steps = [...activity.querySelectorAll(".practice-steps i")];
  const next = activity.querySelector(".practice-next");
  const savedKey = "braincode:practice:v1:" + activity.dataset.practice;
  let completed = [];
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey));
    if (Array.isArray(saved)) completed = saved.filter(i => Number.isInteger(i) && i >= 0 && i < rounds.length);
  } catch { /* The exercise also works without storage. */ }
  let current = 0;
  function showRound(index, focus) {
    current = index;
    rounds.forEach((round, i) => {
      round.hidden = i !== current;
      steps[i].classList.toggle("current", i === current);
      steps[i].classList.toggle("done", completed.includes(i));
    });
    next.hidden = current === 0 && !completed.includes(0);
    next.textContent = current === 0 ? "Следующая задача →" : "← К первой задаче";
    if (focus) rounds[current].querySelector("h4").focus();
  }
  next.addEventListener("click", () => showRound(1 - current, true));

  rounds.forEach((round, index) => {
    const kind = round.dataset.kind;
    const expected = JSON.parse(round.dataset.answer);
    const options = [...round.querySelectorAll(".practice-options button")];
    const input = round.querySelector("input");
    const work = round.querySelector(".practice-work");
    const feedback = round.querySelector(".practice-feedback");
    const check = round.querySelector(".check-answer");
    const choice = [];
    const receiptBin = activity.dataset.practice === "12-data-visualization" && index === 0;
    const labels = options.map(button => button.textContent);
    if (receiptBin) {
      round.classList.add("receipt-exercise");
      for (const [i, button] of options.entries()) {
        const [id, amount] = labels[i].split(" · ");
        const identifier = document.createElement("small");
        identifier.textContent = id;
        const price = document.createElement("strong");
        price.textContent = amount + " ₸";
        button.replaceChildren(identifier, price);
        button.setAttribute("aria-label", labels[i] + " ₸");
      }
    }
    if(activity.dataset.practice === "09-numpy" && index === 0) round.classList.add("matrix-exercise");
    round.querySelector(".practice-input").hidden = false;
    round.querySelector(".practice-check").hidden = false;
    function paint() {
      const pieces = [];
      for (const [i, button] of options.entries()) {
        const position = choice.indexOf(i);
        button.setAttribute("aria-pressed", String(position >= 0));
        if (kind === "order") button.dataset.position = position < 0 ? "+" : position + 1;
      }
      if (kind === "order") {
        for (const id of choice) {
          const item = document.createElement("span");
          item.textContent = labels[id];
          pieces.push(item);
        }
        if (!pieces.length) pieces.push(document.createTextNode("Выберите строки по порядку."));
      } else if (receiptBin) {
        for (let i = 0; i < options.length; i++) {
          const block = document.createElement("i");
          block.classList.toggle("filled", i < choice.length);
          pieces.push(block);
        }
        const count = document.createElement("strong");
        count.textContent = "Выбрано: " + choice.length + " из " + options.length;
        pieces.push(count);
      }
      work.replaceChildren(...pieces);
      work.hidden = pieces.length === 0;
      if (receiptBin) work.classList.add("receipt-bin");
      check.disabled = input ? !input.value.trim() : choice.length === 0;
      delete feedback.dataset.state;
      feedback.textContent = "";
    }
    for (const [i, button] of options.entries()) {
      button.addEventListener("click", () => {
        const position = choice.indexOf(i);
        if (position < 0) choice.push(i);
        else choice.splice(position, 1);
        paint();
      });
    }
    function verify() {
      const value = input?.value.trim().replace(/\s/g, "").replace(",", ".");
      const firstWrong = choice.findIndex((id, place) => id !== expected[place]);
      let success;
      if (kind === "number") success = value !== "" && Number(value) === expected;
      else if (kind === "order") success = firstWrong < 0 && choice.length === expected.length;
      else success = choice.length === expected.length && choice.every(id => expected.includes(id));
      feedback.dataset.state = success ? "solved" : "retry";
      if (success) {
        if (!completed.includes(index)) completed.push(index);
        try { localStorage.setItem(savedKey, JSON.stringify(completed)); } catch { /* optional */ }
        feedback.textContent = (index === 1 && completed.length === rounds.length ? "Обе задачи решены. " : "Верно. ") + round.querySelector(".practice-proof > p").textContent;
        showRound(current, false);
      } else if (kind === "set" && choice.some(id => !expected.includes(id))) {
        const extra = choice.find(id => !expected.includes(id));
        feedback.textContent = "Проверьте «" + labels[extra] + "». Подходит ли это значение под условие?";
      } else if (kind === "order" && firstWrong >= 0) {
        feedback.textContent = "Пересмотрите шаг " + (firstWrong + 1) + ". " + round.querySelector(".practice-hint p").textContent;
      } else if (kind === "number") {
        feedback.textContent = "Пока не сходится. " + round.querySelector(".practice-hint p").textContent;
      } else feedback.textContent = "Вы начали верно. Проверьте оставшиеся варианты.";
    }
    input?.addEventListener("input", paint);
    input?.addEventListener("keydown", event => { if (event.key === "Enter" && !check.disabled) verify(); });
    check.addEventListener("click", verify);
    paint();
  });
  showRound(completed.includes(0) && !completed.includes(1) ? 1 : 0, false);
}
