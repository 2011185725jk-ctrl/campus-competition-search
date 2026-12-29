/* No network. Exercise the exact public and single-file copies with synthetic text only. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const base='https://2011185725jk-ctrl.github.io/campus-competition-search/',docs=path.join(__dirname,'docs');
const allowed=new Set(['deadlines/index.html','style.css','journal.css','dates.css','dates.js','experience.css','experience.js','drill-card.js','mark.svg','archive.svg','print.svg','vendor/qrcode-1.4.4.js']);
const errors=[];
const userOnly='LOCAL_NOTE_1048';
const sample=userOnly+' 请各队在 1 月 6 日 18:00 前交系里。2027 年 1 月 12 日学院统一推荐。2027 年 1 月 1 日前另行报名。1 月 6 日18时，交系里。';
async function run(b,width,pocket){
 const p=await b.newPage({viewport:{width,height:900},serviceWorkers:'block',acceptDownloads:true,offline:pocket});
 p.setDefaultTimeout(7500);
 const file=pathToFileURL(path.join(docs,'deadlines','pocket.html')).href;
 const url=pocket?file:base+'deadlines/';
 const requests=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,170))});
 p.on('request',req=>{if(!req.url().startsWith('blob:'))requests.push(req.url())});
 if(!pocket)await p.route('**/*',async r=>{
  const u=r.request().url().split('#')[0],f=u.slice(base.length)+(u.endsWith('/')?'index.html':'');
  if(!u.startsWith(base)||r.request().method()!=='GET'||!allowed.has(f)){errors.push('unexpected url');return r.abort()}
  await r.fulfill({path:path.join(docs,f)});
 });
 await p.clock.setFixedTime(new Date('2026-12-29T01:00Z'));await p.goto(url+'#extract');await p.waitForSelector('#extract[open]');
 // Edge may request the tab icon after the document load event. Establish the
 // idle baseline before entering any text. No requests are exempt after input.
 await p.waitForLoadState('networkidle');
 if(pocket)assert(!requests.some(r=>r!==file));
 const network=requests.length;
 const control=(i,name='select')=>p.locator('#snippets li').nth(i).locator(name);
 const submit=p.locator('#savePlan'),approve=p.locator('#confirmDays');
 const input=async txt=>{await p.fill('#sourceNote',txt);await p.click('#scanNote')};
 const bounds=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 await input(sample);
 assert.equal(await p.locator('#snippets li').count(),4);assert(!await submit.isVisible());
 await control(0).selectOption('submit');assert(await control(0,'input').isVisible());
 assert(!await submit.isVisible());assert.match(await control(0,'.warning').innerText(),/年份/);
 await control(0,'input').fill('2027');await control(1).selectOption('office');await control(2).selectOption('sign');
 await control(3).selectOption('submit');assert(!await submit.isVisible());
 await control(3,'input').fill('２０２７');
 assert.equal(await p.locator('#reviewDays>div').count(),2);assert.match(await p.locator('#reviewDays').innerText(),/合并/);
 assert(await submit.isDisabled());await approve.check();assert(await submit.isEnabled());
 await control(2).selectOption('defend');assert(!await approve.isChecked());assert(await submit.isDisabled());
 await control(2).selectOption('sign');await approve.check();
 await bounds();
 if(process.env.SCHEDULE_SHOTS){
  const suffix=width+'-'+Number(pocket)+'.png';
  await p.locator('#extract').screenshot({path:path.join(process.env.SCHEDULE_SHOTS,'custom-'+suffix)});
 }
 const [download]=await Promise.all([p.waitForEvent('download'),submit.click()]);
 const txt=fs.readFileSync(await download.path(),'utf8');
 assert.equal(download.suggestedFilename(),'校赛复核日-2027-01-01.ics');
 assert(txt.split('\r\n').every(l=>Buffer.byteLength(l,'utf8')<=75));const ics=txt.replace(/\r\n /g,'');
 assert.equal(ics.match(/BEGIN:VEVENT/g)?.length,2);
 assert(ics.includes('DTSTART;VALUE=DATE:20261231')&&ics.includes('DTSTART;VALUE=DATE:20270105'));
 assert(ics.includes('团队报名')&&ics.includes('提交材料')&&!ics.includes('参加答辩'));
 assert(!/LOCAL_NOTE|系里|18:00|URL:|20270112|20270111|ATTENDEE|VALARM|RRULE|mailto:|https?:|file:/i.test(ics));
 assert(!await approve.isChecked());assert(await submit.isDisabled());assert.equal(requests.length,network);
 await p.fill('#sourceNote','2月29日。');assert(!await p.locator('#plan').isVisible());assert.equal(await p.locator('#reviewDays').innerText(),'');
 await p.click('#scanNote');await control(0).selectOption('sign');await control(0,'input').fill('2027');
 assert.match(await control(0,'.warning').innerText(),/没有这个日期/);assert(!await submit.isVisible());
 await control(0,'input').fill('2028');assert(await submit.isVisible());
 await input('2026年12月29日。2026年12月28日。2026年12月30日。');
 for(let i=0;i<3;i++)await control(i).selectOption('submit');
 assert(!await submit.isVisible());assert.equal(await p.locator('.choice .warning:visible').count(),2);
 for(let i=0;i<2;i++)await control(i).selectOption('');
 assert(await submit.isVisible());assert.match(await p.locator('#reviewDays').innerText(),/2026-12-29/);
 await input(('<b>'+userOnly+'</b> 2027年1月3日。').repeat(45));
 assert.equal(await p.locator('#snippets li').count(),40);assert.equal(await p.locator('#snippets li').first().locator('b').count(),1);
 assert(!p.url().includes(userOnly));assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 await p.click('#eraseNote');assert.equal(await p.inputValue('#sourceNote'),'');assert(!await p.locator('#plan').isVisible());
 assert.equal(await p.locator('#snippets li').count(),0);assert.equal(requests.length,network);
 await p.close();console.log(width,pocket?'pocket':'site','ok');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true});
 try{for(const width of [390,320,1150])for(const offline of [false,true])await run(b,width,offline);
   assert.deepEqual(errors,[]);console.log('PASS private plans, 6 layouts incl offline, new year, leap dates, consent, no raw text');
 }finally{await b.close()}
})().catch(err=>{console.error(err,errors);process.exitCode=1;});
