const reliability = require('../tests/browser-reliability.cjs');

module.exports = async ({page,assert,base,touch})=>{
  await page.locator('nav[aria-label="Archive"] a[href="#/sources"]').click();
  await page.getByRole('heading',{name:'Sources & methodology'}).waitFor();
  await page.getByRole('link',{name:'The Public Files home'}).click();
  await page.locator('#front-title').waitFor();
  const file=page.locator('a[href^="#/case/"]').first();
  const destination=await file.getAttribute('href');
  await file.click();
  assert.ok(page.url().endsWith(destination));
  const evidence=page.locator('[data-evidence]').last();
  await evidence.locator('summary').click();
  assert.equal(await evidence.getAttribute('open'),'');
  await evidence.getByText('Inspected',{exact:true}).waitFor();
  await page.reload();
  await evidence.waitFor();
  assert.equal(await evidence.getAttribute('open'),'');
  await reliability.archiveJourney(page,base,touch);
  if (!touch) {
    const browser = page.context().browser();
    await reliability.storageFaults(browser,base);
    await reliability.crossTab(browser,base);
    await reliability.toolRetry(browser,base);
    await reliability.audioOwnership(browser,base);
    await require('../tests/browser-ordering.cjs')(browser,base);
  }
};
