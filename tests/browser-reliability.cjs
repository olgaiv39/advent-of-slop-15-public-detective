const assert = require('node:assert/strict');
const contract = require('./authored-contract.json');
const ids = Object.keys(contract);
const key = 'the-public-files-progress-v1';
const caseUrl = (base,id) => new URL('#/case/'+id,base).href;
const panel = (page,index = 0) => page.locator('[data-evidence]').nth(index);

async function inspect(page,index = 0,touch = false) {
  const item = panel(page,index);
  const summary = item.locator('summary');
  if (await item.getAttribute('open') === null) await (touch ? summary.tap() : summary.click());
  await item.getByText('Inspected',{exact:true}).waitFor();
  return item;
}

async function submit(page, choice, correct) {
  await page.locator('input[name=hypothesis]').nth(choice).check();
  await page.getByRole('button',{name:'Submit verdict'}).click();
  const result = page.locator(`.feedback[data-correct=${correct}]`);
  await result.waitFor();
  return result.innerText();
}

async function spectrum(page,tool) {
  assert.match(await tool.locator('[data-signal-label]').textContent(),/synthetic data/);
  const modes = tool.getByRole('group',{name:'Signal views',exact:true});
  await modes.getByRole('button',{name:'Model spectrum'}).click();
  const scale = tool.getByRole('group',{name:'Spectrum scale'});
  const fixed = scale.getByRole('button',{name:'Fixed scale'});
  assert.equal(await fixed.getAttribute('aria-pressed'),'true');
  const path = tool.locator('.plot');
  const plottedPeak = async () => {
    const coords = [...(await path.getAttribute('d')).matchAll(/[ML][\d.]+ ([\d.]+)/g)];
    assert.equal(coords.length,140);
    return (154-Math.min(...coords.map(point => Number(point[1]))))/105;
  };
  const day = tool.locator('[data-window] input');
  await day.press('Home');
  const dayZero = await plottedPeak();
  assert(dayZero > 0.99);
  await day.press('End');
  const dayNine = await plottedPeak();
  assert(Math.abs(dayNine/dayZero - 0.023517745856009107) < 0.0006);
  await scale.getByRole('button',{name:'Normalized'}).click();
  assert.equal(await plottedPeak(),1);
  const description = tool.getByText(/removes amplitude differences between days/);
  assert(await description.isVisible());
  assert(await description.evaluate(p => parseFloat(getComputedStyle(p).fontSize) >= 11 &&
    p.scrollWidth <= p.clientWidth + 1));
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+2));
  await fixed.click();
  assert.equal(await plottedPeak(),dayNine);
  await modes.getByRole('button',{name:'Recorded excerpt'}).click();
  assert.match(await tool.locator('[data-signal-label]').textContent(),/recorded data/);
  assert.equal(await scale.isVisible(),false);
  assert.equal((await path.getAttribute('d')).match(/[ML]/g).length,301);
  await modes.getByRole('button',{name:'Model waveform'}).click();
}

async function archiveJourney(page,base,touch) {
  await page.goto(new URL('#/complete',base).href);
  await page.locator('#front-title').waitFor();
  for (const [number,id] of ids.entries()) {
    await page.goto(caseUrl(base,id));
    await page.locator('.case-hero h1').waitFor();
    const row = contract[id];
    const wrong = (row.answer+1)%3;
    assert((await submit(page,wrong,false)).includes(row.feedback[wrong]));
    assert((await submit(page,row.answer,true)).includes(row.feedback[row.answer]));
    assert.match(await page.locator('.archive-status').innerText(),new RegExp(`^${number+1} / 5`));
    assert.equal(await page.locator('.archive-status').getAttribute('href'),number === 4 ? '#/complete' : '#/');
    for (const [index,[title,kind]] of row.evidence.entries()) {
      const alreadyOpen = panel(page,index);
      if (await alreadyOpen.getAttribute('open') !== null) {
        const summary = alreadyOpen.locator('summary');
        await (touch ? summary.tap() : summary.click());
      }
      const item = await inspect(page,index,touch);
      assert.equal(await item.locator('.evidence-title').innerText(),title);
      if (!kind) continue;
      const tool = item.locator(`[data-tool="${kind}"]`);
      await tool.locator(':scope > *').first().waitFor();
      if (kind === 'signal') await spectrum(page,tool);
      if (kind === 'palace') {
        await tool.getByRole('button',{name:'After · 74°'}).click();
        const slider = tool.getByRole('slider');
        await slider.press('ArrowLeft');
        assert.equal(await tool.getByRole('button',{name:'After · 74°'}).getAttribute('aria-pressed'),'false');
        assert.equal(await tool.locator('#palace-model').getAttribute('transform'),'translate(238 135) rotate(1)');
      }
    }
    await page.waitForFunction(({key,id}) => JSON.parse(localStorage.getItem(key))?.work[id]?.last === 3,{key,id});
    await page.reload();
    await page.getByRole('heading',{name:'Documented finding'}).waitFor();
    assert.equal(await panel(page,3).getAttribute('open'),'');
    assert.equal(await page.locator('#seen-count').textContent(),'4 / 4 inspected');
  }
  await page.locator('.archive-status').click();
  await page.getByRole('heading',{name:'Archive complete.'}).waitFor();
  assert.equal(await page.locator('.closing-list a').count(),5);
  await page.locator('.closing-list a').first().click();
  assert.match(await page.locator('.archive-status').innerText(),/^5 \/ 5/);
  await page.getByRole('heading',{name:'Documented finding'}).waitFor();
  await page.goto(new URL('#/not-a-case',base).href);
  await page.locator('#front-title').waitFor();
}

async function scoped(browser, run) {
  const context = await browser.newContext();
  try {
    return await run(context);
  } finally {
    await context.close();
  }
}

async function storageFaults(browser,base) {
  await scoped(browser,async context => {
    await context.addInitScript(({key,first}) => {
      const get = Storage.prototype.getItem;
      const set = Storage.prototype.setItem;
      set.call(localStorage,key,JSON.stringify({work:{[first]:{seen:[1],solved:true,last:1}}}));
      let blockedRead = true;
      Storage.prototype.getItem = function(name) {
        if (name === key && blockedRead) { blockedRead = false; throw Error('controlled read denial'); }
        return get.call(this,name);
      };
      Storage.prototype.setItem = function(name,value) {
        if (name === key && window.reviewDenyWrite) throw Error('controlled write denial');
        return set.call(this,name,value);
      };
    },{key,first:ids[0]});
    const page = await context.newPage();
    await page.goto(caseUrl(base,ids[0]));
    await page.getByRole('status').filter({hasText:'could not be read'}).waitFor();
    await inspect(page,0);
    const raw = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
    assert.deepEqual((await raw()).work[ids[0]].seen,[1]);
    await page.getByRole('button',{name:'Review stored progress'}).click();
    await page.getByRole('button',{name:'Load stored progress'}).click();
    await page.getByRole('heading',{name:'Documented finding'}).waitFor();
    await page.evaluate(() => {window.reviewDenyWrite=true;});
    await page.goto(caseUrl(base,ids[1]));
    await page.getByRole('status').filter({hasText:'could not be saved'}).waitFor();
    await inspect(page,2);
    assert.equal((await raw()).work[ids[1]],undefined);
    await page.evaluate(() => {window.reviewDenyWrite=false;});
    await page.getByRole('button',{name:'Retry saving'}).click();
    await page.locator('#progress-notice').waitFor({state:'hidden'});
    assert.deepEqual((await raw()).work[ids[1]].seen,[2]);
  });
}

async function crossTab(browser,base) {
  await scoped(browser,async context => {
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto(caseUrl(base,ids[0]));
    await b.goto(caseUrl(base,ids[0]));
    const bytes = () => a.evaluate(key => localStorage.getItem(key),key);
    const notice = page => page.getByRole('status').filter({hasText:'Stored progress changed'});
    const review = page => page.getByRole('button',{name:'Review stored progress'}).click();
    await inspect(a,0);
    await notice(b).waitFor();
    await b.goto(caseUrl(base,ids[1]));
    await inspect(b,2);
    assert.deepEqual(JSON.parse(await bytes()).work[ids[0]].seen,[0]);
    assert.equal(JSON.parse(await bytes()).work[ids[1]],undefined);
    await review(b);
    await inspect(a,1);
    const newer = await bytes();
    await b.getByRole('button',{name:'Replace stored progress'}).click();
    await notice(b).waitFor();
    assert.equal(await bytes(),newer,'consent applies only to the reviewed record');
    assert.equal(await b.locator('#seen-count').textContent(),'1 / 4 inspected');
    await review(b);
    await b.getByRole('button',{name:'Replace stored progress'}).click();
    await b.locator('#progress-notice').waitFor({state:'hidden'});
    assert.deepEqual(JSON.parse(await bytes()).work[ids[1]].seen,[2]);
    await a.evaluate(key => localStorage.removeItem(key),key);
    await notice(b).waitFor();
    await inspect(b,3);
    assert.equal(await bytes(),null,'a stale tab must not resurrect deletion');
    await review(b);
    await b.getByRole('button',{name:'Load stored progress'}).click();
    await b.locator('#progress-notice').waitFor({state:'hidden'});
    assert.equal(await b.locator('#seen-count').textContent(),'0 / 4 inspected');
  });
}

async function toolRetry(browser,base) {
  await scoped(browser,async context => {
    const page = await context.newPage();
    const deliveries = [];
    const errors = [];
    await page.route(/\/assets\/tools-[^/]+\.js(?:\?|$)/,route => {
      const address = route.request().url();
      deliveries.push(address);
      return deliveries.length === 1 ? route.abort('failed') : route.continue();
    });
    page.on('pageerror',error => errors.push(error.message));
    await page.goto(caseUrl(base,ids[0]));
    const item = await inspect(page);
    await item.getByRole('status').filter({hasText:'instrument could not load'}).waitFor();
    const retry = item.getByRole('button',{name:'Retry instrument'});
    const priorButton = await retry.elementHandle();
    await retry.click();
    await page.waitForFunction(button => !button.isConnected,priorButton);
    assert.equal(await item.locator('.ledger-result').count(),1,'the retry must mount the recovered tool');
    await item.locator('summary').click();
    await inspect(page);
    assert.equal(await item.locator('.ledger-result').count(),1);
    assert.equal(deliveries.length,2);
    assert.notEqual(deliveries[0],deliveries[1]);
    assert.deepEqual(errors,[]);
  });
}

async function audioOwnership(browser,base) {
  return scoped(browser,async context => {
    await context.addInitScript(() => {
      const Native = window.AudioContext;
      const contexts = window.reviewAudio = [];
      window.AudioContext = class extends Native {
        constructor(...args) {
          super(...args);
          this.probe = {context:this};
          contexts.push(this.probe);
        }
        resume() {
          if (contexts.length === 1) return new Promise((_,reject) => {this.probe.reject=reject;});
          return super.resume();
        }
        createGain() {
          const gain = super.createGain();
          const ramp = gain.gain.linearRampToValueAtTime.bind(gain.gain);
          const target = gain.gain.setTargetAtTime.bind(gain.gain);
          gain.gain.linearRampToValueAtTime = (...args) => {this.probe.ramp=args;return ramp(...args);};
          gain.gain.setTargetAtTime = (...args) => {this.probe.target=args;return target(...args);};
          return gain;
        }
        createOscillator() {
          const tone = super.createOscillator();
          this.probe.tone = tone;
          this.probe.stops = [];
          const stop = tone.stop.bind(tone);
          tone.stop = (...args) => {this.probe.stops.push(args);return stop(...args);};
          return tone;
        }
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await page.goto(caseUrl(base,ids[2]));
    const item = await inspect(page);
    const play = item.getByRole('button',{name:'Play sonification'});
    await play.waitFor();
    assert.equal(await page.evaluate(() => reviewAudio.length),0);
    const day = item.locator('[data-window] input');
    await day.press('End');
    await play.click();
    await item.getByRole('button',{name:'Cancel sonification'}).click();
    await play.click();
    await item.getByText('Playing a synthesized transposition').waitFor();
    const measured = await page.evaluate(() => {
      const probe = reviewAudio[1];
      reviewAudio[0].reject(Error('obsolete resume rejection'));
      return {hz:probe.tone.frequency.value,ramp:probe.ramp,target:probe.target};
    });
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await page.evaluate(() => reviewAudio[1].context.state),'running');
    assert(Math.abs(measured.hz-178.25792) < 0.00002);
    assert(Math.abs(measured.ramp[0]-0.0012934760220805008) < 1e-14);
    assert(Math.abs(measured.target[1]-measured.ramp[1]-2.82) < 1e-9);
    assert.equal(measured.target[2],0.15);
    await item.locator('summary').click();
    await page.waitForFunction(() => reviewAudio[1].context.state === 'closed');
    await inspect(page);
    await play.click();
    await item.getByText('Playing a synthesized transposition').waitFor();
    await page.evaluate(() => {
      const probe = reviewAudio[2];
      // Capture cleanup in the same event, after the application's route handler.
      probe.routeExit = new Promise(resolve => {
        window.addEventListener('hashchange', event => resolve({
          destination:event.newURL,
          stopped:probe.stops.some(args => args.length === 0),
        }), {once:true});
      });
    });
    await page.getByRole('link',{name:'Sources',exact:true}).click();
    const {destination,stopped} = await page.evaluate(() => reviewAudio[2].routeExit);
    assert.equal(destination,new URL('#/sources',base).href);
    assert(stopped,'leaving the investigation must stop the oscillator immediately');
    await page.waitForFunction(() => reviewAudio[2].context.state === 'closed');
    assert.deepEqual(errors,[]);
    return measured;
  });
}

module.exports = {archiveJourney,spectrum,storageFaults,crossTab,toolRetry,audioOwnership};
