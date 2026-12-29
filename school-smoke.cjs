/* Headless check. Only local files are served to the isolated browser. */
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/',base=site+'schoolcard/';
const rows=JSON.parse(fs.readFileSync('docs/catalog.json','utf8')).filter(r=>r.kinds.includes('award'));
const groups=new Set(rows.map(r=>r.school)),out=process.env.CARD_PREVIEW;
const first=(name)=>rows.find(r=>r.school===name).id;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
 try{
 for(const width of [1340,390,320,860]){
  const pg=await b.newPage({viewport:{width,height:950},acceptDownloads:true});
  pg.setDefaultTimeout(7500);
  const errors=[],external=[];
  pg.on('pageerror',e=>errors.push(String(e)));
  pg.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))});
  await pg.route('**/*',route=>{
   const url=route.request().url();
   if(!url.startsWith(site)){external.push(url);return route.abort();}
   const file=url.slice(site.length).split('#')[0];
   return route.fulfill({path:path.resolve('docs',file+(!file||file.endsWith('/')?'index.html':''))});
  });
  await pg.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.qa=t}}}));
  const p=id=>pg.locator('#'+id);
  await pg.goto(base);
  if(await p('loading').isVisible())await p('loading').waitFor({state:'hidden',timeout:6000}).catch(()=>{throw Error(errors.join()+' school catalog did not load')});
  assert.equal(await p('selectedSchool').textContent(),'苏州大学');
  assert.equal(await p('picks').locator('li').count(),3);
  for(const name of ['__proto__','constructor'])await p('college').fill(name);
  await p('college').fill('');
  assert((await p('picks').innerText()).includes('挑战杯'));
  assert((await p('picks').innerText()).includes('国创赛'));
  assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout '+width);
  if(out){
   await pg.screenshot({path:out+'campus-'+width+'.png'});
   if(width===1340){
    await pg.setViewportSize({width:1200,height:630});
    await pg.screenshot({path:out+'campus-share.png'});
    await pg.setViewportSize({width,height:950});
   }
  }
  for(const [alias,name]of [['南邮','南京邮电大学'],['西交大','西安交通大学'],['安理大','安徽理工大学'],['南理工','南京理工大学'],['ＮＪＵＳＴ','南京理工大学'],['苏大','苏州大学']]){
   await p('college').fill(alias);await p('college').press('Enter');
   assert.equal(await p('selectedSchool').textContent(),name);
   assert((await p('picks').locator('a').first().getAttribute('href')).includes('#page='));
   const total=rows.filter(r=>r.school===name).length;
   assert.equal(await p('choices').locator('button').count(),total);
   const comparison=await p('picks').innerText();
   await p('cycle').click();assert.notEqual(await p('picks').innerText(),comparison);
   await pg.goto(base+'#start='+first(name));
   await pg.waitForFunction(([n,t])=>document.getElementById('selectedSchool').innerText===n&&document.getElementById('picks').innerText===t,[name,comparison]);
   if(out&&width===1340){
    const [download]=await Promise.all([pg.waitForEvent('download'),p('generate').click()]);
    await download.saveAs(out+name+'.png');await p('link').click();
    fs.writeFileSync(out+name+'.url.txt',await pg.evaluate(()=>window.qa));
   }
  }
  await p('choices').locator('[aria-pressed=true]').first().click();assert.equal(await pg.locator('#picks li').count(),2);
  await p('choices').locator('[aria-pressed=false]').first().click();assert.equal(await pg.locator('#picks li').count(),3);
  await p('topic').fill('隐私样例QZ');await p('link').click();
  const link=await pg.evaluate(()=>window.qa);
  assert(link.startsWith(base+'#pick=')&&!link.includes('QZ'));
  const selection=await p('picks').innerText();
  await pg.goto('about:blank');await pg.goto(link);await pg.waitForSelector('#picks li');
  assert.equal(await p('picks').innerText(),selection);
  await pg.goto(base+'#pick=g25-226.g25-96');await pg.waitForFunction(()=>document.getElementById('notify').innerText.includes('无法识别'));
  await pg.goto(base+'#pick=g25-226');await pg.waitForFunction(()=>document.querySelectorAll('#picks li').length===1);
  assert((await p('picks').innerText()).includes('第 28 页'));
  await pg.goto(base+'#pick=__proto__');await pg.waitForFunction(()=>document.getElementById('notify').innerText.includes('无法识别'));
  if(width===1340){
   const selected=[...new Set([[...rows].sort((a,b)=>b.title.length-a.title.length)[0].id,[...rows].sort((a,b)=>b.school.length-a.school.length)[0].id])];
   for(const id of selected){
    await pg.goto(base+'#pick='+id);await pg.waitForFunction(()=>document.querySelectorAll('#picks li').length===1);
    if(out)await p('sheet').screenshot({path:out+id+'-test.png'});
   }
  }
  await pg.goto(site+'xjtu/');
  assert.equal(await pg.locator('a[href*="schoolcard/#start=g25-226"]').count(),1);
  await pg.goto(site);
  await pg.waitForSelector('#list article');await p('q').fill('南邮');
  await pg.waitForSelector('#status a[href*="schoolcard/"]');
  const target=()=>pg.locator('#status a[href*="schoolcard/"]').getAttribute('href');
  for(const [term,name] of [['南理工','南京理工大学'],['NJUST','南京理工大学'],['华南理工','华南理工大学'],['河南理工','河南理工大学'],['湖南理工学院','湖南理工学院'],['闽南理工学院','闽南理工学院']]){
   await p('q').fill(term);
   assert.equal(await target(),'schoolcard/#start='+first(name),term);
   assert((await p('status').innerText()).includes(rows.filter(r=>r.school===name).length+' 条名单记录'));
  }
  for(const term of ['南理工 珊影','南理工珊影','南京理工大学的珊影','NJUST 珊影','珊影']){
   await p('q').fill(term);
   assert.equal(await target(),'schoolcard/#pick=r25-12.s14-52',term);
  }
  await p('q').fill('南理工挑战杯 珊影');
  assert.equal(await target(),'schoolcard/#pick=s14-52');
  await p('q').fill('南理工国创赛报名');
  assert.equal(await pg.locator('#datesHit a').getAttribute('href'),'deadlines/#extract');
  await pg.goto(site+'schoolcard/#pick=s14-52.r25-12');
  await pg.waitForSelector('#picks li');
  assert.match(await p('picks').innerText(),/2024[\s\S]*挑战杯[\s\S]*第 1 页[\s\S]*国创赛[\s\S]*2025[\s\S]*第 2 页/);
  await pg.goto(site+'#list=s14-52.r25-12.s14-53');
  await pg.waitForSelector('#status a[href$="pick=s14-52.r25-12.s14-53"]');
  await pg.locator('#status a').first().click();
  await pg.waitForSelector('#picks li');
  assert.deepEqual(await pg.locator('#picks strong').allTextContents(),['s14-52','r25-12','s14-53'].map(id=>rows.find(r=>r.id===id).title));
  await pg.goto(site+'#list=s14-52.g25-96');await pg.waitForSelector('#list article');
  assert.equal(await pg.locator('#status a[href*="schoolcard/"]').count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(width,'school + contests + source + choice + share and privacy + direct links passed');
  await pg.close();
 }
 console.log(rows.length,'public records across',groups.size,'school labels');
 }finally{await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
