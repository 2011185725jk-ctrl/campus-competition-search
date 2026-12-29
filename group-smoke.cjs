/* Playwright. Confine requests to local site files even for the sharing checks. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/',base=site+'group/';
const topics=['vision','survey','venture','model','design'];
const test=process.env.GROUP_SHOTS;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
 const errs=[],outside=[];
 try{
 for(const w of [1200,390,320,720]){
  const page=await browser.newPage({viewport:{width:w,height:930}});
  await page.route('**/*',r=>{
   const url=r.request().url().split(/[?#]/)[0];
   if(!url.startsWith(site)){outside.push(url);return r.abort()}
   const file=url.slice(site.length)+(url.endsWith('/')?'index.html':'');
   if(!['group/index.html','style.css','journal.css','group.css','group.js','experience.css','experience.js','drill-card.js','vendor/qrcode-1.4.4.js','mark.svg'].includes(file)){
     outside.push(file);return r.abort()
   }
   return r.fulfill({path:path.join(__dirname,'docs',file)});
  });
  page.on('pageerror',e=>errs.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,120))});
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
    if(window.clipUnavailable)throw new Error('test copy fallback');
    window.lastCopy=text;
  }}}));
  page.setDefaultTimeout(5000);
  const el=id=>page.locator('#'+id),txt=id=>el(id).innerText(),click=id=>el(id).click(),copy=()=>page.evaluate(()=>window.lastCopy);
  const width=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),w);
  await page.goto(base);
  await width();assert.match(await txt('line'),/80%/);
  if(test){
    await page.screenshot({path:path.join(test,'group-'+w+'.png')});
    if(w===1200)await page.screenshot({path:path.join(test,'group-cover.png'),clip:{x:0,y:95,width:1200,height:630}});
  }
  assert.equal(await page.locator('#reason[open]').count(),0);
  await click('clock');await page.waitForFunction(()=>document.querySelector('#time').textContent!=='01:00');
  await click('clock');assert.equal(await txt('clock'),'继续');
  await click('again');assert.equal(await txt('time'),'01:00');
  for(const t of topics){
    await page.locator('[data-choice='+t+']').click();
    assert.equal(await page.locator('#reason[open]').count(),0);
    assert.equal(await page.locator('.pickers [aria-pressed=true]').count(),1);
    assert.equal(await page.locator('#drillCards [aria-pressed=true]').count(),1);
    assert((await el('deep').getAttribute('href')).endsWith('defense/#q='+t));
    await width();
    if(test&&w===1200){
      const raw=await el('qr').evaluate(c=>c.toDataURL('image/png').split(',')[1]);
      fs.writeFileSync(path.join(test,'role-'+t+'.png'),Buffer.from(raw,'base64'));
      await el('qr').screenshot({path:path.join(test,'role-small-'+t+'.png')});
    }
    await page.locator('#reason summary').click();assert((await txt('say')).length>15);await width();
    await click('shareQuestion');const c=await copy();
    assert(c.endsWith(base+'#'+t)&&c.includes(await txt('line'))&&!c.includes(await txt('say')));
    await click('clock');
  }
  await page.goto(base+'?local-only=example#survey');assert.match(await txt('line'),/69/);
  await click('shareQuestion');assert(!((await copy()).includes('local-only')));
  await page.evaluate(()=>window.clipUnavailable=true);await click('shareQuestion');
  assert(await el('manualCopy').isVisible());assert((await el('manualCopy').inputValue()).endsWith('#survey'));
  await width();await page.goto(base+'#constructor');
  assert.match(await txt('line'),/80%/);assert.equal(await txt('time'),'01:00');
  await page.close();console.log(w,'OK');
 }
 }finally{await browser.close()}
 assert.deepEqual(outside,[]);assert.deepEqual(errs,[]);console.log('PASS 5 topics, mobile layout, clean clipboard, QR, timer and fallback');
})().catch(err=>{console.error(err);process.exitCode=1});
