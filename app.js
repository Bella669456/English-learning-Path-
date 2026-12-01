'use strict';
const DBKEY='englishPath.v3'; const LEGACYKEY='englishPath.v2';
const $=id=>document.getElementById(id);
let bank=[],q=null,deferredPrompt=null,lastActive=Date.now(),lastQuestionId='';
const emptyState=()=>({weak:{},stats:{days:[],sec:0,total:0,correct:0,today:{date:'',n:0}},custom:[]});
function load(){try{const raw=localStorage.getItem(DBKEY)||localStorage.getItem(LEGACYKEY);const x=raw?JSON.parse(raw):null;return x&&typeof x==='object'?Object.assign(emptyState(),x):emptyState()}catch{return emptyState()}}
const S=load();
function save(){try{localStorage.setItem(DBKEY,JSON.stringify(S))}catch{toast('本地保存失败，请检查 Safari 存储空间')}}
function norm(v){return String(v||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[，]/g,',').replace(/[.!?;:()。！？；：]/g,'').replace(/\s*,\s*/g,',').replace(/\s+/g,' ').trim()}
function accepted(q){const list=[q.answer,...(q.alternatives||[])].flatMap(v=>String(v).split(/\s*\/\s*/));return list.map(norm)}
function isCorrect(input,q){const n=norm(input),answers=accepted(q);if(answers.includes(n))return true;if(q.kind==='irregular'&&n.includes(',')){const parts=n.split(',').filter(Boolean).sort();return answers.some(a=>a.includes(',')&&a.split(',').filter(Boolean).sort().join(',')===parts.join(','))}return false}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('show'),2200)}
function show(view){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id===view));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.view===view));if(view==='review')renderReview();if(view==='stats')renderStats()}
function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function ensureDay(){const d=localDate();if(S.stats.today.date!==d)S.stats.today={date:d,n:0};return d}
function unitOptions(){const selected=$('unit').value;const g=$('grade').value;const matchGrade=x=>g==='all'||(g==='7a'&&x.grade==7&&x.semester==='上')||(g==='7b'&&x.grade==7&&x.semester==='下')||(g==='8a'&&x.grade==8&&x.semester==='上');const units=[...new Set(bank.filter(matchGrade).map(x=>Number(x.unit)).filter(x=>x>0))].sort((a,b)=>a-b);$('unit').innerHTML='<option value="all">全部单元</option>'+units.map(u=>`<option value="${u}">Unit ${u}</option>`).join('');if(units.map(String).includes(selected))$('unit').value=selected}
function pool(){const g=$('grade').value,u=$('unit').value,k=$('kind').value;const mg=x=>g==='all'||(g==='7a'&&x.grade==7&&x.semester==='上')||(g==='7b'&&x.grade==7&&x.semester==='下')||(g==='8a'&&x.grade==8&&x.semester==='上');return bank.filter(x=>mg(x)&&(u==='all'||String(x.unit)===u)&&(k==='all'||x.kind===k))}
function renderQuestion(item){q=item;$('qMeta').textContent=`${q.grade?q.grade+'年级':''} ${q.unit?'Unit '+q.unit:'专项'} · ${q.kind}`;$('prompt').textContent=q.prompt;$('hint').textContent=q.hint||'';$('answer').value='';$('feedback').className='';$('feedback').textContent='';$('check').hidden=false;$('next').hidden=true;setTimeout(()=>$('answer').focus(),50)}
function pick(review=false){let p=review?Object.keys(S.weak).map(id=>bank.find(x=>x.id===id)).filter(Boolean):pool();if(!p.length){toast(review?'暂无待复习内容':'当前筛选范围没有题目');show('home');return}let candidates=p.length>1?p.filter(x=>x.id!==lastQuestionId):p;q=candidates[Math.floor(Math.random()*candidates.length)];lastQuestionId=q.id;renderQuestion(q)}
function speak(){if(!q||!('speechSynthesis'in window)){toast('当前浏览器不支持语音朗读');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q.answer);u.lang='en-US';u.rate=.82;speechSynthesis.speak(u)}
function addWeak(){const w=S.weak[q.id]||{wrong:0,streak:0};w.wrong++;w.streak=0;w.last=Date.now();S.weak[q.id]=w}
function finish(){save();$('check').hidden=true;$('next').hidden=false;refresh()}
function recordAttempt(ok){const d=ensureDay();if(!S.stats.days.includes(d))S.stats.days.push(d);S.stats.today.n++;S.stats.total++;if(ok)S.stats.correct++}
function submit(){if(!q)return;const raw=$('answer').value.trim();if(!raw){toast('请先填写答案');return}const ok=isCorrect(raw,q);recordAttempt(ok);if(ok){const w=S.weak[q.id];if(w){w.streak=(w.streak||0)+1;if(w.streak>=3)delete S.weak[q.id]}$('feedback').className='ok';$('feedback').textContent=S.weak[q.id]?`正确！重点复习连续答对 ${S.weak[q.id].streak}/3 次。`:'正确！'}else{addWeak();$('feedback').className='bad';$('feedback').innerHTML=`答案：<b>${q.answer}</b>`}finish()}
function renderReview(){const entries=Object.entries(S.weak).map(([id,w])=>({x:bank.find(q=>q.id===id),w})).filter(v=>v.x);$('reviewList').innerHTML=entries.length?entries.map(({x,w})=>`<div class="reviewItem"><b>${escapeHtml(x.prompt)}</b><p>${escapeHtml(x.answer)}</p><small>错误 ${w.wrong} 次 · 连续答对 ${w.streak||0}/3</small><button data-review="${escapeHtml(x.id)}">练这一题</button><button data-remove="${escapeHtml(x.id)}">移出</button></div>`).join(''):'<p class="muted">暂无薄弱项。</p>';$('reviewList').querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>{const item=bank.find(x=>x.id===b.dataset.review);if(item){show('learn');renderQuestion(item)}});$('reviewList').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{delete S.weak[b.dataset.remove];save();renderReview();refresh()})}
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function streak(){const dates=new Set(S.stats.days),d=new Date();let n=0;if(!dates.has(localDate(d)))d.setDate(d.getDate()-1);while(dates.has(localDate(d))){n++;d.setDate(d.getDate()-1)}return n}
function renderStats(){$('days').textContent=S.stats.days.length;$('mins').textContent=Math.floor(S.stats.sec/60);$('accuracy').textContent=S.stats.total?Math.round(S.stats.correct/S.stats.total*100)+'%':'0%'}
function refresh(){const d=ensureDay();$('dueN').textContent=Object.keys(S.weak).length;$('todayN').textContent=S.stats.today.date===d?S.stats.today.n:0;$('streakN').textContent=streak();renderStats();save()}
function download(name,data,type='application/json') {const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function init(){try{const r=await fetch('./data/bank.json',{cache:'no-cache'});if(!r.ok)throw Error(`HTTP ${r.status}`);const base=await r.json();bank=base.concat(Array.isArray(S.custom)?S.custom:[]);unitOptions();refresh()}catch(e){console.error(e);toast('题库加载失败，请通过 HTTPS/localhost 部署后重试')}}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.view));
$('grade').onchange=unitOptions;$('sound').onclick=speak;$('check').onclick=submit;$('next').onclick=()=>pick(false);$('answer').onkeydown=e=>{if(e.key==='Enter')($('next').hidden?$('check'):$('next')).click()};
$('unknown').onclick=()=>{if(!q)return;recordAttempt(false);addWeak();$('feedback').className='bad';$('feedback').innerHTML=`已加入重点复习。答案：<b>${q.answer}</b>`;finish()};
$('startToday').onclick=()=>{show('learn');pick(Object.keys(S.weak).length>0)};
['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,()=>lastActive=Date.now(),{passive:true}));
setInterval(()=>{if(!document.hidden&&Date.now()-lastActive<=60000){const d=ensureDay();if(!S.stats.days.includes(d))S.stats.days.push(d);S.stats.sec+=10;save();refresh()}},10000);
$('backup').onclick=()=>download('英语学习小径-备份.json',JSON.stringify(S,null,2));
$('restore').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!x.stats||!x.weak)throw Error();localStorage.setItem(DBKEY,JSON.stringify(Object.assign(emptyState(),x)));location.reload()}catch{toast('备份文件无效')}finally{e.target.value=''}};
$('customBank').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!Array.isArray(x)||!x.every(v=>v.prompt&&v.answer&&v.kind))throw Error();const stamp=Date.now();x.forEach((v,i)=>v.id=v.id||`custom-${stamp}-${i}`);S.custom=(S.custom||[]).concat(x);save();location.reload()}catch{toast('题库 JSON 无效')}finally{e.target.value=''}};
$('reset').onclick=()=>{if(confirm('确定清空所有学习记录和自定义题库吗？')){localStorage.removeItem(DBKEY);location.reload()}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('install').hidden=false});
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(isIOS&&!standalone)$('install').hidden=false;$('install').onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null}else toast('iPad Safari：点分享按钮 → 添加到主屏幕')};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(console.error));
init();
