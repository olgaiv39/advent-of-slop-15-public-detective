const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

const live = 'https://olgaiv39.github.io/advent-of-slop-15-public-detective/';
const otherCases = [
  ['the-palace', 'A Palace Out of Place'],
  ['nine-day-signal', 'The Nine-Day Signal'],
  ['hidden-painting', 'The Wall Behind Her'],
  ['underground-museum', 'The Underground Museum'],
];

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,args:['--no-sandbox']});
  try {
    const context = await browser.newContext({
      viewport:{width:1440,height:1200},
      reducedMotion:'reduce',
      permissions:['clipboard-read','clipboard-write'],
    });
    const page = await context.newPage();
    page.setDefaultTimeout(11000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    page.on('response',response=>{if(response.url().startsWith(live) && response.status()>=400)errors.push(response.status()+' '+response.url());});

    const home = await page.goto(live);
    assert.equal(home.status(),200);
    assert.equal(page.url(),live);
    await page.getByRole('heading',{name:'The Public Files.'}).waitFor();
    assert.equal(new URL(await page.locator('script[type=module][src]').getAttribute('src'),live).pathname.split('/').pop(),
      process.env.PUBLISHED_ENTRY);
    console.log('Live HTTPS 200 with the entry bundle published from '+process.env.RELEASE_SHA);

    const imageURL = await page.locator('meta[property="og:image"]').getAttribute('content');
    assert.equal(imageURL,live+'preview.png');
    assert.equal(await page.locator('meta[property="og:image:width"]').getAttribute('content'),'1200');
    assert.equal(await page.locator('meta[property="og:image:height"]').getAttribute('content'),'630');
    const og = await context.request.get(imageURL);
    assert.equal(og.status(),200);
    assert.match(og.headers()['content-type'],/^image\/png(?:$|;)/);
    const png = await og.body();
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.subarray(12,16).toString(),'IHDR');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,630]);
    const gitBlob = createHash('sha1').update('blob '+png.byteLength+'\0').update(png).digest('hex');
    assert.equal(gitBlob,process.env.EXPECTED_PREVIEW_BLOB);
    assert.deepEqual(await page.evaluate(async url=>{
      const response=await fetch(url);
      const image=await createImageBitmap(await response.blob());
      const size=[image.width,image.height];
      image.close();
      return size;
    },imageURL),[1200,630]);
    console.log('Open Graph URL serves a decodable 1200 × 630 PNG matching main.');

    const badge = page.locator('advent-badge');
    assert.deepEqual(await badge.evaluate(node=>[node.getAttribute('day'),node.getAttribute('name')]),['15','Public detective']);
    assert.ok(await badge.getByRole('navigation').isVisible());
    const dayLink=badge.locator('a[href="https://advent-of-slop.quesma.com/day/15/"]');
    assert.ok(await dayLink.first().isVisible());
    const share=badge.getByRole('button',{name:'Share',exact:true});
    await share.click();
    assert.equal(await share.getAttribute('aria-expanded'),'true');
    const shareLink = new URL(await badge.getByRole('link',{name:'LinkedIn'}).getAttribute('href'));
    assert.equal(shareLink.hostname,'www.linkedin.com');
    assert.equal(shareLink.searchParams.get('url'),live);
    assert.ok(await badge.getByRole('link',{name:'Bluesky'}).isVisible());
    await badge.getByRole('button',{name:'Copy link',exact:true}).click();
    await badge.getByRole('button',{name:'Link copied',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),live);
    await page.keyboard.press('Escape');
    assert.equal(await share.getAttribute('aria-expanded'),'false');
    console.log('Day 15 badge target, Share menu, LinkedIn URL, clipboard and Escape verified.');

    const inventory = live+'#/case/inventory-1192';
    await page.goto(inventory);
    await page.getByRole('heading',{name:'Inventory No. 1192',exact:true}).waitFor();
    const evidence = page.locator('details.evidence').filter({hasText:'The four entries'});
    await evidence.locator('summary').click();
    const marks = [1,2,3,4,2];
    for(const entry of marks){
      const name='1192/'+entry;
      const button=evidence.getByRole('button',{name,exact:true});
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.match(await evidence.locator('.ledger-result').innerText(),
        entry===1||entry===4?new RegExp(name+' · Listed as a wartime loss'):new RegExp(name+' · Annotated as recovered after the war'));
    }
    assert.match(await page.locator('#seen-count').innerText(),/1 \/ 4 inspected/i);
    assert.equal(await page.locator('#verdict-result').innerText(),'');
    await page.locator('.case-hero img').evaluate(image=>image.decode());
    await page.evaluate(async()=>{
      await document.fonts.ready;
      document.activeElement?.blur();
      window.scrollTo(0,0);
    });
    const evidenceBox=await evidence.boundingBox();
    const description=await page.locator('.aside-context').boundingBox();
    const verdictBox=await page.locator('.verdict').boundingBox();
    const height=Math.ceil(Math.max(evidenceBox.y+evidenceBox.height,description.y+description.height)+5);
    assert.ok(height<verdictBox.y && height<=1200,'Crop must fit the open ledger without the verdict: '+height);
    const file=process.env.RUNNER_TEMP+'/public-files-release/inventory-1192-ledger.png';
    await fs.mkdir(process.env.RUNNER_TEMP+'/public-files-release',{recursive:true});
    await page.screenshot({path:file,clip:{x:0,y:0,width:1440,height},animations:'disabled',caret:'hide'});
    console.log('Captured original desktop pixels from '+page.url()+' (1440 × '+height+'), ledger open and verdict outside frame.');

    for(const panel of await page.locator('details.evidence').all()){
      if(await panel.getAttribute('open')===null) await panel.locator('summary').click();
    }
    await page.locator('#seen-count').filter({hasText:/4 \/ 4 inspected/i}).waitFor();
    assert.match(await page.locator('#seen-count').innerText(),/4 \/ 4 inspected/i);
    await page.getByRole('radio',{name:'A museum impression was identified. The public release leaves its suffix open.'}).check();
    await page.getByRole('button',{name:'Submit verdict'}).click();
    await page.getByText('Verdict supported.',{exact:true}).waitFor();
    await page.getByRole('heading',{name:'Documented finding'}).waitFor();
    assert.match(await page.locator('.resolution').innerText(),/leave the recovered suffix/);
    await page.reload();
    await page.getByRole('heading',{name:'Documented finding'}).waitFor();
    assert.match(await page.locator('.archive-status').innerText(),/1 \/ 5/);
    console.log('Inventory No. 1192 resolved with the supported provenance verdict; exact suffix remains open. Reload preserved progress.');

    for(const [slug,title] of otherCases){
      await page.goto(live+'#/case/'+slug);
      await page.getByRole('heading',{name:title,exact:true}).waitFor();
      assert.equal(await page.locator('details.evidence').count(),4);
      await page.locator('.case-hero img').evaluate(image=>image.decode());
      console.log('Opened: '+title);
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
