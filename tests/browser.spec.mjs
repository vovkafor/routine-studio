import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {server} from '../tools/serve.mjs';

async function visit(action,viewport) {
  const http = server();
  await new Promise((resolve,reject) => http.listen(0,'127.0.0.1',resolve).once('error',reject));
  let browser;
  try {
    browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
    const page = await browser.newPage({viewport});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await page.goto('http://127.0.0.1:'+http.address().port+'/');
    await action(page);
    assert.deepEqual(errors,[]);
  } finally {
    await browser?.close();
    await new Promise((resolve,reject) => http.close(error => error?reject(error):resolve()));
  }
}

test('sample evidence, dry run scenarios and report export work in the browser', async () => {
  await visit(async page => {
    const writes = [];
    page.on('request', request => {
      if (!['GET','HEAD'].includes(request.method())) writes.push(request.url());
    });
    await page.getByRole('button',{name:'Load sample recordings'}).click();
    assert.equal(await page.locator('#trace-count').textContent(),'5');
    await page.getByRole('link',{name:'REC-01 · 1',exact:true}).click();
    assert.equal(await page.locator('#REC-01-action-0').evaluate(element => element.closest('details').open),true);
    if (process.env.SCREEN_DIR) await page.screenshot({path:process.env.SCREEN_DIR+'/discovery.png',fullPage:true,animations:'disabled'});
    await page.getByRole('button',{name:'Open dry run'}).click();
    await page.getByRole('button',{name:'Run preview'}).click();
    assert.match(await page.locator('#result pre').textContent(),/"category": "Billing"/);
    assert.match(await page.locator('#result').textContent(),/Applied changes: 0/);
    if (process.env.SCREEN_DIR) await page.screenshot({path:process.env.SCREEN_DIR+'/dry-run.png',fullPage:true,animations:'disabled'});
    await page.locator('#scenario').selectOption('6');
    assert.equal(await page.locator('#result h3').count(),0);
    await page.getByRole('button',{name:'Run preview'}).click();
    assert.match(await page.locator('#result').textContent(),/Who requested this\?/);
    assert.equal(await page.locator('#result pre').count(),0);
    const downloadEvent = page.waitForEvent('download');
    await page.getByRole('button',{name:'Download audit report'}).click();
    const download = await downloadEvent;
    const audit = JSON.parse(await readFile(await download.path(),'utf8'));
    assert.equal(audit.run.status,'needs_input');
    assert.equal(audit.run.applied,false);
    assert.equal(audit.analysis.plan.support,4);
    assert.deepEqual(writes,[]);
  });
});

test('manually recorded actions compile after three distinct requests on a phone viewport', async () => {
  await visit(async page => {
    assert.equal(await page.locator('#run').isDisabled(),true);
    for (const index of [0,1,2]) {
      await page.getByRole('button',{name:'Record actions',exact:true}).click();
      await page.locator('#record-ticket').selectOption(String(index));
      await page.getByRole('button',{name:'Start recording'}).click();
      for (const name of ['Open request','Copy title','Copy requester']) {
        await page.getByRole('button',{name,exact:true}).click();
      }
      await page.locator('#category').selectOption({label:index<2?'Billing':'Access'});
      await page.getByRole('button',{name:'Assign category'}).click();
      await page.getByRole('button',{name:'Prepare draft'}).click();
      await page.getByRole('button',{name:'Save recording'}).click();
      assert.equal(await page.locator('#run').isDisabled(),index<2);
    }
    assert.equal(await page.locator('#trace-count').textContent(),'3');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    if (process.env.SCREEN_DIR) await page.screenshot({path:process.env.SCREEN_DIR+'/mobile.png',fullPage:true,animations:'disabled'});
    await page.getByRole('tab',{name:'Discovery'}).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getByRole('tab',{name:'Dry run'}).getAttribute('aria-selected'),'true');
    await page.getByRole('button',{name:'Run preview'}).click();
    assert.match(await page.locator('#result pre').textContent(),/Billing/);
  },{width:390,height:844});
});
