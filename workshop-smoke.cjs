/* Playwright, local page files only. Set SHEETS to an existing export directory for printable originals. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/',out=process.env.SHEETS;
const lab=[['award-check','award-check-zh.pdf',2],['model-check','model-check-zh.pdf',1],['model-check-en','model-check-en.pdf',0]];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
 try{
 for(const [name,file,key]of lab){
  const pg=await b.newPage({viewport:{width:1250,height:950}});
  const failures=[],extra=[];
  const loc=x=>pg.locator(x);
  pg.setDefaultTimeout(7500);
  pg.on('pageerror',e=>failures.push(e.message));
  pg.on('console',e=>{if(e.type()==='error')failures.push(e.text().slice(0,120))});
  await pg.route('**/*',r=>{
   const url=r.request().url();
   if(!url.startsWith(site)){extra.push(url);return r.abort()}
   const f=url.slice(site.length).split('#')[0];
   return r.fulfill({path:path.resolve('docs',f+(f.endsWith('/')?'index.html':''))})
  });
  await pg.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>{window.qa=s}}}));
  await pg.goto(site+name+'/');await pg.evaluate(()=>document.fonts.ready);
  assert((await loc('.kit a').getAttribute('href')).endsWith('/workshop-01/'+file));
  assert.equal(await loc('.task a').count(),3);
  assert.equal(await loc('.task a[href*="#page="]').count(),name==='award-check'?2:3);
  for(const w of [1250,390,320]){
   await pg.setViewportSize({width:w,height:930});
   assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout '+w);
   if(out&&w!==1250)await pg.screenshot({path:path.join(out,name+'-'+w+'.png')});
  }
  await pg.setViewportSize({width:1250,height:950});
  const requests=[];
  pg.on('request',r=>requests.push(r.url()));
  for(let i=0;i<3;i++){
   await loc('.pick').nth(i).click();assert.equal(await loc('[data-tip]:visible').count(),1);
   assert.equal(await loc('#answer').getAttribute('data-ok'),String(key===i));
  }
  await loc('.key summary').click();assert.equal(await loc('.key p:visible').count(),2);
  await loc('#share').click();assert.equal(await pg.evaluate(()=>window.qa),site+name+'/');
  await pg.emulateMedia({media:'print'});
  assert(!await loc('.key').isVisible()&&!await loc('.prompt').isVisible());
  if(out){
   await pg.pdf({path:path.join(out,file),format:'A4',printBackground:true,preferCSSPageSize:true,displayHeaderFooter:false,tagged:true});
   const gaps=await pg.evaluate(()=>{
    const r=e=>e.getBoundingClientRect();
    const flow=[...document.querySelectorAll('.task')].map(e=>[...e.querySelectorAll('.line')].map(l=>r(e).bottom-r(l).bottom)[0]);
    return [r(document.querySelector('.credit')).top-r(document.querySelector('.space')).bottom,...flow].map(Math.round)
   });
   console.log(file,'print gaps',gaps);
  }
  assert.deepEqual(extra,[]);assert.deepEqual(failures,[]);assert.deepEqual(requests,[]);
  await pg.close();
 }
 console.log('OK: 9 layouts, 9 answers, printing, anonymous links, no external requests');
 }finally{await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1})
