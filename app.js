'use strict';
const paths={
 home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 errors:'M4 10a8 8 0 1 1 2 8M4 4v6h6M12 8v5m0 3v.1',
 stats:'M4 20V10m8 10V4m8 16v-7',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 next:'M4 12h16m-6-6 6 6-6 6',prev:'M20 12H4m6-6-6 6 6 6',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 exam:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12h8m-8 4h5',
 check:'M5 12l5 5L20 6', cross:'M6 6l12 12M6 18 18 6',
 goal:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 restart:'M4 10a8 8 0 1 1 2 8M4 4v6h6'
};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const main=document.querySelector('main'),key='jq-1';
const btn=(action,label,cls='out',disabled=false)=>`<button class="${cls}" data-action="${action}" ${disabled?'disabled':''}>${label}</button>`;
const fresh=()=>({fixed:false,dark:false,runs:{},latest:{},history:[],mistakes:[],right:0,wrong:0,time:0,last:''});
let db,cats,questions,ids,page='home',runKey='',result,stamp=null,locked=false;
const Q=id=>questions[id-1], option=(id,x)=>Q(id).options.find(o=>o.id===x);
const correct=(id,x)=>Q(id).correctId===x;
const pct=(a,b)=>b?Math.min(a<b?99:100,Math.round(100*a/b)):0;
const pad=x=>String(x).padStart(2,'0');
const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(pad).join(':');
const date=t=>new Date(t).toLocaleString('kk-KZ',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const bar=(a,b)=>`<div class="track"><div style="width:${100*a/b}%"></div></div>`;
const section=n=>ids.slice((n-1)*16,n*16);
const missed=(pool=ids)=>pool.filter(id=>db.latest[id]===false);
const mastered=pool=>pool.filter(id=>db.latest[id]).length;
const stat=(label,value,i)=>`<div class="stat">${i?'<i>'+icon(i)+'</i>':''}<div><small>${label}</small><b>${value}</b></div></div>`;
const name=k=>k==='full'?'Толық емтихан':k==='custom'?'Қайталау тесті':k.startsWith('s')?cats[+k.slice(1)-1]:k.startsWith('e')&&+k.slice(1)?k.slice(1)+'-бөлім · Қателер':'Қателермен жұмыс';
const validKey=k=>typeof k==='string'&&/^(full|custom|s([1-9]|1[0-5])|e([0-9]|1[0-5])|review)$/.test(k);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
function valid(s){
 const map=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
 const ok=(id,x)=>String(+id)===String(id)&&ids.includes(+id)&&!!option(+id,x);
 const attempt=r=>r&&validKey(r.key)&&nat(r.ms)&&Array.isArray(r.ids)&&r.ids.length&&new Set(r.ids).size===r.ids.length&&r.ids.every(id=>ids.includes(id))&&map(r.answers)&&Object.entries(r.answers).every(([id,x])=>r.ids.includes(+id)&&ok(id,x));
 return map(s)&&typeof s.dark==='boolean'&&[s.right,s.wrong,s.time].every(nat)&&map(s.latest)&&Object.entries(s.latest).every(([id,b])=>ids.includes(+id)&&typeof b==='boolean')&&
 map(s.runs)&&Object.entries(s.runs).every(([k,r])=>attempt(r)&&r.key===k&&nat(r.pos)&&r.pos<r.ids.length&&(!r.pick||ok(r.ids[r.pos],r.pick))&&r.ids.every(id=>Array.isArray(r.order[id])&&r.order[id].length===4&&r.order[id].every(x=>typeof x==='string'&&x.length===1)&&r.order[id].slice().sort().join('')==='abcd'))&&
 (s.last===''||validKey(s.last))&&Array.isArray(s.history)&&s.history.every(r=>attempt(r)&&nat(r.date))&&Array.isArray(s.mistakes)&&s.mistakes.every(m=>nat(m.date)&&ok(m.id,m.x));
}
function warn(msg){document.querySelector('#notice').textContent=msg}
function load(){
 try{
  const raw=localStorage.getItem(key);
  if(!raw)return fresh();
  const data=JSON.parse(raw);
  if(valid(data))return data;
  throw Error();
 }catch{
  try{const raw=localStorage.getItem(key);if(raw)localStorage.setItem(key+'-backup-'+Date.now(),raw)}
  catch{locked=true}
  warn('Сақталған деректерді оқу мүмкін болмады. Жаңа сессия басталды.');
  return fresh();
 }
}
window.addEventListener('storage',e=>{
 if(e.key===key&&!locked){
  locked=true;stamp=null;
  warn('Прогресс басқа қойындыда өзгерді. Жалғастыру үшін бетті жаңартыңыз.');
  main.inert=true;document.querySelector('header').inert=true;
 }
});
function save(){
 try{if(!locked)localStorage.setItem(key,JSON.stringify(db))}
 catch{warn('Дерек сақталмады. Браузердің бос орны мен сақтау рұқсатын тексеріңіз.')}
}
function tick(){
 const now=performance.now(),r=db?.runs[runKey];
 if(stamp!==null&&page==='quiz'&&r){
  const elapsed=Math.max(0,Math.round(now-stamp));db.time+=elapsed;r.ms+=elapsed;
  const el=document.querySelector('#timer');if(el)el.textContent=clock(r.ms);
 }
 stamp=page==='quiz'&&!document.hidden?now:null;
}
setInterval(()=>{if(stamp!==null){tick();save()}},1000);
for(const event of ['visibilitychange','pagehide','pageshow'])window.addEventListener(event,()=>{
 if(!db||page!=='quiz')return;tick();if(event==='pagehide')stamp=null;save();
});
function header(){
 document.documentElement.classList.toggle('dark',db.dark);
 const tabs={home:'Басты бет',grid:'Бөлімдер',errors:'Қателермен жұмыс',stats:'Статистика'};
 document.querySelector('header').innerHTML=`<div class="wrap">
 ${btn('home','<img alt="" src="favicon.svg">JuzQadam','brand')}
 <nav>${Object.entries(tabs).map(([k,label])=>btn(k,icon(k)+label,page===k?'active':'')).join('')}</nav>
 <button class="theme" data-action="theme" aria-label="${db.dark?'Жарық':'Қараңғы'} тақырып">${icon(db.dark?'sun':'moon')}</button></div>`;
}
function launch(k,label='Бастау',cls='primary'){
 return btn('play:'+k,(db.runs[k]?'Жалғастыру':label)+icon('next'),cls);
}
function topics(){
 return `<div class="row sectionTitle"><h2>Бөлімдер</h2><span class="muted">15 бөлім · 240 сұрақ</span></div>
 <div class="grid">${cats.map((c,i)=>{
 const n=i+1,p=section(n),a=mastered(p),m=missed(p).length,k='s'+n;
 return `<article class="card topic"><div class="row"><span class="pill">${pad(n)}-бөлім</span><small>№ ${p[0]}–${p[15]} &nbsp;·&nbsp; 16 сұрақ</small></div>
 <h3>${c}</h3><div><div class="row muted"><span>Меңгерілді · ${a}/16</span><b>${pct(a,16)}%</b></div>${bar(a,16)}</div>
 <div class="row">${launch(k,db.history.some(h=>h.key===k)?'Қайта тапсыру':'Бастау','')}${m?btn('play:e'+n,'Қателер · '+m,'danger'):''}</div></article>`
 }).join('')}</div>`;
}
function overview(){
 const count=Object.keys(db.latest).length;
 return `<div class="stats">${stat('Жалпы прогресс',pct(count,240)+'%','stats')}${stat('Өткен сұрақтар',count+' / 240','book')}${stat('Меңгерілгені',mastered(ids),'goal')}${stat('Дайындық уақыты',clock(db.time),'clock')}</div>`;
}
function home(){
 const n=missed().length;
 return `<h1>Емтиханға дайындық</h1><p>Білім берудегі сандық технологиялар</p>${overview()}
 <div class="modes">
 <article class="card mode exam"><h3 class="pair">${icon('exam')}Толық емтихан</h3><p>240 сұрақ &nbsp; · &nbsp; 15 бөлім &nbsp; · &nbsp; Уақыт шектеусіз</p>${launch('full','Емтиханды бастау','out')}</article>
 <article class="card mode"><h3 class="pair">${icon('errors')}Қателермен жұмыс</h3><p>${n?n+' сұрақты қайталау қажет':'Қазір қайталайтын қате жоқ'}</p>${btn('errors','Қателерді қарау'+icon('next'))}</article></div>
 ${Object.keys(db.runs).map(k=>`<div class="row log"><div>${name(k)} · ${Object.keys(db.runs[k].answers).length}/${db.runs[k].ids.length}</div><div class="cluster">${btn('play:'+k,'Жалғастыру')}${btn('new:'+k,'Қайта бастау','')}</div></div>`).join('')}${topics()}`;
}
function errors(){
 const m=missed();
 return `<h1>Қателермен жұмыс</h1><p>Қалған сұрақтар · ${m.length}</p>
 <div class="card actions">${m.length?launch('e0','Қайталауды бастау'):'Қате жоқ. Қате жауап берілген сұрақтар осында сақталады.'}
 ${cats.map((c,i)=>missed(section(i+1)).length?`<div class="row log"><span>${c} · ${missed(section(i+1)).length}</span>${launch('e'+(i+1),'Қайталау','out')}</div>`:'').join('')}</div>
 <h2>Қателер тарихы · ${db.mistakes.length}</h2>${db.mistakes.slice().reverse().map(m=>`<details><summary>№ ${m.id} · ${date(m.date)} · ${db.latest[m.id]?'Түзетілді':'Қайталау қажет'}</summary>${review(m.id,m.x)}</details>`).join('')||'<p>Тарих бос.</p>'}`;
}
function score(r){
 const bad=r.ids.filter(id=>r.answers[id]&&!correct(id,r.answers[id]));
 const done=Object.keys(r.answers).length,yes=done-bad.length;
 return {bad,yes,skip:r.ids.length-done,percent:pct(yes,r.ids.length)};
}
function stats(){
 const exams=db.history.filter(h=>h.key==='full').map(h=>score(h).percent);
 return `<h1>Статистика</h1><p>Әр сұрақ бір рет саналады. Меңгеру соңғы жауапқа негізделеді.</p>${overview()}
 <div class="stats">${stat('Дұрыс жауаптар',db.right)}${stat('Қате жауаптар',db.wrong)}${stat('Дәлдік',pct(db.right,db.right+db.wrong)+'%')}${stat('Қалған қателер',missed().length)}</div>
 <h2>Толық емтихан</h2><div class="card row"><span>Үздік нәтиже &nbsp; <b>${exams.length?Math.max(...exams)+'%':'—'}</b></span><span>Соңғы нәтиже &nbsp; <b>${exams.length?exams.at(-1)+'%':'—'}</b></span></div>
 <h2>Тапсыру тарихы</h2>${db.history.map((r,i)=>`<div class="row log"><div>${name(r.key)}<p>${date(r.date)} · ${clock(r.ms)} · ${score(r).yes}/${r.ids.length}</p></div>${btn('history:'+i,score(r).percent+'% '+icon('next'))}</div>`).reverse().join('')||'<p>Аяқталған тест жоқ.</p>'}
 <h2>Бөлімдер бойынша</h2><div class="stack">${cats.map((c,i)=>{
 const p=section(i+1),a=mastered(p);
 return `<div><div class="row"><b>${i+1}. ${c}</b><small>Өткен сұрақтар · ${a+missed(p).length}/16 &nbsp; Дұрыс · ${a} &nbsp; Меңгеру · ${pct(a,16)}%</small></div>${bar(a,16)}</div>`
 }).join('')}</div><div class="actions">${btn('reset','Прогресті өшіру','out danger')}</div>`;
}

function review(id,x){
 const q=Q(id),good=option(id,q.correctId);
 return `<b>${id}. ${q.question}</b><p>Сіздің жауабыңыз — ${option(id,x).text}. ${option(id,x).explanation}</p><p>Дұрыс жауап — ${good.text}. ${good.explanation}</p><p><b>Есте сақтаңыз</b> · ${q.rule}</p>`;
}
function results(){
 const r=result,{yes,bad,skip,percent}=score(r),m=missed(bad);
 return `<h1>Нәтижелер · ${percent}%</h1><p>${name(r.key)} · ${date(r.date)} · ${r.ids.length} сұрақ</p>
 <div class="stats">${stat('Дұрыс жауаптар',yes,'check')}${stat('Қате жауаптар',bad.length,'cross')}${stat('Өткізіп алғаныңыз',skip,'book')}${stat('Жұмсалған уақыт',clock(r.ms),'clock')}</div>
 <div class="cluster">${btn('retry',icon('restart')+'Қайта тапсыру','primary')}${btn('review','Қателерді қайталау · '+m.length,'out',!m.length)}${btn('home','Басты бет')}</div>
 <h2>Қателер · ${bad.length}</h2><div class="stack">${bad.map(id=>'<div class="card">'+review(id,r.answers[id])+'</div>').join('')||'Бұл тестте қате жауап жоқ.'}</div>`;
}
function feedback(q,x,order){
 const ok=correct(q.id,x),good=option(q.id,q.correctId);
 return `<section class="feedback" role="status"><h3 style="color:var(--${ok?'yes':'no'})">${ok?'Дұрыс жауап':'Қате жауап'}</h3>
 ${ok?'':'<p><b>Сіздің таңдауыңыз</b> · '+option(q.id,x).explanation+'</p>'}
 <p><b>${good.text}.</b> ${good.explanation}</p><p><b>Есте сақтаңыз</b> · ${q.rule}</p>
 <details><summary>Қалған нұсқаларды талдау</summary>${order.filter(v=>v!==x&&v!==q.correctId).map(v=>{
 const o=option(q.id,v);return '<p><b>'+o.text+'.</b> '+o.explanation+'</p>'
 }).join('')}</details></section>`;
}
function quiz(){
 const r=db.runs[runKey],pool=r.ids,i=r.pos,id=pool[i],q=Q(id),x=r.answers[id],count=Object.keys(r.answers).length,order=r.order[id];
 return `<div class="row"><div class="timer pair">${icon('clock')}<span id="timer">${clock(r.ms)}</span></div>${btn('home','Сақтап шығу')}</div>
 <div class="quiz"><article class="card"><div class="row"><span class="pill">${i+1} / ${pool.length}</span><small>${cats[q.category-1]}</small></div>
 ${bar(count,pool.length)}<h2>№ ${id}. ${q.question}</h2>
 <div class="answers">${order.map((v,j)=>{
 const state=x?correct(id,v)?'good':v===x?'bad':'':r.pick===v?'selected':'';
 return btn('pick:'+j,'<span>'+('ABCD'[j])+'</span>'+option(id,v).text+(state==='good'?icon('check'):state==='bad'?icon('cross'):''),'answer '+state,!!x)
 }).join('')}</div>${x?feedback(q,x,order):''}
 <div class="row actions">${btn('prev',icon('prev')+'Алдыңғы сұрақ','out',!i)}
 ${!x?btn('confirm','Жауапты тексеру','primary',!r.pick):i<pool.length-1?btn('next','Келесі сұрақ'+icon('next'),'primary'):count<pool.length?btn('unanswered','Жауапсыз сұраққа өту','primary'):btn('finish','Емтиханды аяқтау','primary')}</div></article>
 <aside class="card"><h3>${name(runKey)}</h3><p>Жауап берілді · ${count}/${pool.length}</p>${isError(runKey)?'<p>Қалған қателер · '+missed(pool).length+'</p>':''}
 <small>Сұрақ нөмірлері · PDF</small><div class="numbers">${pool.map((n,j)=>btn('goto:'+j,n,(r.answers[n]?correct(n,r.answers[n])?'good':'bad':'out')+(j===i?' current':''))).join('')}</div>
 <div class="row muted"><span style="color:var(--yes)">✓ Дұрыс · ${score(r).yes}</span><span style="color:var(--no)">× Қате · ${score(r).bad.length}</span></div>
 <div class="cluster actions">${btn('finish','Емтиханды аяқтау')}${btn('new:'+runKey,'Қайта бастау','')}</div></aside></div>`;
}
function render(top=true){
 header();
 main.innerHTML=({home,grid:()=>'<h1>Бөлім бойынша дайындық</h1>'+topics(),errors,stats,quiz,results})[page]();
 if(page!=='stats'){
  const anchor=main.querySelector(page==='quiz'?'.timer':page==='home'?'h1 + p':'h1');
  (page==='quiz'?anchor.parentElement:anchor).insertAdjacentHTML('afterend',orderControl());
 }
 if(top)window.scrollTo(0,0);
 const cur=document.querySelector('.current');
 if(cur)cur.parentElement.scrollTop=cur.offsetTop-cur.parentElement.offsetTop-cur.parentElement.clientHeight/2;
}
function go(to){
 page=to;db.last=to==='quiz'?runKey:'';
 stamp=to==='quiz'&&!document.hidden?performance.now():null;
 save();render();
}
function arrange(items,previous){
 const arr=[...items];
 if(db.fixed)return arr;
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
 // Avoid a visibly unchanged order when switching modes.
 if(arr.length>1&&previous&&arr.every((v,i)=>v===previous[i])){
  const j=1+Math.floor(Math.random()*(arr.length-1));
  [arr[0],arr[j]]=[arr[j],arr[0]];
 }
 return arr;
}
function setOrder(r){
 const sorted=[...r.ids].sort((a,b)=>a-b);
 r.ids=arrange(sorted,r.ids);
 r.order=Object.fromEntries(sorted.map(id=>[id,arrange('abcd',r.order?.[id]||'abcd')]));
 r.fixed=!!db.fixed;
}
function orderControl(){
 return `<div class="ordering"><button type="button" role="switch" aria-checked="${!!db.fixed}" data-action="order" aria-describedby="modeNote"><span class="switch"></span>Бастапқы ретті сақтау</button><small id="modeNote">${db.fixed?'Сұрақтар мен жауап нұсқалары бастапқы ретпен беріледі.':'Сұрақтар мен жауап нұсқалары аралас ретпен беріледі.'}</small></div>`;
}
function toggleOrder(){
 db.fixed=!db.fixed;
 for(const r of Object.values(db.runs)){
  const current=r.ids[r.pos];
  setOrder(r);
  // Preserve the current question and its draft if work has begun.
  if(r.pick||r.answers[current]){
   r.pos=r.ids.indexOf(current);
  }else{
   const next=r.ids.findIndex(id=>!r.answers[id]);
   const alternative=r.ids.findIndex(id=>id!==current&&!r.answers[id]);
   if(!db.fixed&&r.ids[next]===current&&alternative>=0){
    [r.ids[next],r.ids[alternative]]=[r.ids[alternative],r.ids[next]];
   }
   r.pos=next;
  }
 }
 save();render(false);
 document.querySelector('[data-action=order]').focus({preventScroll:true});
}
const isError=k=>k.startsWith('e')||k==='review';
function play(k,restart=false,pool){
 let r=db.runs[k];
 if(restart&&r&&!confirm('Аяқталмаған тест қайта басталады. Растайсыз ба?'))return;
 if(!r||restart){
  const n=+k.slice(1);
  pool=pool||(k==='custom'?r.ids:k==='full'?ids:k.startsWith('s')?section(n):k==='review'?missed(r?.ids||[]):missed(n?section(n):ids));
  if(!pool.length)return go('errors');
  db.runs[k]={key:k,ids:pool,answers:{},pos:0,pick:null,ms:0};
  setOrder(db.runs[k]);
 }
 runKey=k;go('quiz');
}
function submit(r,id){
 if(!r.pick||r.answers[id])return;
 const x=r.pick,ok=correct(id,x);
 r.answers[id]=x;r.pick=null;db.latest[id]=ok;
 if(ok)db.right++;
 else{db.wrong++;db.mistakes.push({id,x,date:Date.now()})}
 // A new outcome supersedes unfinished reviews in other modes.
 for(const k of Object.keys(db.runs)){
  if(k===runKey||!isError(k))continue;
  const other=db.runs[k],index=other.ids.indexOf(id);
  if(ok&&index>=0&&!other.answers[id]){
   other.ids.splice(index,1);
   if(!other.ids.length){delete db.runs[k];continue}
   if(index===other.pos)other.pick=null;
   if(index<other.pos||other.pos>=other.ids.length)other.pos--;
  }else if(!ok&&index<0&&(k==='e0'||k==='e'+Q(id).category)){
   const current=other.ids[other.pos];
   const pos=db.fixed?other.ids.filter(n=>n<id).length:Math.floor(Math.random()*(other.ids.length+1));
   other.ids.splice(pos,0,id);other.order[id]=arrange('abcd');
   other.pos=other.ids.indexOf(current);
  }
 }
 save();render(false);
 document.querySelector('.feedback').scrollIntoView({block:'nearest'});
}
function finish(r){
 const skip=score(r).skip;
 if(!confirm((skip?skip+' сұрақ жауапсыз қалды. ':'')+'Емтиханды аяқтайсыз ба?'))return;
 const {key,ids,answers,ms}=r;
 result={key,ids,answers,ms,date:Date.now()};
 db.history.push(result);delete db.runs[key];go('results');
}
function action(command){
 tick();
 const [a,arg]=command.split(':'),j=Number(arg);
 if(['home','grid','errors','stats'].includes(a))return go(a);
 if(a==='order')return toggleOrder();
 if(a==='theme'){db.dark=!db.dark;save();header();return}
 if(a==='reset'){
  if(confirm('Барлық нәтиже, қате және аяқталмаған тест өшіріледі. Растайсыз ба?')){
   db={...fresh(),dark:db.dark,fixed:db.fixed};go('home');
  }return;
 }
 if(a==='play'||a==='new')return play(arg,a==='new');
 if(a==='history'){result=db.history[j];return go('results')}
 if(a==='retry')return play(isError(result.key)?'custom':result.key,true,result.ids);
 if(a==='review')return play('review',true,missed(score(result).bad));
 if(page!=='quiz')return;
 const r=db.runs[runKey],id=r.ids[r.pos];
 if(a==='finish')return finish(r);
 if(a==='confirm')return submit(r,id);
 if(a==='pick'){
  if(!r.answers[id]){
   r.pick=r.order[id][j];save();
   document.querySelectorAll('.answer').forEach((button,i)=>{
    button.classList.toggle('selected',i===j);
    button.setAttribute('aria-pressed',String(i===j));
   });
   document.querySelector('[data-action=confirm]').disabled=false;
  }
  return;
 }
 const pos=({prev:r.pos-1,next:r.pos+1,goto:j,unanswered:r.ids.findIndex(n=>!r.answers[n])})[a];
 if(pos>=0&&pos<r.ids.length){r.pos=pos;r.pick=null;save();render()}
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-action]');
 if(button&&!button.disabled)action(button.dataset.action);
});
document.addEventListener('keydown',e=>{
 if(main.inert||page!=='quiz'||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 if(/^[1-4]$/.test(e.key)){e.preventDefault();document.activeElement.blur();action('pick:'+(+e.key-1))}
 if(e.key==='Enter'&&(e.target.closest('.answer')||!e.target.closest('button,summary'))){
  e.preventDefault();document.querySelector('.quiz .actions .primary')?.click();
 }
});
async function init(){
 try{
  const data=window.JUZ_DATA||await (await fetch('./questions.json')).json();
  questions=data.questions;cats=data.categories;ids=questions.map(q=>q.id);
  db=load();runKey=db.last;
  db.fixed=db.fixed===true;
  for(const r of Object.values(db.runs)){
   if(typeof r.fixed==='boolean')continue;
   const current=r.ids[r.pos];setOrder(r);r.pos=r.pick||Object.keys(r.answers).length?r.ids.indexOf(current):0;
  }
  if(db.runs[runKey]){page='quiz';tick()}
  render();
 }catch(error){main.textContent='Сұрақтар жүктелмеді. Сайтты HTTP арқылы ашып, бетті жаңартыңыз.';console.error(error)}
}
init();

