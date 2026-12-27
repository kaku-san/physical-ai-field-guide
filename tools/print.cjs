// Optional PDF export. Run after python3 build.py with Playwright and Chrome installed.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

async function printGuide() {
  const root = resolve(__dirname, "..");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(resolve(root, "index.html")).href, {
      waitUntil: "domcontentloaded"
    });
    await page.evaluate(() => document.fonts.ready);
    if (errors.length) throw new Error(errors.join("\n"));
    await page.pdf({
      path: resolve(root, "robot-models.pdf"),
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
      timeout: 90000
    });
  } finally {
    await browser.close();
  }
}

printGuide().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
