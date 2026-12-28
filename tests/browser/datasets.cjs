const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const base = process.argv[2] || "http://127.0.0.1:8792/";
(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const [slug, file, charts] of [["20-probability-bayes","dice.csv",4],["21-hypothesis-testing","scores.csv",5]]) {
      const page = await browser.newPage({viewport:{width:375,height:810}});
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      await page.goto(base+"lessons/"+slug+".html#dataset");
      assert.equal(await page.locator('[id^="slide-"]').count(),45);
      assert.equal(await page.locator(".lecture-bars").count(),charts);
      assert.equal(await page.locator('#dataset a[download]').first().getAttribute("href"),"../handouts/"+slug+"/"+file);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      const boxes = await page.locator("article section:not(#guided-practice):not(#homework) .codebox").all();
      assert.equal(boxes.length,7);
      for (const box of boxes.reverse()) {
        const expected = await box.evaluate(el => el.nextElementSibling.querySelector("pre").textContent);
        await box.locator(".run-cell").click();
        await box.locator(".run-cell").filter({hasText:"Запустить"}).waitFor({timeout:95000});
        assert.equal((await box.locator(".cell-stdout").textContent()).trim(),expected.trim(),slug+" "+expected);
      }
      await page.setViewportSize({width:1360,height:900});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors,[]);
      console.log(slug, "passed");
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
