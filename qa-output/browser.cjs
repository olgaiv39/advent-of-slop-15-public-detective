const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const subpath = '/advent-of-slop-15-public-detective/';
const base = process.env.LIVE_URL || 'http://127.0.0.1:4173' + subpath;
const cases = [
  ['inventory-1192',1], ['the-palace',2], ['nine-day-signal',1],
  ['hidden-painting',1], ['underground-museum',2],
];
const sizes = [[1440,900],[1280,800],[768,1024],[390,844],[375,667]];
const errors = [];

async function layout(page) {
  const size = await page.evaluate(() => ({
    actual: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    missing: Array.from(document.images).filter(image => image.complete && image.naturalWidth === 0).map(image => image.src),
  }));
  assert.ok(size.actual <= size.viewport, 'Horizontal overflow: ' + JSON.stringify(size));
  assert.deepEqual(size.missing,[], 'Broken images');
}

async function setup(browser, width, height) {
  const context = await browser.newContext({viewport:{width,height}, hasTouch:width < 700, isMobile:width < 500, reducedMotion:'reduce'});
  await context.addInitScript(() => {
    window.audioStarts = 0;
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor(...args) {super(...args); window.audioStarts++;}
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.setDefaultNavigationTimeout(12000);
  page.on('pageerror',error => errors.push(error.message));
  page.on('console',message => {if (message.type() === 'error') errors.push(message.text());});
  page.on('response',response => {if (response.status() >= 400 && response.url().startsWith(base)) errors.push(String(response.status()) + ' ' + response.url());});
  return {context,page};
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,args:['--no-sandbox']});
  try {
    if (process.env.LIVE_URL) {
      const {page} = await setup(browser,1440,900);
      const response = await page.goto(base + '#/case/inventory-1192');
      assert.equal(response.status(),200);
      await page.getByText('The four entries',{exact:true}).click();
      await page.getByRole('button',{name:'1192/2',exact:true}).click();
      assert.match(await page.locator('.ledger-result').innerText(),/1192\/2/);
      await page.locator('input[name=hypothesis]').nth(1).check();
      await page.getByRole('button',{name:'Submit verdict'}).click();
      await page.getByRole('heading',{name:'Documented finding'}).waitFor();
      assert.deepEqual(errors,[]);
      console.log('Live HTTPS 200, Day 15 case, interactive ledger and supported verdict verified.');
      return;
    }
    await fs.mkdir('qa-output',{recursive:true});
    await Promise.all(sizes.map(async ([width,height]) => {
      const {page,context} = await setup(browser,width,height);
      const response = await page.goto(base);
      assert.equal(response.status(),200);
      await page.locator('h1').waitFor();
      await page.locator('.featured img').evaluate(image => image.decode());
      assert.equal(await page.locator('advent-badge').getAttribute('day'),'15');
      assert.equal(await page.locator('advent-badge').getAttribute('name'),'Public detective');
      assert.ok(await page.locator('advent-badge').getByRole('navigation').isVisible());
      await page.locator('advent-badge').getByRole('button',{name:'Share'}).click();
      assert.ok(await page.locator('advent-badge').getByRole('link',{name:'Bluesky'}).isVisible());
      await page.keyboard.press('Escape');
      assert.ok(!(await page.locator('advent-badge').getByRole('link',{name:'Bluesky'}).isVisible()));
      await layout(page);
      if (width === 1440 || width === 390) {
        await page.locator('.case-card img').evaluateAll(images => images.forEach(image => {image.loading = 'eager';}));
        await page.waitForFunction(() => Array.from(document.querySelectorAll('.case-card img')).every(image => image.complete && image.naturalWidth > 0));
        await page.evaluate(() => {const a = document.activeElement; (a?.shadowRoot?.activeElement ?? a)?.blur();});
        await page.screenshot({path:width === 1440 ? 'qa-output/desktop.jpg' : 'qa-output/mobile.jpg',type:'jpeg',quality:81,animations:'disabled'});
      }
      for (const [slug,answer] of cases) {
        console.log(width + '×' + height + ' opening ' + slug);
        await page.goto(base + '#/case/' + slug);
        await page.waitForFunction(() => document.querySelector('.dossier') !== null);
        await page.locator('.evidence').first().waitFor();
        for (const item of await page.locator('.evidence').all()) {
          if (await item.getAttribute('open') === null) {
            const summary = item.locator('summary');
            if (width < 700) await summary.tap();
            else await summary.click();
          }
          const tool = item.locator('[data-tool]');
          if (await tool.count()) {
            await tool.locator('> *').first().waitFor();
            await tool.locator('img').evaluateAll(images => images.forEach(image => {image.loading = 'eager';}));
            for (const range of await tool.locator('input[type=range]').all()) {
              await range.focus();
              await page.keyboard.press('End');
              assert.ok((await range.getAttribute('aria-valuetext')).length > 0);
            }
            for (const button of await tool.locator('.pickers button').all()) {
              if (await button.isVisible()) await button.click();
            }
            if (await tool.locator('select').count()) {
              for (const [idx,select] of (await tool.locator('select').all()).entries()) await select.selectOption(idx === 2 ? 'wales' : 'aldwych');
              await tool.getByRole('button',{name:'Check destinations'}).click();
              assert.equal(await tool.getByText('Supported.',{exact:true}).count(),3);
            }
          }
        }
        assert.match(await page.locator('#seen-count').innerText(),/4 \/ 4/i);
        await layout(page);
        assert.equal(await page.evaluate(() => window.audioStarts),0);
        if (width === 1440 && slug === 'nine-day-signal') {
          await page.getByRole('button',{name:'Play sonification'}).click();
          await page.getByRole('button',{name:'Stop sonification'}).click();
          assert.equal(await page.evaluate(() => window.audioStarts),1);
        }
        for (const [idx,radio] of (await page.locator('input[name=hypothesis]').all()).entries()) {
          if (idx === answer) continue;
          await radio.check();
          await page.getByRole('button',{name:'Submit verdict'}).click();
          assert.ok(await page.locator('.feedback[data-correct=false]').isVisible());
        }
        await page.locator('input[name=hypothesis]').nth(answer).check();
        await page.getByRole('button',{name:'Submit verdict'}).click();
        await page.getByRole('heading',{name:'Documented finding'}).waitFor();
        await page.reload();
        await page.getByRole('heading',{name:'Documented finding'}).waitFor();
        assert.match(await page.locator('#seen-count').innerText(),/4 \/ 4/i);
      }
      await page.getByRole('link',{name:'Read the closing report'}).count().then(async count => {
        if (count) await page.getByRole('link',{name:'Read the closing report'}).click();
        else await page.locator('.archive-status').click();
      });
      await page.getByRole('heading',{name:'Archive complete.'}).waitFor();
      await page.goBack();
      await page.getByRole('heading',{name:'The Underground Museum'}).waitFor();
      await page.goForward();
      await page.getByRole('heading',{name:'Archive complete.'}).waitFor();
      await page.getByRole('button',{name:'Reset progress'}).click();
      await page.getByRole('dialog').getByRole('button',{name:'Reset progress'}).click();
      await page.getByRole('heading',{name:'The Public Files.'}).waitFor();
      assert.match(await page.locator('.archive-status').innerText(),/0 \/ 5/);
      if (width === 1440) {
        await page.goto(base + '?keyboard=skip#/');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()),'Skip to content');
        await page.keyboard.press('Enter');
        assert.equal(await page.locator(':focus').getAttribute('id'),'content');
        await page.getByRole('link',{name:'Sources',exact:true}).click();
        await page.getByRole('heading',{name:'Sources & methodology',exact:true}).waitFor();
        assert.ok(await page.locator('.bibliography a[href^="https://"]').count() >= 20);
        await layout(page);
      }
      console.log(width + '×' + height + ': five cases, evidence, instruments, verdicts, reload, history, completion and reset passed.');
      await context.close();
    }));
    const {page} = await setup(browser,1200,630);
    await page.goto(base);
    await page.locator('.featured img').evaluate(image => image.decode());
    await page.screenshot({path:'public/preview.png',animations:'disabled'});
    assert.deepEqual(errors,[]);
    console.log('Browser QA complete with no runtime errors.');
  } finally {await browser.close();}
}
run().catch(error => {console.error(error);process.exitCode = 1;});
