// Optional UI smoke test. Requires Playwright and Chrome, no network.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs/promises');

(async () => {
  const root = resolve(__dirname, '..'), out = join(root, '.qa');
  await fs.mkdir(out, {recursive:true});
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  const errors = [], external = [];
  try {
    const page = await browser.newPage({acceptDownloads:true, reducedMotion:'reduce', offline:true});
    page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()); });
    page.on('dialog', d => d.accept());
    const app = pathToFileURL(join(root,'LXZipReed.html')).href;
    const resize = async (width,height,dark=false) => {
      await page.setViewportSize({width,height});
      await page.emulateMedia({colorScheme:dark ? 'dark':'light'});
    };
    const capture = async name => {
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.ok(fits,'overflow: '+name);
      await page.screenshot({path:join(out,name+'.png'), fullPage:true});
    };
    await page.goto(app);
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    await page.click('#zh');
    const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(n => n.id));
    assert.equal(new Set(ids).size, ids.length, 'element IDs must be unique');
    for (const [w,h] of [[375,812],[768,1024],[1024,768],[1440,900]]) {
      await resize(w,h,w===768);
      await capture('home-'+w);
    }
    await page.locator('#demo').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#rows .row');
    assert.equal(await page.locator('[data-bad]').count(), 2);
    assert.ok(await page.isDisabled('#save'));
    await page.check('#filter');
    assert.equal(await page.locator('.row').count(), 2);
    await page.click('#fix');
    assert.ok(await page.isEnabled('#save'));
    await page.click('#undo');
    assert.ok(await page.isDisabled('#save'));
    await page.click('#en');
    assert.match(await page.innerText('#status'), /unresolved/);
    for (const [w,h] of [[375,812],[812,375],[768,1024],[1024,768],[1440,900]]) {
      await resize(w,h,w===375 || w===1024);
      await capture('review-'+w);
    }
    await resize(375,812);
    await page.addStyleTag({content:'html{font-size:200%}'});
    await capture('large-text');
    await page.goto(app+'?reload');
    await page.click('#zh');
    await page.setInputFiles('#file',{name:'bad.zip',mimeType:'application/zip',buffer:Buffer.from('invalid')});
    await page.waitForSelector('#alert:not([hidden])');
    assert.match(await page.innerText('#alert'),/无法读取/);
    await page.setInputFiles('#file',join(root,'examples/mixed-names.zip'));
    await page.waitForSelector('#editor:not([hidden])');
    assert.equal(await page.locator('[data-bad]').count(),4);
    assert.ok(await page.isDisabled('#fix'));
    await page.selectOption('.row[data-index="1"] select','shift_jis');
    await page.selectOption('#batch','gb18030');
    assert.equal(await page.inputValue('.row[data-index="0"] input'),'资料/地质报告.txt');
    assert.equal(await page.inputValue('.row[data-index="1"] input'),'旅行記.txt');
    await page.click('#fix');
    const editor = '.row[data-index="1"] input';
    await page.fill(editor,'../bad.txt');
    assert.ok(await page.isDisabled('#save'));
    await page.click('#undo');
    await page.fill(editor,'资料/地质报告.txt');
    assert.equal(await page.locator('[data-bad]').count(),2);
    await page.click('#undo');
    assert.equal(await page.inputValue(editor),'旅行記.txt');
    assert.ok(await page.isEnabled('#save'));
    for (const [button,filename] of [['#save','fixed.zip'],['#report','map.json']]) {
      const got = page.waitForEvent('download');
      await page.click(button);
      const download = await got;
      await download.saveAs(join(out,filename));
    }
    const map = JSON.parse(await fs.readFile(join(out,'map.json'),'utf8'));
    assert.equal(map.length,5);
    assert.deepEqual(map.map(m=>m.name),['资料/地质报告.txt','旅行記.txt','Photos/2026_12.txt','photos (2)/_aux.txt','说明.txt']);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log('Offline browser flow passed. Five entries saved, zero external requests.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
