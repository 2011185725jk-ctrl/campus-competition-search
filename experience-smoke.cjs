/* Browser test of the public pages with only local assets. No real clipboard, network or student data. */
'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/';
const skill='https://2011185725jk-ctrl.github.io/write-competition-application/defense/';
const docs=path.join(__dirname,'docs');
const schools=[['s14-52.r25-12','general'],['s14-188.s14-558.g25-951','vision'],['g25-153','design'],['g25-3','benchmark'],['g25-1','evaluation'],['g25-226','repeat']];
const tasks=['vision','venture','model','design','survey','general','impact','evaluation','benchmark','novelty','repeat'];
const link=t=>skill+(['vision','venture','model','design','survey'].includes(t)?'#q='+t:'#mine');
const allowed=new Set(['schoolcard/index.html','group/index.html','deadlines/index.html','style.css','journal.css','experience.js','drill-card.js','experience.css','questions.js','school.js','school.css','group.js','group.css','dates.js','dates.css','mark.svg','catalog.gz','catalog.json','vendor/qrcode-1.4.4.js','archive.svg','print.svg']);
const shots=process.env.EXPERIENCE_PREVIEW;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true});
 try{
  for (const width of [390,1220,320,860,900]){
   const pg=await b.newPage({viewport:{width,height:952},acceptDownloads:false});
   const errs=[],net=[];
   const el=id=>pg.locator('#'+id);
   const fit=async()=>assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow '+pg.url());
   pg.setDefaultTimeout(5500);
   await pg.route('**/*',r=>{
    const req=r.request(),url=req.url().split('#')[0],file=url.slice(site.length)+(url.endsWith('/')?'index.html':'');
    if(!url.startsWith(site)||req.method()!=='GET'||!allowed.has(file)){errs.push('external '+url);return r.abort()}
    net.push(file);return r.fulfill({path:path.join(docs,file)});
   });
   pg.on('console',e=>{if(e.type()==='error')errs.push(e.text().slice(0,90))});
   pg.on('pageerror',e=>errs.push(String(e)));
   await pg.addInitScript(noCopy=>{
    window.copyDisabled=noCopy;
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{if(window.copyDisabled)throw Error('clipboard unavailable');window.testClip=s;}}});
   },width===320);
   const screenshot=async(name)=>{if(shots&&[390,320,1220].includes(width))await pg.screenshot({path:path.join(shots,'experience-'+width+'-'+name+'.png')})};
   async function checkDrill(expected,shot){
    await el('skillTitle').click();
    const prompt=await el('skillDraft').innerText();assert.match(prompt,expected);
    assert(prompt.startsWith('$write-competition-application '));assert(prompt.includes('虚构'));
    assert(!prompt.includes('QA_TEST_PRIVATE'));assert(!prompt.includes('2027'));
    await el('copyDrill').click();
    assert.equal(await pg.evaluate(()=>window.copyDisabled?window.getSelection().toString():window.testClip),prompt);
    await fit();
    if(shot){await el('skillPractice').evaluate(e=>e.scrollIntoView({block:'center'}));await screenshot(shot)}
    await el('skillTitle').click();
   }
   async function reply(stage){
    await pg.locator('#experience>summary').click();
    await el('expWords').waitFor();
    assert.equal(await el('expStep').inputValue(),stage);
    assert.equal(await el('experience').evaluate(e=>getComputedStyle(e.querySelector('.expFields')).display),'grid');
    assert(await el('expWords').evaluate(e=>e.clientWidth>=Math.min(0.68*innerWidth,335)), 'reply width');
    assert(await el('expStep').evaluate(e=>e.clientWidth>188), 'visible task labels');
    const initial=pg.url();
    const mark=net.length;
    assert(await el('expCopy').isDisabled());assert.equal(await el('expWords').inputValue(),'');
    await el('expContest').selectOption({label:'挑战杯'});await el('expStep').selectOption('skill');
    assert.match(await el('expLink').getAttribute('href'),/write-competition-application\/issues\/new\?template=feedback.yml$/);
    for (const term of ['  ','校方网址 https://example.com/a','t@example.invalid','１３９ ００００ ００００','010-33333333','学号：不应出现']){
     await el('expWords').fill(term);assert(await el('expCopy').isDisabled(),term);
    }
    const line='测试用例：在这里填写自己做过的事。';
    await el('expWords').fill(line);assert(await el('expCopy').isEnabled());
    assert.equal(await el('expRelay').isChecked(),false);
    const out='【挑战杯 · 竞赛助手 · Codex Skill】'+line+'\n只给你看，请勿转发。';
    await el('expCopy').click();
    if(width===320){
     assert.equal(await el('expManual').inputValue(),out);
     assert(await el('expManual').isVisible());assert.match(await el('expStatus').innerText(),/手动/);
    }else{
     assert.equal(await pg.evaluate(()=>window.testClip),out);
     assert.match(await el('expStatus').innerText(),/尚未发送/);
    }
    await fit();
    assert.equal(pg.url(),initial);assert.equal(net.length,mark);
    assert.deepEqual(await pg.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]),[0,0,'']);
    await el('expRelay').check();assert.equal(await el('expStatus').innerText(),'');await el('expCopy').click();
    const permitted=await pg.evaluate(()=>window.copyDisabled?document.querySelector('#expManual').value:window.testClip);
    assert.match(permitted,/可匿名转给赛寻维护者改进工具，请勿公开/);assert(!permitted.includes('QA_TEST_PRIVATE'));
    await el('expWords').fill('改动了说明');assert(await el('expManual').isHidden());
    assert.equal(await el('expManual').inputValue(),'');assert.equal(await el('expStatus').innerText(),'');
    await el('expClear').click();assert(await el('expCopy').isDisabled());assert.equal(await el('expWords').inputValue(),'');
    assert.equal(await el('expStep').inputValue(),stage);assert.equal(await el('expContest').inputValue(),'');assert.equal(await el('expRelay').isChecked(),false);
    assert.match(await el('expLink').getAttribute('href'),/campus-competition-search\/issues\/new\?template=feedback.md$/);
    await pg.locator('#experience').evaluate(e=>e.scrollIntoView({block:'center'}));await screenshot(stage);await fit();
    await pg.locator('#experience>summary').click();
   }
   for(const [pick,topic]of schools){
    await pg.goto(site+'schoolcard/#pick='+pick);await el('goRound').waitFor();
    await pg.waitForFunction(t=>document.querySelector('#open').href.endsWith('#list='+t),pick);
    assert.equal(await el('roundType').inputValue(),topic);
    if(topic==='general')assert.match(await el('roundQuestion').innerText(),/同一团队/);
    if(topic==='benchmark')assert.match(await el('roundQuestion').innerText(),/吞吐量/);
    if(topic==='evaluation')assert.match(await el('roundQuestion').innerText(),/测试/);
    const expected=link(topic);
    assert.equal(await el('roundOpen').getAttribute('href'),expected);assert.equal(await el('picks').locator('strong').count(),pick.split('.').length);
    assert.equal(await pg.locator('.sfoot a[href$="#mine"]').count(),1);
    await el('goRefs').click();assert.equal(await pg.evaluate(()=>document.activeElement.id),'selectedSchool');
    await el('goRound').click();assert.equal(await pg.evaluate(()=>document.activeElement.id),'round');
    assert.equal(pg.url(),site+'schoolcard/#pick='+pick);await fit();
    if(pick===schools[1][0]){
      await pg.locator('#roundCheck>summary').click();assert(await el('roundHint').isVisible());
      await screenshot('match');
      await el('roundPrompt').click();await el('roundCopy').click();
      const cmd=await el('roundCommand').textContent();
      assert(cmd.startsWith('$write-competition-application '));assert(cmd.includes('虚构'));assert(!cmd.includes(pick));
      assert.equal(await pg.evaluate(()=>window.copyDisabled?window.getSelection().toString():window.testClip),cmd);
      await el('round').evaluate(e=>e.scrollIntoView({block:'start'}));await screenshot('prompt');
      for(const t of tasks){
       await el('roundType').selectOption(t);assert(await el('roundHint').isHidden());assert(await el('roundText').isHidden());
       assert.equal(await el('roundOpen').getAttribute('href'),link(t));
      }
      await el('roundRestore').click();assert.equal(await el('roundType').inputValue(),'vision');assert.match(await el('roundQuestion').innerText(),/轨旁/);
      const privateTerm='QA_TEST_PRIVATE';await el('topic').fill(privateTerm);
      await el('roundPrompt').click();await el('roundCopy').click();
      assert(!(await el('roundCommand').textContent()).includes(privateTerm));
      assert(!(await el('roundOpen').getAttribute('href')).includes(privateTerm));
      await reply('lookup');
    }
   }
   await pg.goto(site+'group/#venture');
   await el('experience').waitFor();assert.equal(await el('deep').getAttribute('href'),skill+'#q=venture');await reply('pair');
   await checkDrill(/32 家/,'group-command');
   for(const [id,term]of [['model',/用电/],['survey',/问卷/],['design',/预告片/],['vision',/召回率/],['venture',/试用/]]){
    await pg.locator('[data-choice="'+id+'"]').click();
    assert(await el('skillDraft').isHidden());
    await checkDrill(term);
   }
   await pg.goto(site+'group/#vision');await pg.waitForFunction(url=>document.getElementById('deep').href===url,skill+'#q=vision');
   await checkDrill(/召回率/);
   await pg.goto(site+'deadlines/#extract');await el('experience').waitFor();
   await el('tryNote').click();await el('scanNote').click();
   const field=el('sourceNote');
   await field.fill('QA_TEST_PRIVATE 2027年2月3日交院赛。');await el('scanNote').click();
   await checkDrill(/周三前/,'dates-command');
   await reply('dates');assert.equal(await field.inputValue(),'QA_TEST_PRIVATE 2027年2月3日交院赛。');
   await pg.goto(site+'schoolcard/#pick=g25-3&x=QA_TEST_PRIVATE');await el('goRound').waitFor();
   assert.equal(await el('roundType').inputValue(),'benchmark');
   assert(!(await el('roundCommand').textContent()).includes('QA_TEST_PRIVATE'));
   assert.deepEqual(errs,[]);await pg.close();console.log(width,'OK: source, 11 topics, clipboard, no web submissions or storage');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
