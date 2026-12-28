const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const base='https://2011185725jk-ctrl.github.io/campus-competition-search/';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
try{
 const page=await browser.newPage({viewport:{width:1320,height:940}});
 page.setDefaultTimeout(6500);
 const requests=[],errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,180))});
 await page.route('**/*',route=>{
  const url=route.request().url();
  if(!url.startsWith(base)){requests.push(url);return route.abort()}
  const file=url.slice(base.length).split('#')[0];
  if(file==='team-123/'&&process.env.TEST_TEAM)return route.fulfill({path:process.env.TEST_TEAM});
  return route.fulfill({path:path.resolve('docs',file+(!file||file.endsWith('/')?'index.html':''))});
 });
 for(const width of [1320,390,320]){
  await page.setViewportSize({width,height:940});
  for(const slug of ['teams','studio','studio-en','rights','redact']){
   await page.goto(base+slug+'/');
   if(process.env.PREVIEW&&width!==320)await page.screenshot({path:process.env.PREVIEW+slug+width+'.png'});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+slug);
  }
 }
 await page.setViewportSize({width:1320,height:940});
 await page.goto(base);
 await page.locator('article .invite').first().click();
 assert((await page.inputValue('[name=title]')).includes('推理大模型'));
 assert.equal(await page.inputValue('[name=credit]'),'');
 assert.equal(await page.inputValue('[name=source]'),'');
 assert(!await page.isChecked('#consent'));
 await page.goto(base+'studio/');
 const fields={title:'虚构项目',credit:'匿名团队',school:'示例大学',event:'示例创新赛',award:'测试奖',year:'2025',summary:'测试样本',source:'https://site.example.org/test',proof:'https://contest.example.org/award'};
 for(const [name,text] of Object.entries(fields))await page.fill('[name='+name+']',text);
 await page.check('#consent');await page.check('#public');
 const submit=()=>page.click('#entry button.go');
 await submit();await page.waitForSelector('#ready');
 const payload=JSON.parse(await page.inputValue('#payload'));
 assert.equal(payload.credit,fields.credit);assert(payload.consent.includes('非独占'));
 for(const [key,bad] of [['summary','138 0013 8000'],['source','https://foo.org/x?secret=info'],['proof','https://intranet.local/p'],['credit','abc@example.com']]){
  await page.fill('[name='+key+']',bad);
  assert(!await page.isChecked('#consent')&&!await page.isChecked('#public'));
  await page.check('#consent');await page.check('#public');
  await submit();assert(await page.isHidden('#ready'));assert.equal(await page.inputValue('#payload'),'');
  await page.fill('[name='+key+']',fields[key]);
 }
 for(const slug of ['studio','studio-en']){
  await page.goto(base+slug+'/');
  const en=slug.endsWith('-en');
  const known=await page.evaluate(()=>document.getElementById('note').getAttribute('aria-label'));
  assert(known.includes(en?'Illustrative example':'虚构示例'));
  const traffic=[];
  const onRequest=r=>traffic.push(r.url().slice(0,104));
  page.on('request',onRequest);
  assert(!await page.isChecked('#addQR'));
  await page.click('#saveNote');assert((await page.innerText('#noteAlert')).length>8);
  await page.fill('[name=summary]','personal@example.com');await page.click('#saveNote');
  assert.match(await page.innerText('#noteAlert'),/Remove|去掉/);
  const own=en?'We drew three clock faces. That helped us see where the handoff was late.':'我们用三只时钟画出等待时间，第一次看清交接到底慢在哪里。';
  await page.fill('[name=summary]',own);
  await page.click('#another');assert.equal(await page.inputValue('[name=summary]'),own);
  await page.fill('[name=credit]',en?'Private example QZ76':'测试手记 QZ76');
  await page.check('#addQR');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#saveNote')]);
  assert(download.suggestedFilename().endsWith('.png'));
  if(process.env.PREVIEW)await download.saveAs(process.env.PREVIEW+slug+'-qr.png');
  assert((await page.getAttribute('#note','aria-label')).includes(own));
  assert.equal(page.url(),base+slug+'/');
  assert(!await page.isChecked('#consent')&&!await page.isChecked('#public'));
  await page.fill('[name=summary]','墨'.repeat(220));await page.fill('[name=credit]','甲'.repeat(44));
  await page.waitForFunction(()=>document.querySelector('#count').textContent.startsWith('220'));
  if(process.env.PREVIEW)await page.locator('#note').screenshot({path:process.env.PREVIEW+slug+'long.png'});
  const more={...fields,title:'Example',credit:'Demo',summary:own,school:'Test University',event:'Demo contest',award:'Sample'};
  for(const [k,v]of Object.entries(more))await page.fill('[name='+k+']',v);
  await page.check('#consent');await page.check('#public');
  await submit();await page.waitForSelector('#ready');
  const obj=JSON.parse(await page.inputValue('#payload'));
  assert(obj.consent.includes(en?'non-exclusive':'非独占'));assert.equal(obj.kind,'项目介绍');
  assert.deepEqual(Object.keys(obj).sort(),[...Object.keys(more),'kind','consent'].sort());
  assert.equal(obj.summary,own);
  assert(await page.evaluate(()=>Object.keys(localStorage).length===0&&Object.keys(sessionStorage).length===0));
  await page.click('button[type=reset]');
  await page.waitForFunction(()=>!document.querySelector('#payload').value&&document.getElementById('count').textContent==='0 / 220');
  assert.equal((await page.getAttribute('#note','aria-label')),known);
  page.off('request',onRequest);assert.deepEqual(traffic,[]);
 }
 if(process.env.TEST_TEAM){
  await page.goto(base+'team-123/');
  await page.waitForSelector('#poster:not([hidden])');
  for(const width of [320,390,1320]){
   await page.setViewportSize({width,height:940});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.PREVIEW)await page.screenshot({path:process.env.PREVIEW+'work'+width+'.png',fullPage:true});
  }
  const downloaded=page.waitForEvent('download');
  await page.click('#savePoster');
  const image=fs.readFileSync(await (await downloaded).path());
  assert.equal(image.readUInt32BE(16),2160);assert.equal(image.readUInt32BE(20),2880);
  if(process.env.PREVIEW)fs.writeFileSync(process.env.PREVIEW+'poster.png',image);
 }
 if(process.env.TEST_PDF){
  await page.goto(base+'redact/');
  await page.setInputFiles('#file',process.env.TEST_PDF);
  await page.waitForFunction(()=>document.querySelector('#page').width>500);
  const c=page.locator('#page');await c.scrollIntoViewIfNeeded();
  const b=await c.boundingBox();await page.mouse.move(b.x+.05*b.width,b.y+.13*b.height);
  await page.mouse.down();await page.mouse.move(b.x+.78*b.width,b.y+.4*b.height);await page.mouse.up();
  assert(await page.isDisabled('#export'));
  await page.click('#confirm');await page.waitForFunction(()=>document.querySelector('#num').textContent.startsWith('2')&&!document.querySelector('#drop').disabled);
  await page.click('#drop');await page.check('#checked');
  const wait=page.waitForEvent('download');await page.click('#export');await (await wait).saveAs(process.env.TEST_PDF+'.clean.pdf');
  await page.click('#discard');assert(await page.isHidden('#desk'));
 }
 assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);console.log('OK: private previews, validation and layout');
}finally{await browser.close()}
})()
