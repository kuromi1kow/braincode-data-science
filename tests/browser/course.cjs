// Run against a local build with Playwright Core and Chrome installed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const root = path.resolve(__dirname, "../..");
const activities = JSON.parse(fs.readFileSync(path.join(root, "src/guided_practice.json"), "utf8"));
const base = new URL(process.argv[2] || "http://localhost:8767/");
const counts = { rounds: 0, cells: 0, figures: 0, plots: 0, savedFiles: 0 };

async function runCell(box) {
  await box.locator(".run-cell").click();
  await box.getByRole("button", { name: "Запустить", exact: true }).waitFor({ timeout: 95000 });
  const status = await box.locator(".cell-result [role=status]").textContent();
  assert.match(status, /^(Вывод|График|Готово)/, await box.locator(".cell-stdout").textContent());
  counts.cells++;
  counts.plots += await box.locator(".generated-plot").count();
  counts.savedFiles += await box.locator(".cell-media > a[download]").count();
}

async function solve(round, problem) {
  const check = round.locator(".check-answer");
  assert(await check.isDisabled());
  if (problem.kind === "number") {
    const input = round.locator("input");
    await input.fill("-555");
    await check.click();
    assert(await round.locator('[data-state="retry"]').isVisible());
    await input.fill(String(problem.answer));
  } else {
    const options = round.locator(".practice-options button");
    const wrong = problem.kind === "order" ? problem.answer.at(-1)
      : problem.options.findIndex((_, index) => !problem.answer.includes(index));
    if (wrong >= 0) {
      await options.nth(wrong).click();
      await check.click();
      assert(await round.locator('[data-state="retry"]').isVisible());
      await options.nth(wrong).click();
    }
    for (const index of problem.answer) await options.nth(index).click();
  }
  await check.click();
  assert(await round.locator('[data-state="solved"]').isVisible());
  counts.rounds++;
  await round.locator(".practice-proof summary").click();
  await runCell(round.locator("[data-run-python]"));
}

async function pointAt(page, hit, click = false) {
  await hit.scrollIntoViewIfNeeded();
  const rect = await hit.boundingBox();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(x, y);
  if (click) await page.mouse.click(x, y);
}

async function inspect(page, figure) {
  const kind = await figure.getAttribute("data-cafe-chart");
  if (kind === "period-categories") {
    await figure.locator(".lab-toolbar select").selectOption({ label: "25.11.2026" });
    assert.match((await figure.locator(".lab-toolbar output").innerText()).replace(/\s/g, ""), /2200/);
    assert.match((await figure.locator(".point-reading strong").innerText()).replace(/\s/g, ""), /1500/);
  }
  const marks = figure.locator("[data-point] .plot-hit");
  await pointAt(page, marks.first());
  assert(await figure.locator(".plot-tip").isVisible(), kind);
  await pointAt(page, marks.first(), true);
  await pointAt(page, marks.last());
  assert.equal(await figure.locator(".point-picker select").inputValue(), String(await marks.count() - 1), kind);
  assert.match(await figure.locator(".chart-compare span").textContent(), /Относительно/, kind);
  await figure.locator(".figure-expand").click();
  await page.getByRole("dialog").waitFor();
  await page.getByRole("button", { name: "Закрыть рисунок" }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement.classList.contains("figure-expand"));
  counts.figures++;
}

async function verify(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  for (const [slug, activity] of Object.entries(activities)) {
    await page.goto(new URL("lessons/" + slug + ".html", base).href);
    for (const [index, problem] of activity.rounds.entries()) {
      if (index) await page.locator(".practice-next").click();
      await solve(page.locator(".practice-round").nth(index), problem);
    }
    for (const cell of await page.locator(".codebox:not(.practice-proof .codebox)").all()) {
      await runCell(cell);
    }
    for (const figure of await page.locator("[data-cafe-chart]").all()) await inspect(page, figure);
    console.log(slug, "passed");
  }
  await page.goto(new URL("index.html", base).href);
  assert.equal(await page.locator(".sums button").count(), 11);
  for (const n of [1000, 100, 1]) await page.locator('[data-roll="' + n + '"]').click();
  await page.locator(".sums button").last().click();
  assert.match(await page.innerText(".dice-result"), /Сумма 12 · 1 из 36 пар.*из 1\s101/);
  await page.locator('[data-roll="0"]').click();
  assert.equal(await page.innerText(".throw span b"), "0");
  assert.match(await page.innerText(".dice-result"), /Сумма 7 · 6 из 36 пар/);
  for (const figure of await page.locator("[data-cafe-chart]").all()) await inspect(page, figure);
  const mobile = await browser.newContext({
    viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true, reducedMotion: "reduce"
  });
  const phone = await mobile.newPage();
  await phone.goto(new URL("lessons/12-data-visualization.html", base).href);
  const histogram = phone.locator('[data-cafe-chart="histogram"]');
  await histogram.locator('[data-point="1"] .plot-hit').tap();
  await histogram.locator('[data-point="2"] .plot-hit').tap();
  assert.match(await histogram.locator(".chart-compare span").innerText(), /-2/);
  await histogram.locator(".figure-expand").tap();
  await phone.getByRole("dialog").waitFor();
  await phone.goBack();
  await phone.getByRole("dialog").waitFor({ state: "hidden" });
  assert(await phone.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  await mobile.close();
  assert.deepEqual(errors, []);
  console.log(counts);
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await verify(browser); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
