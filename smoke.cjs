const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
try{
for(const width of [1360,390,320]){
 const page=await browser.newPage({viewport:{width,height:940}}),errors=[];
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=route.request().url();
  assert(url.startsWith(site));
  const file=url.slice(site.length).split('#')[0];
  return route.fulfill({path:path.resolve('docs',file+(!file||file.endsWith('/')?'index.html':''))});
 });
 await page.goto(site);
 const q=page.locator('#q'),status=page.locator('#status');
 await page.waitForSelector('article');
 if(process.env.PREVIEW)await page.screenshot({path:process.env.PREVIEW+width+'.png'});
 if(process.env.COVER&&width===1360){
  await page.setViewportSize({width:1200,height:630});
  await page.screenshot({path:'docs/share.png'});
  await page.setViewportSize({width,height:940});
 }
 assert((await status.textContent()).includes('9,183'));
 for(const [query,title] of [['苏大 路演视频','迷流寻踪'],['南邮','新信向柔'],['安理大','爆轰引擎'],['挑战杯 答辩PPT全文','推理大模型'],['北邮 答辩','推理大模型'],['数模','Heat wave'],['启华科技','启华科技'],['西交大 粉擎速递','粉擎速递'],['挑战杯PPT','推理大模型'],['国创赛金奖','角壁智行'],['水凝胶','水凝胶']]){
  await q.fill(query);await q.press('Enter');
  const result=await page.locator('#list').innerText();
  assert(result.includes(title),query+' '+result.slice(0,110));
 }
 await q.fill('纸韵东方');assert((await page.locator('#list').innerText()).includes('需认证'));
 await q.fill('国创赛 答辩PPT');assert.equal(await page.locator('article').count(),0);
 await q.fill('商业计划书');assert((await status.textContent()).includes('尚未')||(await status.textContent()).includes('暂未'));
 await q.fill('启华科技');await page.click('[data-t=award]');
 assert.equal(await page.locator('article').count(),2);
 for(const b of await page.locator('article button:last-child').all())await b.click();
 await page.reload();await page.click('[data-t=saved]');assert.equal(await page.locator('article').count(),2);
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}));
 await page.click('#share');const url=await page.evaluate(()=>window.copied);
 assert(/^#list=[\w.-]+$/.test(new URL(url).hash));
 await page.goto(url);await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('分享'));
 const download=page.waitForEvent('download');await page.click('#download');
 assert(fs.readFileSync(await (await download).path(),'utf8').includes('#page=42'));
 await page.click('#reset');await page.click('#more');assert.equal(await page.locator('article').count(),24);
 for(const slug of ['','originals/','schools/','modeling-en/','aust/','njupt/','challenge-cup/','finance/','xjtu/','modeling/']){
  if(slug)await page.goto(site+slug);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+slug);
 }
 await page.click('.go');await page.waitForSelector('article');assert.equal(await page.locator('article').count(),4);
 assert.deepEqual(errors,[]);console.log('ok',width,url);
 await page.close();
}
}finally{await browser.close()}
})()
