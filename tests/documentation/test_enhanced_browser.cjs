'use strict';
// Chromium qualification of the enhanced Features site. Not a cross-browser or
// complete accessibility certification. Environment:
//   PLAYWRIGHT_MODULE  path of an installed playwright package
//   DOC_URL            http URL of the enhanced api/index.html
//   CHROME             optional Chromium executable
//   BROWSER_REPORT     optional JSON report path
const fs = require('fs');
const path = require('path');
const playwrightPath = process.env.PLAYWRIGHT_MODULE || 'playwright';
const { chromium } = require(playwrightPath);
const assert = require('node:assert/strict');
const base = process.env.DOC_URL;
if (!base) throw new Error('DOC_URL is required');
// Explicit opt-in for testing the disposable search profile, not the Pages site.
const fullSearch = process.env.DOC_SEARCH_PROBE === '1';

const PACKAGES = ['OpenCV.Features', 'OpenCV.Features.Correspondences',
                  'OpenCV.Features.Matching', 'OpenCV.Features.ORB'];
const assertions = [];
function check(name, condition, detail) {
  assertions.push({ name, pass: Boolean(condition), detail: detail === undefined ? null : detail });
}
const url = (suffix) => new URL(suffix, base).href;
const frameOf = (page) => page.frame({ name: 'document-content' });

async function frameHeading(page, expected) {
  const deadline = Date.now() + 10000;
  let last = null;
  while (Date.now() < deadline) {
    const frame = frameOf(page);
    try {
      last = frame && await frame.evaluate(() =>
        document.readyState === 'complete' ? (document.querySelector('h1') || {}).textContent : null);
    } catch (_) { last = null; }
    if (last === expected) return last;
    await page.waitForTimeout(50);
  }
  return last;
}

async function packageParameter(page) {
  return new URL(page.url()).searchParams.getAll('package');
}

async function desktop(browser, scheme) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(url('index.html'));
  await page.waitForSelector('#package-navigation:not([hidden])');
  const names = await page.$$eval('#compilation-units + ul a', (links) => links.map((a) => a.textContent));
  check(`${scheme}: index lists exactly the four public packages`, JSON.stringify(names) === JSON.stringify(PACKAGES), names);
  check(`${scheme}: default package loads in the frame`, await frameHeading(page, PACKAGES[0]) === PACKAGES[0]);
  check(`${scheme}: default package is bookmarked with replaceState`,
        JSON.stringify(await packageParameter(page)) === JSON.stringify([PACKAGES[0]]), page.url());
  check(`${scheme}: aria-current marks the selected package`,
        await page.$eval('a[aria-current="page"]', (a) => a.textContent) === PACKAGES[0]);
  const background = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  check(`${scheme}: themed index background`, scheme === 'dark' ? background === 'rgb(20, 27, 38)'
        : background === 'rgb(255, 255, 255)', background);

  if (scheme === 'light') {
    await page.click('#compilation-units + ul a:text-is("OpenCV.Features.ORB")');
    check('navigation: package link loads ORB in the frame', await frameHeading(page, 'OpenCV.Features.ORB') === 'OpenCV.Features.ORB');
    check('navigation: package click pushes a ?package bookmark',
          JSON.stringify(await packageParameter(page)) === JSON.stringify(['OpenCV.Features.ORB']), page.url());
    await page.goBack();
    check('history: Back restores the previous package and URL',
          await frameHeading(page, PACKAGES[0]) === PACKAGES[0] &&
          JSON.stringify(await packageParameter(page)) === JSON.stringify([PACKAGES[0]]), page.url());
    await page.goForward();
    check('history: Forward returns to ORB',
          await frameHeading(page, 'OpenCV.Features.ORB') === 'OpenCV.Features.ORB' &&
          JSON.stringify(await packageParameter(page)) === JSON.stringify(['OpenCV.Features.ORB']), page.url());

    if (!fullSearch) {
      await page.fill('#package-search', 'match');
      const visible = await page.$$eval('#compilation-units + ul li', (items) =>
        items.filter((li) => !li.hidden).map((li) => li.textContent));
      check('search: filters the package list', JSON.stringify(visible) === JSON.stringify(['OpenCV.Features.Matching']), visible);
      check('search: announces the result count', (await page.textContent('#package-results')) === '1 results');
      await page.click('#package-clear');
      check('search: Clear restores every entry', (await page.textContent('#package-results')) === '5 results');
    }

    await page.keyboard.press('Tab');
    let focus = null;
    for (let i = 0; i < 12 && !(focus && focus.tag === 'A'); i++) {
      focus = await page.evaluate(() => {
        const e = document.activeElement, s = getComputedStyle(e);
        return { tag: e.tagName, style: s.outlineStyle, width: s.outlineWidth, text: e.textContent };
      });
      if (!(focus && focus.tag === 'A')) await page.keyboard.press('Tab');
    }
    check('keyboard: a focused link shows a visible outline', focus && focus.tag === 'A' &&
          focus.style === 'solid' && focus.width === '3px', focus);
    check(`${scheme}: no page or console errors`, errors.length === 0, errors);
  } else {
    check(`${scheme}: no page or console errors`, errors.length === 0, errors);
  }
  await context.close();
}

async function bookmarks(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(url('index.html?package=OpenCV.Features.Matching'));
  await page.waitForSelector('#package-navigation:not([hidden])');
  check('bookmark: ?package opens that package directly',
        await frameHeading(page, 'OpenCV.Features.Matching') === 'OpenCV.Features.Matching');
  await page.goto(url('index.html?package=No.Such.Package'));
  await page.waitForSelector('#package-navigation:not([hidden])');
  check('bookmark: an unknown package falls back to the first package',
        await frameHeading(page, PACKAGES[0]) === PACKAGES[0]);
  await context.close();
}

// The frame's view of a declaration: present, inside the frame viewport, scrolled.
async function frameDeclaration(page, id) {
  const deadline = Date.now() + 10000;
  let last = null;
  while (Date.now() < deadline) {
    try {
      last = await frameOf(page).evaluate((anchor) => {
        const h = document.getElementById(anchor);
        if (document.readyState !== 'complete' || !h) return null;
        const r = h.getBoundingClientRect();
        return { text: h.textContent, top: r.top, height: innerHeight, scrollY };
      }, id);
    } catch (_) { last = null; }
    if (last && last.top >= 0 && last.top < last.height) return last;
    await page.waitForTimeout(50);
  }
  return last;
}

// v0.1.5 reveals a sidebar declaration after native history/fragment restoration.
async function declarationNavigation(browser, anchors) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const detector = anchors.declarations[Object.keys(anchors.declarations)
    .find((k) => k.startsWith('OpenCV.Features.ORB.Detector|'))].anchor;
  const shown = (view) => Boolean(view && view.text === 'Detector' && view.top >= 0 && view.top < view.height);
  const query = (p) => [new URL(p.url()).searchParams.get('package'), new URL(p.url()).searchParams.get('declaration')];
  await page.goto(url(`index.html?package=OpenCV.Features.ORB&declaration=${detector}`));
  await page.waitForSelector('#package-navigation:not([hidden])');
  check('navigation: label identifies the active search mode',
        (await page.textContent('label[for="package-search"]')) ===
        (fullSearch ? 'Search documentation' : 'Filter navigation links'));
  const detectorView = await frameDeclaration(page, detector);
  const currentLocation = await page.$eval('a[aria-current="location"]', (a) => ({
    text: a.textContent, hidden: Boolean(a.closest('[hidden]')), href: a.getAttribute('href'),
  }));
  check('bookmark: ?declaration shows the Detector declaration in the frame',
        shown(detectorView) && currentLocation.text === 'OpenCV.Features.ORB.Detector' && !currentLocation.hidden,
        { url: page.url(), detectorView, currentLocation });
  await page.click('#compilation-units + ul a:text-is("OpenCV.Features.Matching")');
  await frameHeading(page, 'OpenCV.Features.Matching');
  await page.goBack();
  const back = await frameDeclaration(page, detector);
  check('history: Back restores the declaration bookmark and reveals it',
        shown(back) && JSON.stringify(query(page)) === JSON.stringify(['OpenCV.Features.ORB', detector]),
        { back, url: page.url() });
  await page.goForward();
  check('history: Forward returns to the package after a declaration',
        await frameHeading(page, 'OpenCV.Features.Matching') === 'OpenCV.Features.Matching' &&
        JSON.stringify(query(page)) === JSON.stringify(['OpenCV.Features.Matching', null]), page.url());
  await page.goBack();
  await frameDeclaration(page, detector);
  await page.reload();
  await page.waitForSelector('#package-navigation:not([hidden])');
  check('reload: a declaration bookmark is revealed again',
        shown(await frameDeclaration(page, detector)), page.url());
  await page.click('#compilation-units + ul a:text-is("OpenCV.Features")');
  await frameHeading(page, 'OpenCV.Features');
  await page.click('#tagged-types + ul a');
  const clicked = await frameDeclaration(page, detector);
  check('navigation: tagged-type link pushes a declaration bookmark and reveals it',
        shown(clicked) && JSON.stringify(query(page)) === JSON.stringify(['OpenCV.Features.ORB', detector]),
        { clicked, url: page.url() });
  check('declaration navigation: no page or console errors', errors.length === 0, errors);
  await context.close();
}

async function declarations(browser, scheme, anchors) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
  const page = await context.newPage();
  const orb = anchors.packages['OpenCV.Features.ORB'].page;
  const create = Object.entries(anchors.declarations)
    .find(([identity]) => identity.startsWith('OpenCV.Features.ORB.Create|'))[1].anchor;
  const configuration = Object.entries(anchors.declarations)
    .find(([identity]) => identity.startsWith('OpenCV.Features.ORB.Configuration|'))[1].anchor;
  await page.goto(url(`${orb}#${create}`));
  const target = await page.evaluate((id) => {
    const h = document.getElementById(id);
    const r = h.getBoundingClientRect();
    return { matches: h.matches(':target'), top: r.top, height: innerHeight, text: h.textContent };
  }, create);
  check(`${scheme}: declaration bookmark targets and scrolls to Create`,
        target.matches && target.text === 'Create' && target.top >= 0 && target.top < target.height, target);
  const keyword = await page.evaluate(() => {
    const k = document.querySelector('.ada-code-snippet .ada-keyword');
    const c = document.querySelector('.ada-code-snippet');
    return k && { keyword: getComputedStyle(k).color, code: getComputedStyle(c).color,
                  weight: getComputedStyle(k).fontWeight, count: document.querySelectorAll('.ada-code-snippet .ada-keyword').length };
  });
  check(`${scheme}: Ada keywords are highlighted`, keyword && keyword.count > 0 &&
        keyword.keyword !== keyword.code && keyword.weight === '700', keyword);
  const pageBackground = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  check(`${scheme}: themed declaration page background`, scheme === 'dark' ? pageBackground === 'rgb(20, 27, 38)'
        : pageBackground === 'rgb(255, 255, 255)', pageBackground);
  if (scheme === 'light') {
    await page.click(`a.type-reference[href$="#${configuration}"]`);
    await page.waitForFunction((id) => location.hash === `#${id}`, configuration);
    check('type link: navigates to the Configuration declaration anchor',
          await page.evaluate((id) => document.getElementById(id).matches(':target') &&
            document.getElementById(id).textContent === 'Configuration', configuration));
    const scripts = await page.$$eval('script', (list) => list.length);
    check('declaration pages run no scripts', scripts === 0, scripts);
  }
  await context.close();
}

async function mobile(browser, scheme, anchors) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme,
                                             isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(url('index.html'));
  await page.waitForSelector('#package-navigation:not([hidden])');
  const layout = await page.evaluate(() => ({
    display: getComputedStyle(document.body).display,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    frame: document.querySelector('iframe').getBoundingClientRect().height,
  }));
  check(`${scheme} mobile: stacked layout without horizontal page overflow`,
        layout.display === 'flex' && layout.overflow <= 0 && layout.frame > 100, layout);
  check(`${scheme} mobile: package frame loads`, await frameHeading(page, PACKAGES[0]) === PACKAGES[0]);
  const orb = anchors.packages['OpenCV.Features.ORB'].page;
  await page.goto(url(orb));
  const content = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    snippetScroll: getComputedStyle(document.querySelector('.ada-code-snippet')).overflowX,
  }));
  check(`${scheme} mobile: declaration page has no horizontal page overflow`,
        content.overflow <= 0 && content.snippetScroll === 'auto', content);
  await context.close();
}

async function noJavaScript(browser, anchors) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url('index.html'));
  check('no JavaScript: search controls stay hidden', await page.$eval('#package-navigation', (e) => e.hidden));
  await page.click('#compilation-units + ul a:text-is("OpenCV.Features.Matching")');
  const deadline = Date.now() + 10000;
  let frameUrl = '';
  while (Date.now() < deadline && !frameUrl.endsWith(anchors.packages['OpenCV.Features.Matching'].page)) {
    frameUrl = frameOf(page).url();
    await page.waitForTimeout(50);
  }
  check('no JavaScript: native package link loads the page into the frame',
        frameUrl.endsWith(anchors.packages['OpenCV.Features.Matching'].page), frameUrl);
  const tagged = await page.$eval('#tagged-types + ul a', (a) => a.getAttribute('href'));
  check('no JavaScript: tagged-type link keeps its native fragment',
        tagged.endsWith(`#${anchors.declarations[Object.keys(anchors.declarations)
          .find((k) => k.startsWith('OpenCV.Features.ORB.Detector|'))].anchor}`), tagged);
  await context.close();
}

async function documentationSearch(browser, scheme, mobile, anchors) {
  const label = `${scheme} ${mobile ? 'mobile' : 'desktop'} documentation search`;
  const context = await browser.newContext({ colorScheme: scheme,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  const problems = [];
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('requestfailed', (r) => {
    // Chromium can cancel a superseded iframe document during history restore.
    const cancelledFrame = r.resourceType() === 'document' && r.frame().name() === 'document-content' &&
      r.failure().errorText === 'net::ERR_ABORTED';
    if (!cancelledFrame) problems.push(`${r.url()}: ${r.failure().errorText}`);
  });
  page.on('response', (r) => { if (!r.ok() && r.status() !== 304) problems.push(r.url()); });
  const apiRoot = url('./');
  const siteRoot = url('../');
  page.on('request', (r) => { if (!r.url().startsWith(siteRoot)) problems.push(r.url()); });
  const packageName = 'OpenCV.Features.ORB';
  const name = `${packageName}.Detect_And_Compute`;
  const overloads = Object.entries(anchors.declarations).filter(([key]) => key.startsWith(`${name}|`));
  assert.equal(overloads.length, 2);
  await page.goto(url('index.html'));
  await page.waitForFunction(() => document.querySelector('#package-results').textContent.startsWith('Search public API'));
  const input = page.locator('#package-search');
  const result = page.locator('#documentation-search-results a');
  const bookmark = page.url();
  await input.fill(name);
  await page.waitForFunction(() => document.querySelector('#package-results').textContent === '2 results.');
  check(`${label}: announces two distinct overload results`, await result.count() === 2 && page.url() === bookmark);
  const screenshotDir = process.env.DOC_SCREENSHOTS;
  if (screenshotDir) await page.screenshot({path: path.join(screenshotDir, `${scheme}-${mobile ? 'mobile' : 'desktop'}-search.png`)});
  for (const [key, entry] of overloads) {
    await page.goto(bookmark);
    await page.waitForFunction(() => document.querySelector('#package-results').textContent.startsWith('Search public API'));
    await frameHeading(page, 'OpenCV.Features');
    await input.fill(name);
    const masked = key.includes('Image, Mask');
    const link = result.getByText(`${name} (overload ${masked ? 2 : 1}/2)`, { exact: true });
    await link.click();
    const view = await frameDeclaration(page, entry.anchor);
    const opened = new URL(page.url());
    check(`${label}: ${masked ? 'masked' : 'unmasked'} result lands on correct native declaration`,
      opened.href.startsWith(apiRoot) && opened.searchParams.get('declaration') === entry.anchor &&
      view && view.text === 'Detect_And_Compute' && view.top >= 0 && view.top < view.height);
    await page.goBack();
    await page.waitForURL(bookmark);
    check(`${label}: Back restores the prior bookmark`, page.url() === bookmark &&
      await frameHeading(page, 'OpenCV.Features') === 'OpenCV.Features');
    await page.goForward();
    check(`${label}: Forward restores the selected overload`, Boolean(await frameDeclaration(page, entry.anchor)));
    await page.reload();
    check(`${label}: reload restores the selected overload`, Boolean(await frameDeclaration(page, entry.anchor)));
  }
  await input.fill('OpenCV.Features.ORB.Finalize');
  await page.waitForFunction(() => document.querySelector('#package-results').textContent === 'No matching documentation.');
  check(`${label}: private Finalize is not indexed`, await result.count() === 0);
  await page.click('#package-clear');
  check(`${label}: Clear restores native navigation`, await result.count() === 0 &&
    await page.locator('#compilation-units + ul a').first().isVisible() && await input.inputValue() === '');
  await input.fill('ORB feature extraction');
  const guide = result.getByText('ORB feature extraction', {exact: true});
  await guide.click();
  check(`${label}: guide result opens its top-level page`, page.url() === url('../guides/orb-extraction.html'));
  check(`${label}: no missing assets, external requests or console errors`, problems.length === 0, problems);
  await context.close();
}

async function corruptedSearch(browser) {
  const context = await browser.newContext();
  await context.route('**/gnatdoc-search-index.json', async (route) => {
    const original = await route.fetch();
    await route.fulfill({response: original, body: (await original.text()) + ' '});
  });
  const page = await context.newPage();
  await page.goto(url('index.html'));
  await page.waitForFunction(() => document.querySelector('#package-results').textContent.includes('search unavailable'));
  await page.fill('#package-search', 'OpenCV.Features');
  await page.click('#compilation-units + ul a:text-is("OpenCV.Features.ORB")');
  check('search: tampered index fails closed without breaking package navigation',
    await page.locator('#documentation-search-results a').count() === 0 &&
    await frameHeading(page, 'OpenCV.Features.ORB') === 'OpenCV.Features.ORB');
  await context.close();
}

const GUIDES = ['Getting started', 'ORB feature extraction', 'Binary matching',
                'Candidate correspondences', 'Ownership and lifecycle',
                'Platform compatibility', 'Limitations and roadmap'];

async function portal(browser, scheme, anchors) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(url('../index.html'));
  check(`${scheme} portal: home page heading`, (await page.textContent('h1')) === 'OpenCV Features for Ada');
  const navigation = await page.$$eval('header nav a', (links) => links.map((a) => a.textContent));
  check(`${scheme} portal: navigation lists Home, API Reference and every guide`,
        JSON.stringify(navigation) === JSON.stringify(['Home', 'API Reference', ...GUIDES]), navigation);
  const entries = await page.$$eval('[data-package-entry]', (links) => links.map((a) => a.textContent));
  check(`${scheme} portal: package directory lists the four packages`,
        JSON.stringify(entries) === JSON.stringify(PACKAGES), entries);
  const background = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  check(`${scheme} portal: themed background`, scheme === 'dark' ? background === 'rgb(20, 27, 38)'
        : background === 'rgb(255, 255, 255)', background);
  check(`${scheme} portal: home and guides run no scripts`, (await page.$$('script')).length === 0);
  if (scheme === 'light') {
    await page.click('header nav a:text-is("API Reference")');
    await page.waitForSelector('#package-navigation:not([hidden])');
    check('portal: API Reference opens the enhanced package index',
          await frameHeading(page, PACKAGES[0]) === PACKAGES[0]);
    await page.goBack();
    await page.click('header nav a:text-is("ORB feature extraction")');
    check('portal: guide navigation opens the guide', (await page.textContent('h1')) === 'ORB feature extraction');
    const example = await page.$eval('pre code', (c) => c.textContent);
    check('guide: embedded Ada example is the real orb_synthetic.adb',
          example.includes('procedure ORB_Synthetic is') && example.includes('end ORB_Synthetic;'));
    const masked = Object.entries(anchors.declarations).filter(([identity]) =>
      identity.startsWith('OpenCV.Features.ORB.Detect_And_Compute|')).map(([, v]) => v.anchor);
    await page.click('main a:text-is("masked overload")');
    await page.waitForFunction(() => location.hash.length > 1);
    const landed = await page.evaluate(() => {
      const h = document.getElementById(location.hash.slice(1));
      return { id: h && h.id, text: h && h.textContent, target: h && h.matches(':target'),
               code: h && h.nextElementSibling.textContent };
    });
    check('guide: api: overload link lands on the masked Detect_And_Compute section',
          masked.includes(landed.id) && landed.text === 'Detect_And_Compute' && landed.target &&
          landed.code.includes('Image, Mask'), landed);
    await page.goBack();
    await page.keyboard.press('Tab');
    const skip = await page.evaluate(() => {
      const e = document.activeElement, s = getComputedStyle(e);
      return { text: e.textContent, position: s.position, outline: s.outlineStyle };
    });
    check('guide: first Tab focuses a visible skip link', skip.text === 'Skip to content' &&
          skip.position === 'static' && skip.outline === 'solid', skip);
  }
  check(`${scheme} portal: no page or console errors`, errors.length === 0, errors);
  await context.close();
}

async function mobilePortal(browser, scheme) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme,
                                             isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  for (const guide of ['../index.html', '../guides/binary-matching.html', '../guides/orb-extraction.html',
                       '../guides/platform-compatibility.html']) {
    await page.goto(url(guide));
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pre: Array.from(document.querySelectorAll('pre')).every((p) => getComputedStyle(p).overflowX === 'auto'),
    }));
    check(`${scheme} mobile: ${guide} has no horizontal page overflow`, layout.overflow <= 0 && layout.pre, layout);
  }
  await context.close();
}

(async () => {
  const anchors = JSON.parse(fs.readFileSync(path.join(__dirname, '../../docs/gnatdoc-native-anchors.json')));
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const versions = {
    chromium: browser.version(),
    playwright: JSON.parse(fs.readFileSync(path.join(path.dirname(require.resolve(`${playwrightPath}/package.json`)), 'package.json'))).version,
    node: process.version,
  };
  try {
    for (const scheme of ['light', 'dark']) {
      await desktop(browser, scheme);
      await declarations(browser, scheme, anchors);
      await mobile(browser, scheme, anchors);
      await portal(browser, scheme, anchors);
      await mobilePortal(browser, scheme);
      if (fullSearch) {
        await documentationSearch(browser, scheme, false, anchors);
        await documentationSearch(browser, scheme, true, anchors);
      }
    }
    await bookmarks(browser);
    await declarationNavigation(browser, anchors);
    await noJavaScript(browser, anchors);
    if (fullSearch) await corruptedSearch(browser);
  } finally {
    await browser.close();
  }
  const failed = assertions.filter((a) => !a.pass);
  const report = { versions, url: base, passed: assertions.length - failed.length, failed: failed.length, assertions };
  if (process.env.BROWSER_REPORT) fs.writeFileSync(process.env.BROWSER_REPORT, JSON.stringify(report, null, 2) + '\n');
  for (const a of assertions) console.log(`${a.pass ? 'PASS' : 'FAIL'} ${a.name}${a.pass ? '' : ' ' + JSON.stringify(a.detail)}`);
  console.log(`Chromium ${versions.chromium}, Playwright ${versions.playwright}: ${report.passed}/${assertions.length} assertions passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
