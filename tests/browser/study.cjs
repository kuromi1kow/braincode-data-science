// Run with Playwright Core, Chrome and the course server on port 8767.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8767/";
const labs = [
  ["19-descriptive-statistics", 52, "16 мин"],
  ["20-probability-bayes", 12, "960"],
  ["21-hypothesis-testing", 1, "поддерживают"]
];

async function study(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(base);
  await page.fill(".quick-search input", "Байеса");
  await page.press(".quick-search input", "Enter");
  await page.click('[data-slug="20-probability-bayes"] .topic-links a:first-child');
  await page.fill(".practice-round:visible input", "5");
  await page.click(".practice-round:visible .check-answer");
  const editor = page.locator(".python-editor").first();
  await editor.fill("print(42)");
  await page.reload();
  assert.equal(await editor.inputValue(), "print(42)");
  await page.locator(".reset-cell").first().click();
  assert.equal(await page.locator(".practice-round:visible").getAttribute("data-answer"), "30");
  await page.goto(base + "lessons/index.html");
  await page.waitForSelector(".course-meter:visible");
  const count = await page.locator("[data-lesson-number]:not([data-lesson-number=''])").count();
  assert.equal(await page.innerText(".course-meter span"), "1 из " + 2 * count);
  for (const path of ["", "lessons/index.html", ...labs.map(([slug]) => "lessons/" + slug + ".html")]) {
    await page.goto(base + path);
    await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
  }
  for (const [slug, value, expected] of labs) {
    await page.goto(base + "lessons/" + slug + ".html#experiment");
    await page.locator("#stat-input").fill(String(value));
    assert((await page.innerText(".stat-summary")).includes(expected));
    await page.locator(".stat-lab button").click();
    assert.notEqual(await page.inputValue("#stat-input"), String(value));
  }
  console.log(width, "passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const errors = [];
    for (const width of [1360, 375]) {
      const page = await browser.newPage();
      page.on("pageerror", error => errors.push(error.message));
      await study(page, width);
      if (width === 375) {
        const box = page.locator('[data-series="lecture"]').last();
        await box.locator(".run-cell").click();
        await box.locator(".run-cell").filter({ hasText: "Запустить" }).waitFor({ timeout: 95000 });
        assert.match(await box.innerText(".cell-result"), /0\.00223/);
      }
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
