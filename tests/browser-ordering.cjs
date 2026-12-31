const assert = require('node:assert/strict');
const key = 'the-public-files-progress-v1';
const first = '#/case/inventory-1192';
const signal = '#/case/nine-day-signal';

async function observe(browser,base,probe) {
  const local = await browser.newContext();
  try {
    const page = await local.newPage();
    page.setDefaultTimeout(9000);
    return await probe(page,String(base));
  } finally { await local.close(); }
}

async function consent(page,base) {
  await page.addInitScript(key => {
    localStorage.setItem(key,JSON.stringify({version:2,id:'first'}));
  },key);
  await page.goto(base+first);
  await page.getByRole('button',{name:'Review stored progress'}).waitFor();
  return page.evaluate(async key => {
    const review = document.querySelector('[data-review]');
    review.click();
    const dialog = document.querySelector('dialog');
    const confirm = dialog.querySelector('[value=replace]');
    const delivered = new Promise(resolve => dialog.addEventListener('close',resolve,{once:true}));
    confirm.form.requestSubmit(confirm);
    const alternate = JSON.stringify({version:2,id:'unconfirmed'});
    localStorage.setItem(key,alternate);
    review.click();
    await delivered;
    return {unconfirmedPreserved:localStorage.getItem(key) === alternate,stillReviewing:dialog.open};
  },key);
}

async function unrelatedStorage(page,base) {
  await page.goto(base+first);
  return page.evaluate(async key => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const event = new Promise(resolve => window.addEventListener('storage',resolve,{once:true}));
    frame.contentWindow.sessionStorage.setItem(key,'unrelated session state');
    const received = await event;
    const visible = !document.querySelector('#progress-notice').hidden;
    frame.remove();
    return {sessionEvent:received.storageArea === sessionStorage,unrelatedNotice:visible};
  },key);
}

async function hiddenAudio(page,base) {
  await page.addInitScript(() => {
    const Native = window.AudioContext;
    window.review = {contexts:[],tones:0};
    window.AudioContext = class extends Native {
      constructor(...args) {super(...args); review.contexts.push(this);}
      resume() {
        void super.resume();
        return new Promise(resolve => {
          review.release = resolve;
        });
      }
      createOscillator() { review.tones += 1; return super.createOscillator(); }
    };
  });
  await page.goto(base+signal);
  const panel = page.locator('[data-evidence]').first();
  await panel.locator('summary').click();
  await panel.getByRole('button',{name:'Play sonification'}).click();
  await panel.getByRole('button',{name:'Cancel sonification'}).waitFor();
  await page.waitForFunction(() => review.contexts[0].state === 'running');
  return panel.evaluate(async panel => {
    // Settle resume before the browser delivers the queued toggle.
    const closed = new Promise(resolve => panel.addEventListener('toggle',resolve,{once:true}));
    panel.open = false;
    review.release();
    await closed;
    return {tones:review.tones};
  });
}

async function keyboardRetry(page,base) {
  let deliveries = 0;
  await page.route(/\/assets\/tools-[^/]+\.js(?:\?|$)/,route => ++deliveries === 1 ? route.abort('failed') : route.continue());
  await page.goto(base+first);
  const panel = page.locator('[data-evidence]').first();
  const summary = panel.locator('summary');
  await summary.focus();
  await summary.press('Enter');
  const retry = panel.getByRole('button',{name:'Retry instrument'});
  await retry.focus();
  await retry.press('Enter');
  await panel.locator('.ledger-result').waitFor();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  return {deliveries,focus:await page.evaluate(() => document.activeElement.tagName)};
}

module.exports = async function browserOrdering(browser,base) {
  const consentCheck = await observe(browser,base,consent);
  assert.deepEqual(consentCheck,{unconfirmedPreserved:true,stillReviewing:true});
  const storageCheck = await observe(browser,base,unrelatedStorage);
  assert.deepEqual(storageCheck,{sessionEvent:true,unrelatedNotice:false});
  assert.deepEqual(await observe(browser,base,hiddenAudio),{tones:0});
  assert.deepEqual(await observe(browser,base,keyboardRetry),{deliveries:2,focus:'SUMMARY'});
};
