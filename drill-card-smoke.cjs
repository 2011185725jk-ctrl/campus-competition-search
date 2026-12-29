/* Tests all authored exercise variants on a locally intercepted copy.
   Run with Playwright. Set DRILL_PREVIEW to an existing folder to inspect the images. */
'use strict';
const assert=require('node:assert/strict'), path=require('node:path'),fs=require('node:fs');
const { chromium }=require('playwright');
const docs=path.join(__dirname,'docs');
const site='https://2011185725jk-ctrl.github.io/campus-competition-search/';
const output=process.env.DRILL_PREVIEW;
const cases={
  rail:'s14-188.s14-558.g25-951',names:'s14-52.r25-12',latency:'g25-3',curve:'g25-26',
  award:'g25-5',weather:'g25-248',heritage:'g25-342',simulation:'g25-571',families:'r25-4',
  queue:'r25-141',contract:'s14-4',video:'s14-1520',paper:'b18-2'
};
const topics=['vision','venture','model','design','survey','general','impact','evaluation','benchmark','novelty','repeat'];
const groups=topics.slice(0,5);
const fake='QA_TEST_PRIVATE';
const assets=new Set(['schoolcard/index.html','group/index.html','deadlines/index.html','style.css','journal.css','experience.js','drill-card.js','experience.css','questions.js','school.js','school.css','group.js','group.css','dates.js','dates.css','mark.svg','catalog.gz','catalog.json','vendor/qrcode-1.4.4.js','archive.svg','print.svg']);
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_PATH||undefined});
  try {
    for (const width of [390,320,880,1220]) {
      const pg=await browser.newPage({viewport:{width,height:950},acceptDownloads:true});
      pg.setDefaultTimeout(6400);
      const failures=[],net=[],codes=new Set(),el=k=>pg.locator('#'+k);
      pg.on('pageerror',e=>failures.push(String(e)));
      pg.on('console',e=>{if(e.type()==='error')failures.push(e.text().slice(0,95))});
      await pg.route('**/*',r=>{
        const req=r.request(),url=req.url().split('#')[0],id=url.slice(site.length)+(url.endsWith('/')?'index.html':'');
        if(!url.startsWith(site)||req.method()!=='GET'||!assets.has(id)){failures.push('unexpected '+url.slice(0,150));return r.abort();}
        net.push(id);return r.fulfill({path:path.join(docs,id)});
      });
      await pg.addInitScript(w=>{
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{
          if(w===320)throw Error('denied');window.clip=s;
        }}});
        const orig=CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText=function(s,x,y,...args){
          if(this.canvas.width===1080&&!this.canvas.id){
            if(!window.copies)window.copies=[];
            const m=this.getTransform(), box=this.measureText(s);
            const left=x-box.actualBoundingBoxLeft, right=x+box.actualBoundingBoxRight;
            for(const a of [left,right])for(const b of [y-box.actualBoundingBoxAscent,y+box.actualBoundingBoxDescent]){
              const marker=new DOMPoint(a,b).matrixTransform(m);
              window.copies.push({s,x:marker.x,y:marker.y});
            }
          }
          orig.call(this,s,x,y,...args);
        };
      },width);
      async function verify(name,question) {
        const old=net.length,url=pg.url();
        if(!await el('drillCards').evaluate(d=>d.open))await el('cardMenu').click();
        const first=await el('cardFirst').getAttribute('aria-pressed');
        for(const back of [false,true]){
          if(back)await el('cardSecond').click();
          else assert.equal(first,'true','backs must reset '+name);
          const key=name+(back?'-2':'-1');
          await el('cardSave').waitFor({state:'visible'});
          await pg.waitForFunction(()=>{const i=document.querySelector('#cardImage');return i.complete&&i.naturalWidth===1080});
          const png=await el('cardImage').evaluate(i=>[i.naturalWidth,i.naturalHeight,i.alt,i.src]);
          assert.deepEqual(png.slice(0,2),[1080,1440]); assert.match(png[3],/^blob:/);
          const file=await el('cardSave').getAttribute('download');
          assert(file.includes(back?'02-核对':'01-题目'));assert(!file.includes(fake));
          assert.equal(await el('cardSave').getAttribute('href'),png[3]);
          const alt=png[2];assert(!/https?:|@|QA_TEST_PRIVATE|2027|北京交通大学|智检芯生|s14-188|附表三|3029/.test(alt),key);
          assert.match(alt,/虚构练习/);assert.equal(alt.includes('可以这样说'),back);
          if(!back){
            assert(alt.includes(question),name+' differs from question');
            const source=await el(await el('roundCommand').count()?'roundCommand':'skillDraft').textContent();
            const printed=alt.split('\n\n')[1];
            assert(source.includes(printed),name+' differs from Codex exercise');
          }
          else assert(!alt.includes('队友追问'));
          await el('cardCopy').click();
          assert.equal(await pg.evaluate(()=>window.clip||window.getSelection().toString()),alt);
          if(width===390){
            const take=pg.waitForEvent('download');await el('cardSave').click();
            const download=await take;assert.equal(download.suggestedFilename(),file);
            const data=fs.readFileSync(await download.path());assert(data.length>20000);
            assert.equal(data.subarray(1,4).toString(),'PNG');
            assert.equal(data.readUInt32BE(16),1080);assert.equal(data.readUInt32BE(20),1440);
            if(output)fs.writeFileSync(path.join(output,key+'.png'),data);
            await download.delete();codes.add(key);
          }
          if(output&&['rail','pair-venture','deadline'].includes(name)){
            await el('drillCards').evaluate(n=>n.scrollIntoView({block:'center'}));
            await pg.screenshot({path:path.join(output,'demo-'+width+'-'+key+'.png')});
          }
          assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+key);
        }
        assert.equal(net.length,old);assert.equal(pg.url(),url);
      }
      async function clean(){
        const drawn=await pg.evaluate(()=>window.copies??[]);
        assert(drawn.length);
        assert.deepEqual(drawn.filter(r=>r.s.includes('QA_TEST_PRIVATE')||r.y<0||r.y>1425||r.x<0||r.x>1080),[]);
        assert.deepEqual(await pg.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]),[0,0,'']);
        assert.deepEqual(failures,[]);
      }
      const many=width===390;
      await pg.goto(site+'schoolcard/#pick='+cases.rail);
      await el('goRound').waitFor();
      await el('topic').fill(fake);
      await pg.locator('#experience>summary').click();await el('expWords').fill(fake);
      for(const [name,k]of Object.entries(cases)){
        if(!many&&name!=='rail')continue;
        await pg.goto(site+'schoolcard/#pick='+k);
        await pg.waitForFunction(n=>document.getElementById('round').dataset.card===n,name);
        await verify(name,await el('roundQuestion').innerText());
      }
      for(const id of (many?topics:['venture'])){
        await el('roundType').selectOption(id);
        assert.equal(await el('round').getAttribute('data-card'),id);
        await verify(id,await el('roundQuestion').innerText());
      }
      await el('roundRestore').click();
      await pg.waitForFunction(()=>document.querySelector('#cardImage').alt.includes('队友追问'));
      assert.equal(await el('cardFirst').getAttribute('aria-pressed'),'true');
      await clean();
      await pg.goto(site+'group/#venture');
      for(const id of (many?groups:['venture','model'])){
        await pg.locator('[data-choice="'+id+'"]').click();
        await verify('pair-'+id,await el('line').textContent());
      }
      await el('cardMenu').click();
      await pg.waitForFunction(()=>!document.querySelector('#cardImage').hasAttribute('src'));
      await clean();
      await pg.goto(site+'deadlines/#extract');
      await el('sourceNote').fill(fake+' 2027年3月2日交院赛附表三。');
      await el('scanNote').click();
      await verify('deadline','周三前');
      assert((await el('sourceNote').inputValue()).includes(fake));
      await clean();
      // A browser that blocks PNGs should still allow a readable rehearsal.
      await pg.evaluate(()=>{HTMLCanvasElement.prototype.toBlob=fn=>fn(null);});
      await el('cardFirst').click();await el('cardText').waitFor();
      assert((await el('cardText').innerText()).includes('周三前'));assert(await el('cardSave').isHidden());
      assert.deepEqual(failures,[]);
      if(many)assert.equal(codes.size,60);
      console.log(width,'verified',many?'60 actual PNGs and all cases':'resets, size, clipboard, PNG fallback');
      await pg.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
