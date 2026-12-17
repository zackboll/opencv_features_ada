'use strict';
// Run against a disposable official-release source-view build, never the
// production profile. A missing direct-entry return link is a failing result.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.PAGES_URL;
if (!root || !root.endsWith('/')) throw new Error('PAGES_URL must end with /');
const bodies = process.env.SOURCE_SCHEMA === '2';
const anchors = require('../../docs/gnatdoc-native-anchors.json');
const pkg = 'OpenCV.Features';
const native = new URL(`api/${anchors.packages[pkg].page}`, root).href;
const assertion = Object.entries(anchors.declarations).find(([k]) => k.startsWith(`${pkg}.Required_Norm|`))[1];
const declaration = `${native}#${assertion.anchor}`;
const results = [];
const check = (name, pass, detail) => results.push({name, pass: Boolean(pass), detail});

async function journey(browser, mobile, js) {
  const label = `${mobile ? 'mobile/dark' : 'desktop/light'}, JS ${js ? 'on' : 'off'}`;
  const ctx = await browser.newContext({javaScriptEnabled: js, colorScheme: mobile ? 'dark' : 'light',
    viewport: mobile ? {width: 390, height: 844} : {width: 1280, height: 900}, isMobile: mobile});
  const errors = [];
  ctx.on('request', (r) => { if (!r.url().startsWith(root)) errors.push(r.url()); });
  ctx.on('requestfailed', (r) => errors.push(r.url()));
  ctx.on('response', (r) => { if (!r.ok() && r.status() !== 304) errors.push(r.url()); });
  ctx.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  });
  try {
    const page = await ctx.newPage();
    const heading = page.locator(`h4[id="${assertion.anchor}"]`);
    for (const [action, extension, line] of [
      [bodies ? 'View specification' : 'View source', 'ads', 100],
      ...(bodies ? [['View body', 'adb', 39]] : [])]) {
      await page.goto(declaration);
      const link = heading.locator(`xpath=following-sibling::a[normalize-space(.)="${action}"][1]`);
      const shared = new URL(await link.getAttribute('href'), native).href;
      await link.click();
      const atLine = () => page.locator(`.source-line#L${line}:target`);
      check(`${label} API to ${extension} exact line`, page.url() === shared &&
        shared.endsWith(`.${extension}.html#L${line}`) &&
        (await atLine().textContent()).includes('function Required_Norm'), shared);
      check(`${label} ${extension} highlighted`, await atLine().locator('.ada-keyword').count() > 0);
      await page.goBack();
      check(`${label} ${extension} Back`, page.url() === declaration);
      await page.goForward();
      check(`${label} ${extension} Forward`, page.url() === shared && await atLine().count() === 1);
      await page.reload();
      check(`${label} ${extension} reload`, page.url() === shared && await atLine().count() === 1);
      const direct = await ctx.newPage();
      await direct.goto(shared);
      check(`${label} ${extension} shared entry`, await direct.locator(`#L${line}:target`).count() === 1);
      const links = await direct.locator('a:visible').evaluateAll((links) => links.map((a) => a.href));
      const backIndex = links.findIndex((href) => [native, declaration, new URL('api/index.html', root).href].includes(href));
      check(`${label} ${extension} direct entry has a visible source-to-API link`, backIndex !== -1, {
        shared, visibleNonLineLinks: links.filter((href) => !href.includes('.html#L')) });
      if (backIndex !== -1) {
        await direct.locator('a:visible').nth(backIndex).click();
        check(`${label} ${extension} visible return opens API`, direct.url() === links[backIndex], direct.url());
      }
      if (process.env.DOC_SCREENSHOTS && js) {
        await direct.screenshot({path: path.join(process.env.DOC_SCREENSHOTS,
          `schema-${bodies ? 2 : 1}-${mobile ? 'mobile' : 'desktop'}-${extension}.png`)});
      }
      await direct.close();
    }
    check(`${label} no console or network errors`, errors.length === 0, errors);
  } finally {
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const mobile of [false, true]) for (const js of [true, false]) await journey(browser, mobile, js);
    const failed = results.filter((r) => !r.pass);
    const report = {chromium: browser.version(), schema: bodies ? 2 : 1, root, results, failed: failed.length};
    if (process.env.BROWSER_REPORT) fs.writeFileSync(process.env.BROWSER_REPORT, JSON.stringify(report, null, 2) + '\n');
    console.log(`${results.length - failed.length}/${results.length} source-probe checks passed`);
    for (const r of failed) console.error(r.name, r.detail);
    process.exitCode = failed.length ? 1 : 0;
  } finally {
    await browser.close();
  }
})().catch((error) => {console.error(error); process.exitCode = 1;});