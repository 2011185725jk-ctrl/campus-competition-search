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
  if(!['index.html','app.js','style.css','journal.css','print.svg','mark.svg','archive.svg','catalog.gz','catalog.json','deadlines/index.html','dates.js','dates.css','vendor/qrcode-1.4.4.js'].includes(f)){net.push(f);return r.abort()}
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
 await p.click('#clearSearch');
 await p.click('#extract summary');await p.click('#tryNote');
 assert.equal(await p.locator('#snippets li').count(),2);assert((await p.locator('#snippets').innerText()).includes('年份待确认'));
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
 await h.fill('#q','西安交大 腾飞杯 2027');await h.waitForSelector('#datesHit a');
 assert.equal(await h.locator('#datesHit a').getAttribute('href'),'deadlines/#school=xjtu');
 await h.click('#datesHit a');await h.waitForSelector('#xjtu-sign');assert.equal(await h.locator('.slot:visible').count(),2);
 await h.close();assert.deepEqual([...csp,...net,...errors],[]);console.log('PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err,csp,net,errors);process.exitCode=1;});
