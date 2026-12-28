/* This file only paints a private card. The optional QR encoder sees a constant URL. */
(()=>{
 'use strict';
 const questions=english?[
  ['A note for next year','Which figure did you redraw three times? Save one lesson for the next team.','We replaced “95%” with the three cases we missed. That was the first time our teammates asked why the same edge kept failing.'],
  ['The jury asked','Which question stopped the rehearsal? What did you change?','We called it time saved. The first question was whose time we had measured. We split the chart by role.'],
  ['What changed','What did the first trial teach you that the best trial could not?','The fastest run hid a queue. When we plotted every run, it became clear where to move the handoff.']
 ]:[
  ['给下一届的一句话','上次答辩，哪张图让你们改了三遍？写下一件小事，做成卡片留给队友。','我们把三张漏检照片并排放在了一起。三道裂纹，都藏在包装盒的折角里。'],
  ['评委追问了什么','哪句追问让你们停住了？后来改了什么？','说到节省时间，老师问「省了谁的时间？」我们把一张总表拆成两排，分别画给使用者和管理员看。'],
  ['我们改了主意','哪次试验让团队推翻了原来的想法？','最快那次，现场没有一个人排队。把每次等候时间画出来，我们才知道该把交接点往前挪。']
 ];
 const page='https://2011185725jk-ctrl.github.io/campus-competition-search/'+(english?'studio-en/':'studio/');
 const canvas=get('note'),toggle=get('addQR'),notice=get('noteAlert');
 const colors=[['#133f41','#f8f3e7','#f49058','#ffdb95'],['#182d54','#fcf8ee','#82dccc','#b6ddff'],['#502739','#f9f0e2','#f59c78','#ffdaab']];
 let theme=0,frame=0,code;
 function rows(c,words,width){
  const tokens=words.match(/[a-zA-Z0-9]+(?:[./'’+-][a-zA-Z0-9]+)*|\s+|./gu)||[];
  const result=[''];
  for(const token of tokens){
   const n=result.length-1,previous=result[n];
   if(c.measureText(previous+token).width<=width)result[n]+=token;
   else if(/^\s+$/u.test(token))continue;
   else if(/^[，。、！？）》」”】,.?!;:]/.test(token)&&previous.length>1){
    const pre=previous.trimEnd().match(/(?:[a-zA-Z0-9]+|.)$/u)?.[0]||'';
    result[n]=previous.trimEnd().slice(0,-pre.length);result.push(pre+token);
   }else if(previous&&/[（《「“【(]$/.test(previous)){
    result[n]=previous.slice(0,-1);result.push(previous.slice(-1)+token);
   }else if(c.measureText(token).width>width){
    for(const ch of Array.from(token)){
     if(c.measureText(result.at(-1)+ch).width>width)result.push(ch);
     else result[result.length-1]+=ch;
    }
   }else if(previous)result.push(token);
   else result[n]=token;
  }
  return result.map(t=>t.trim()).filter(Boolean);
 }
 function update(){
  const raw=field('summary'),credit=field('credit'),empty=!raw;
  const [ink,paper,accent,light]=colors[theme],q=questions[theme];
  const c=canvas.getContext('2d',{alpha:false});
  c.setTransform(canvas.width/1080,0,0,canvas.height/1440,0,0);
  function rect(x,y,w,h,t){c.fillStyle=t;c.fillRect(x,y,w,h);}
  const sans='Arial,"Microsoft YaHei","PingFang SC",sans-serif',serif='Georgia,"STZhongsong","Songti SC",SimSun,serif';
  function title(s,x,y,size,color,weight=600,width=936,font=sans,align='left'){
   c.font=weight+' '+size+'px '+font;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y,width);
  }
  rect(0,0,1080,1440,paper);rect(0,0,1080,372,ink);
  c.save();c.beginPath();c.rect(584,0,496,372);c.clip();c.translate(1100,335);
  // An original line illustration of a fanned notebook. No photos, badges or logos.
  for(let i=0;i<18;i++){
   c.rotate(-.05);c.strokeStyle=i===9?accent:light;c.lineWidth=i===9?12:2;
   c.beginPath();c.roundRect(-175,-244-i*12,427,494+i*12,36);c.stroke();
  }
  c.restore();
  title(english?'SAIXUN    /    FIELD NOTES':'赛 寻    /    团队手记',66,91,32,light,650);
  title(q[0],64,253,english?60:69,paper,700,660,serif);
  rect(68,314,91,10,accent);
  const words=(empty?q[2]:raw).replace(/\s+/g,' ');
  let height=0,size=words.length<25?102:86,lines;
  for(;size>=24;size--){
   c.font='700 '+size+'px '+serif;
   lines=rows(c,words,936);height=lines.length*size*1.41;
   if(height<=670)break;
  }
  // Keep the same line count but avoid an orphaned word or single character.
  if(lines.length>1){
   const balance=lines=>{
    const widths=lines.map(t=>c.measureText(t).width);
    const average=widths.reduce((a,b)=>a+b)/widths.length;
    return widths.reduce((cost,x)=>cost+(average-x)**2,0)+lines.slice(0,-1).reduce((cost,x)=>cost+(/[。！？，、；,.!?]$/.test(x)?0:3000),0);
   };
   let best=balance(lines);
   for(let width=918;width>=576;width-=18){
    const option=rows(c,words,width);
    if(option.length!==lines.length)continue;
    const score=balance(option);
    if(score<best){best=score;lines=option;}
   }
  }
  if(empty&&!english&&theme===0){
   lines=['我们把三张漏检照片','并排放在了一起。','三道裂纹，都藏在','包装盒的折角里。'];
   size=86;height=lines.length*size*1.41;
  }
  const top=444+(670-height)*.42;
  lines.forEach((s,i)=>title(s,67,top+size*(1+i*1.41),size,ink,700,938,serif));
  rect(65,1151,950,2,ink);
  const hasQR=toggle.checked&&typeof qrcode==='function';
  const foot=hasQR?691:939;
  const author=empty?say('虚构示例','Illustrative example'):credit||say('匿名团队','Anonymous team');
  let bySize=44,by;
  for(;bySize>=23;bySize--){
   c.font='600 '+bySize+'px '+sans;
   by=rows(c,author,foot);if(by.length<=2)break;
  }
  by.forEach((s,i)=>title(s,66,1235+i*bySize*1.22,bySize,ink,600,foot));
  const tag=empty?say('示例文案，仅供试排','Sample text, not a submission'):
            hasQR?say('个人记录　／　扫码写自己的手记','Personal note   /   Scan to make yours'):
                  say('个人记录　／　赛寻手记','Personal note   /   Saixun');
  title(tag,68,1370,30,ink,400,foot);
  if(hasQR){
   if(!code){code=qrcode(0,'M');code.addData(page,'Byte');code.make();}
   const n=code.getModuleCount(),side=5,extent=side*(8+n),left=1017-extent,topQR=1297-extent/2;
   rect(left,topQR,extent,extent,'#ffffff');
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(code.isDark(j,i))rect(left+(4+i)*side,topQR+(4+j)*side,side,side,ink);
  }
  get('count').textContent=form.elements.namedItem('summary').value.length+' / 220';
  canvas.setAttribute('aria-label',q[0]+' · '+words+' · '+author);
 }
 function paint(){
  notice.textContent='';cancelAnimationFrame(frame);frame=requestAnimationFrame(update);
 }
 function refreshPrompt(){
  document.querySelector('.compose .lead').textContent=questions[theme][1];paint();
 }
 function reset(){theme=0;refreshPrompt();}
 get('another').onclick=()=>{theme=(theme+1)%questions.length;refreshPrompt();};
 get('reviewNote').onclick=()=>canvas.scrollIntoView({block:'center'});
 if(typeof qrcode!=='function'){toggle.checked=false;toggle.disabled=true;}
 for(const name of ['summary','credit'])form.elements.namedItem(name).addEventListener('input',paint);
 toggle.addEventListener('change',paint);
 form.addEventListener('reset',()=>setTimeout(reset,0));
 window.addEventListener('pageshow',paint);
 get('saveNote').onclick=()=>{
  const text=field('summary'),credit=field('credit');
  if(!text||!text.replace(/\s+/gu,'')){
   notice.textContent=say('先写一句自己的经历，示例不会被导出。','Write your own note first. Samples cannot be saved.');
   form.elements.namedItem('summary').focus();return;
  }
  if(risky(text)||risky(credit)){
   notice.textContent=say('请用单行文字，检查手记和署名，去掉联系方式、长号码、链接或特殊标记。','Keep the note and credit on one line. Remove contacts, long numbers, links and markup.');return;
  }
  cancelAnimationFrame(frame);update();
  canvas.toBlob(blob=>{
   if(!blob){notice.textContent=say('保存失败，请重试。','Unable to save. Please retry.');return;}
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=say('赛寻-我的手记.png','saixun-field-note.png');
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
   notice.textContent=say('图片已在本机生成，没有发布或投稿。','Image created on your device. Nothing was posted.');
  },'image/png');
 };
 update();
})();
