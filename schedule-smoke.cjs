/* Playwright. Serve the built HTML locally, even while checking real link targets. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,src=path.join(root,'docs'),data=require('./schedule.json');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/',base=site+'deadlines/';
const out=process.env.SCHEDULE_SHOTS, quick=process.argv.includes('--quick');
const csp=[],net=[],errors=[];
const exportDir=out||'.';if(out)fs.mkdirSync(out,{recursive:true});
const shot=async(p,id)=>{if(out)await p.screenshot({path:path.join(exportDir,id+'.png')})};
const issue=async(p)=>p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll('.slot')].filter(s=>!s.hidden&&s.clientWidth+1<s.scrollWidth).map(e=>e.id)]);
const bounds=async(p)=>{let b=await issue(p);assert.deepEqual(b,[b[0],b[0]])};
async function setup(browser,w,when='2026-12-29T01:00:00Z',js=true){
 const p=await browser.newPage({viewport:{width:w,height:880},javaScriptEnabled:js,serviceWorkers:'block',acceptDownloads:true});
 p.setDefaultTimeout(5200);
 if(js)await p.clock.setFixedTime(new Date(when));
 await p.route('**/*',async r=>{
  const u=r.request().url().split('#')[0];
  if(!u.startsWith(site)||r.request().method()!=='GET'){net.push(u);return r.abort()}
  const f=u.slice(site.length)+(u.endsWith('/')?'index.html':'');
  if(!['index.html','app.js','style.css','journal.css','print.svg','mark.svg','archive.svg','catalog.gz','catalog.json','deadlines/index.html','dates.js','dates.css','experience.css','experience.js','drill-card.js','vendor/qrcode-1.4.4.js'].includes(f)){net.push(f);return r.abort()}
  return r.fulfill({path:path.join(src,f)});
 });
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',e=>{if(e.type()==='error')csp.push(e.text().slice(0,200))});
 if(js)await p.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{if(window.noCopy)throw Error('disabled');window.last=text;}}});});
 return p;
}
async function download(p,sel,name){
 const [d]=await Promise.all([p.waitForEvent('download',{timeout:9500}),p.locator(sel).click()]);
 if(out)await d.saveAs(path.join(exportDir,name));
 return fs.readFileSync(await d.path());
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true});
 try{
 for(const w of quick?[1210,390,320]:[1210,390,320,730,856]){
  const p=await setup(b,w);await p.goto(base);
  const items=p.locator('.slot:visible');await bounds(p);
  assert.equal(await items.count(),data.items.length);
  await shot(p,'home'+w);
  await p.locator('.duo').click();await p.waitForSelector('#sspu-ic[open]');
  await bounds(p);await shot(p,'ic'+w);
  await p.click('#sspu-ic .peer');await p.waitForSelector('#sspu-gcs[open]');await bounds(p);
  await p.goto(base+'#xjtu-sign');await p.waitForSelector('#xjtu-sign[open]');await shot(p,'xjtu'+w);await bounds(p);
  if(w===390&&quick)await download(p,'#xjtu-sign .savePoster','xjtu-sign.png');
  await p.close();console.log('viewport',w);
 }
 if(quick){assert.deepEqual([...csp,...net,...errors],[]);return;}
 const p=await setup(b,390);
 const slots=p.locator('.slot:visible'),count=()=>slots.count();
 await p.goto(base+'#school=sdu');
 assert.equal(await count(),7);
 for(const id of ['chooseRole','chooseContest'])assert(await p.locator('#'+id).evaluate(el=>el.clientWidth)>105);
 await p.locator('#chooseContest').selectOption({label:'国创赛'});assert.equal(await count(),3);
 await p.locator('#chooseRole').selectOption('office');assert.equal(await count(),0);
 await p.click('#noReset');assert.equal(await count(),26);
 await p.fill('#campusQuery','西交大');assert.equal(await count(),2);
 await p.fill('#campusQuery','二工大国创赛');assert.equal(await count(),2);
 await p.fill('#campusQuery','华科 电信'.replace('电信','通信'));assert.equal(await count(),1);
 for(const [text,n] of [
  ['西安交大腾飞杯报名',1],['上海二工大国创赛报名时间',2],['中山大学',0],
  ['山大国创赛报名时间',3],['山大管理学院附件4',2],['1月8号',4],
  ['上海第二工业大学集成电路学院国创赛',1],['华科挑战杯',2],['西安交大 腾飞杯 2027',2],
  ['请问西交大腾飞杯什么时候报名',1],['国创赛',6],['大挑',20],['2027-01-03',2],
  ['中国地质大学（北京）',0],['中国地质大学（武汉）',1]
 ]){
   await p.fill('#campusQuery',text);assert.equal(await count(),n,text);
   assert.equal(await p.locator('#relatedNotice').isVisible(),text==='山大国创赛报名时间',text);
 }
 await p.goto(base+'#school=sspu&contest=innovation');await p.waitForFunction(()=>document.querySelector('#chooseContest').value==='国创赛');
 assert.equal(await count(),2);await bounds(p);
 await p.goto(base+'#contest=cup');await p.waitForFunction(()=>document.querySelector('#chooseContest').value==='挑战杯');
 assert.equal(await count(),20);
 await p.click('#clearSearch');
 await p.click('#extract summary');await p.click('#tryNote');
 assert.equal(await p.locator('#snippets li').count(),2);assert((await p.locator('#snippets').innerText()).includes('年份待确认'));
 await p.fill('#sourceNote','2027年1月3日18时前交学院。1月6日（周三）下午六点半截止。2027年1月8日24时提交。2月1日16时30分。');
 await p.click('#scanNote');
 assert.deepEqual(await p.locator('#snippets li b').allTextContents(),['2027 年 1 月 3 日 18时','年份待确认 · 1 月 6 日 下午六点半','2027 年 1 月 8 日 24时','年份待确认 · 2 月 1 日 16时30分']);
 const secret='ZZTECH-SENSITIVE';
 await p.fill('#sourceNote',secret+' <img src="https://invalid.invalid/"> 2027年1月3日18:00 院内。2027-01-11 校级。02月30日。2027年2月29日。2032年2月29日。2027年2月3号 24:00。');
 await p.click('#scanNote');
 assert.deepEqual(await p.locator('#snippets li b').allTextContents(),['2027 年 1 月 3 日 18:00','2027 年 1 月 11 日','2032 年 2 月 29 日','2027 年 2 月 3 日 24:00']);
 assert.equal(await p.locator('#snippets img').count(),0);
 assert(!(await p.url()).includes(secret));
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 await p.click('#sspu-ic summary');await p.locator('#sspu-ic label').first().click();
 assert.equal(await p.locator('#sspu-ic output').innerText(),'1 / 4');
 await p.click('#sspu-ic .copySchedule');
 let msg=await p.evaluate(()=>window.last);assert(!msg.includes(secret));assert(msg.includes('1月3日 18:00')&&msg.includes('集成电路学院')&&msg.includes(base+'#sspu-ic'));
 assert(!msg.includes('✓'));
 await p.evaluate(()=>window.noCopy=true);await p.click('#sspu-ic .copySchedule');
 assert.equal(await p.locator('#copyBox textarea').inputValue(),msg);await p.click('#copyBox button');
 await p.evaluate(()=>window.noCopy=false);await p.click('#eraseNote');
 assert.equal(await p.locator('#sourceNote').inputValue(),'');
 assert.equal(await p.locator('#snippets').innerText(),'');
 let imgs=0,files=0;
 for(const r of data.items){
  const block='#'+r.id;
  await p.goto(base+block);await p.waitForSelector(block+'[open]');await bounds(p);
  assert.equal(await p.locator(block+' .refs a').first().getAttribute('href'),r.source);
  await p.locator(block+' .copySchedule').click();
  const t=await p.evaluate(()=>window.last);assert(t.includes(r.source)&&t.includes(data.schools[r.school].name)&&t.includes(r.unit)&&t.includes(r.contest)&&t.includes(base+block)&&!t.includes('年至'));
  assert(!t.includes(secret));
  const image=await download(p,block+' .savePoster',r.id+'.png');
  assert.equal(image.readUInt32BE(16),1080);assert.equal(image.readUInt32BE(20),1440);imgs++;
  if(!['学生','答辩'].includes(r.who)){
    assert.equal(await p.locator(block+' .saveDay').count(),0);continue;
  }
  const bytes=await download(p,block+' .saveDay',r.id+'.ics');
  const raw=bytes.toString('utf8');
  assert(raw.split('\r\n').every(l=>Buffer.byteLength(l,'utf-8')<=75));assert(!raw.includes('\ufffd'));
  const unfolded=raw.replace(/\r\n /g,'');
  const previous=new Date(Date.parse(r.date)-86400000).toISOString().slice(0,10).replaceAll('-','');
  assert(unfolded.includes('DTSTART;VALUE=DATE:'+previous)&&unfolded.includes('DTEND;VALUE=DATE:'+r.date.replaceAll('-','')));
  assert(unfolded.includes('URL:'+r.source)&&!unfolded.includes(secret)&&!/ATTENDEE|METHOD:REQUEST|VALARM/.test(unfolded));files++;
 }
 console.log('media',imgs,'calendar files',files);assert.equal(files,15);
 await p.close();
 const rollover=await setup(b,720,'2027-01-03T10:00:00Z');
 await rollover.goto(base);
 assert.equal(await rollover.locator('#sspu-ic').isVisible(),false);
 await rollover.goto(base+'#sspu-ic');
 await rollover.waitForSelector('#sspu-ic[open]');
 assert(await rollover.locator('#sspu-ic .until').innerText().then(x=>x.includes('已过')));
 assert.equal(await rollover.locator('#sspu-ic .recordControls').isVisible(),false);await rollover.close();
 const late=await setup(b,320,'2028-04-04T00:00:00Z');
 await late.goto(base);await bounds(late);
 assert.equal(await late.locator('.slot.spent:visible').count(),26);assert.equal(await late.locator('.recordControls:visible').count(),0);
 await late.close();
 const nojs=await setup(b,390,undefined,false);await nojs.goto(base);await nojs.click('#xjtu-sign summary');assert(await nojs.locator('#xjtu-sign .refs a').first().isVisible());await nojs.close();
 const h=await setup(b,390);await h.goto(site);await h.waitForSelector('#list article');
 for(const [q,expect] of [
  ['山东大学','deadlines/#school=sdu'],['中山大学',null],['燕山大学',null],['东华理工大学',null],['中国地质大学（北京）',null],
  ['中国地质大学（北京）国创赛报名','deadlines/#extract'],['2024山东大学挑战杯',null],['history',null],['山大数学建模',null],
  ['山大国创赛报名时间','deadlines/#school=sdu&contest=innovation'],['山大管理学院国创赛','deadlines/#school=sdu&contest=innovation'],
  ['西安交大腾飞杯报名','deadlines/#school=xjtu'],['西安交通大学国创赛截止','deadlines/#extract'],
  ['上海二工大国创赛报名时间','deadlines/#school=sspu&contest=innovation'],['挑战杯校赛截止','deadlines/#contest=cup']
 ]){
  await h.fill('#q',q);await h.waitForTimeout(330);
  const a=h.locator('#datesHit a');
  assert.equal(await a.isVisible()?await a.getAttribute('href'):null,expect,q);
  if(expect&&/报名|截止/.test(q))assert(!(await h.locator('#status').innerText()).includes('未找到匹配资料'),q);
 }
 await h.fill('#q','西安交大 腾飞杯 2027');await h.waitForFunction(()=>document.querySelector('#datesHit a').getAttribute('href')==='deadlines/#school=xjtu');await h.waitForSelector('#datesHit a');
 assert.equal(await h.locator('#datesHit a').getAttribute('href'),'deadlines/#school=xjtu');
 await h.click('#datesHit a');await h.waitForSelector('#lookup');assert.equal(await h.locator('.slot:visible').count(),2);
 await h.close();assert.deepEqual([...csp,...net,...errors],[]);console.log('PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err,csp,net,errors);process.exitCode=1;});
