const $=id=>document.getElementById(id), money=n=>'₹'+Math.round(n).toLocaleString('en-IN'), pct=n=>(100*n).toFixed(1)+'%'
const stamp=t=>'D'+(Math.floor(t/86400)+1)+' · '+new Date(t*1000).toISOString().slice(11,19)
const attr=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let reviews={}
try{reviews=JSON.parse(localStorage.fraudlens||'{}')}catch{}
const examples=rows.flatMap((r,i)=>r.amount===148000&&r.inflow===150000?[i]:[])
let current=examples[0],end=current+1,limit=DATA.report.hybrid.threshold,page='desk',timer=null,count=30
const card=(label,val,hint,cls='')=>`<article><small>${label}</small><div class="big ${cls}">${val}</div><div class="muted">${hint}</div></article>`
const bar=(n,cls)=>`<div class="bar"><i class="${cls}" style="width:${Math.max(0,Math.min(n,100))}%"></i></div>`
const action=(i,txt)=>`<button data-i="${i}">${txt}</button>`
const risk=i=>`<b class="${predictions[i].hybrid>=limit?'warn':'good'}">${predictions[i].hybrid.toFixed(1)}</b>`
function updateThreshold(){
 $('level').textContent=limit
 const m=metrics(limit)
 $('effect').textContent=`Full test period · ${m.tp+m.fp} alerts · ${m.fp} false alarms · ${m.fn} missed`
}
function list(){
 let ids=[],q=$('search').value.trim().toLowerCase()
 for(let i=end-1;i>=0;i--){
   const r=rows[i]
   if(slice&&(r.t<slice.start||r.t>=slice.until||(slice.band!=null&&bandOf(i)!==slice.band)))continue
   if($('filter').value==='Alerts'&&predictions[i].hybrid<limit)continue
   if($('filter').value==='Reviewed'&&!reviews[r.id])continue
   if(q&&![r.id,r.user,r.target,r.city].join(' ').toLowerCase().includes(q))continue
   ids.push(i)
   if(ids.length>count)break
 }
 $('more').hidden=ids.length<=count
 $('table').innerHTML=ids.slice(0,count).map(i=>{
   const r=rows[i]
   return `<tr data-i="${i}"><td>${action(i,r.id)}</td><td>${stamp(r.t)}</td><td>${r.user} → ${r.target}</td><td>${r.city}</td><td>${r.method}</td><td>${money(r.amount)}</td><td>${risk(i)}</td><td>${attr(reviews[r.id]?.status||(predictions[i].hybrid>=limit?'Flagged':'Below threshold'))}</td></tr>`
 }).join('')||'<tr><td colspan="8">No matching payments in this part of the replay.</td></tr>'
}
function pause(){clearInterval(timer);timer=null;$('play').textContent='▶ Resume replay'}
function show(p){
 stopTrace()
 $('sectionNo').textContent={desk:'01',case:'02',report:'03',lab:'04'}[p]
 page=p
 if(p!=='desk')pause()
 for(const el of document.querySelectorAll('section'))el.hidden=el.id!==p
 for(const b of document.querySelectorAll('[data-page]'))b.classList.toggle('active',b.dataset.page===p)
 $('title').textContent={desk:'Payment monitor',case:'Case investigation',report:'Model performance',lab:'Simulation lab'}[p]
 updateThreshold()
 if(p==='desk')desk()
 if(p==='case')investigate()
 if(p==='report')report()
 if(p==='lab')lab()
}
function openCase(i){
 current=i;end=Math.max(end,i+1);show('case');window.scrollTo(0,0)
}
function investigate(){
 const r=rows[current],p=predictions[current],review=reviews[r.id]
 const order=p.phi.map((v,i)=>[v,i]).sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]))
 $('case').innerHTML=`<div class="line">${backStack.length?'<button id="backCase">← Return to case</button>':''}<b>${r.id} · ${stamp(r.t)} · ${r.city} · ${r.method}</b><div>${examples.map((i,k)=>action(i,'Case '+(k?'B':'A'))).join(' ')}</div></div><br>
 <div class="caseTools"><button id="caseNetwork" class="primary">Explore network ↗</button><button id="printReport">Print case / PDF</button>${lensMenu()}<small>Original payment · saved reviews</small></div>
 <div class="grid">${card('HYBRID RISK',risk(current),'<span id=verdict>'+(p.hybrid>=limit?'Flagged for review':'Below threshold')+'</span>')}${card('CLASSIFIER',p.classifier.toFixed(1),'60% weight')}${card('RULES',p.rules,'25% weight')}${card('ISOLATION',p.isolation.toFixed(1),'15% weight')}</div>
 <div class="columns"><div>${tracePanel(r)}<article class="profile">${radar(r)}<h2>Behaviour profile <small>${r.prior} PRIOR PAYMENTS</small></h2>
 ${[['Usual amount',money(r.mean)],['Current payment',money(r.amount)+' · '+(r.amount/r.mean).toFixed(1)+'×'],['Previous 5 minutes',r.recent+' payments'],['Device',r.new_device?'Unseen':'Familiar / first payment'],['Recipient history',r.reach+' distinct prior senders']].map(([a,b])=>`<div class="line"><span>${a}</span>${b}</div>`).join('')}
 </article></div><article><h2>Why this score?</h2><small>LINEAR SHAP · LOG-ODDS</small><p>Classifier baseline ${DATA.w[0].toFixed(2)}. Coral raises risk, mint lowers it.</p>
 ${order.map(([v,i])=>`<div>${DATA.features[i]} <b style="float:right">${v>=0?'+':''}${v.toFixed(2)}</b></div>${bar(100*Math.abs(v)/Math.max(.01,Math.abs(order[0][0])),v>0?'warn':'good')}`).join('')}
 <details open><summary>Triggered rules</summary>${p.points.map((n,i)=>n?`<p>+${n} · ${DATA.rules[i]}</p>`:'').join('')||'<p>No rule fired.</p>'}</details></article></div>
 <div class="pair"><article><h2>What if?</h2><label>Amount ₹ <input id="amount" type="number" min="1" max="10000000" value="${r.amount}"></label><p>Test changes without editing the ledger.</p>
 ${[['new_device','Unseen device'],['new_city','Unseen city'],['new_payee','New recipient']].map(([k,v])=>`<label><input type="checkbox" id="${k}" ${r[k]?'checked':''}>${v}</label> `).join('')}
 <div id="scenario" class="big"></div></article>
 <article><h2>Analyst review</h2><select id="status" aria-label="Review outcome"><option>Escalated</option><option>Suspected fraud</option><option>Genuine</option></select><textarea id="note" maxlength="500" placeholder="Record your reasoning">${attr(review?.note||'')}</textarea><button id="save" class="primary">Save review</button> <span id="saved">${review?'Saved locally':''}</span><details><summary>Reveal simulation label</summary>${r.label?'Fraud':'Genuine'}</details></article></div>`
 bindTrace(r)
 bindReport(r,p)
 $('caseNetwork').onclick=openNetwork
 $('printReport').onclick=printCase
 if(review)$('status').value=review.status
 function compare(){
  const v=+$('amount').value
  if(!$('amount').checkValidity()||!v){$('scenario').textContent='Enter ₹1 to ₹1 crore';return}
  const next=score({...r,amount:v,new_device:$('new_device').checked,new_city:$('new_city').checked,new_payee:$('new_payee').checked})
  $('scenario').textContent=p.hybrid.toFixed(1)+' → '+next.hybrid.toFixed(1)+(next.hybrid>=limit?' · Flagged':' · Below threshold')
 }
 for(const id of ['amount','new_device','new_city','new_payee'])$(id).oninput=compare
 compare()
 $('save').onclick=()=>{
  const entry={note:$('note').value,status:$('status').value,time:new Date().toISOString(),threshold:limit}
  reviews[r.id]={...entry,history:[...(reviews[r.id]?.history||(reviews[r.id]?[reviews[r.id]]:[])),entry]}
  showAudit(r)
  try{localStorage.fraudlens=JSON.stringify(reviews);$('saved').textContent='Saved locally'}catch{$('saved').textContent='Saved in memory only'}
 }
}
function report(){
 const m=metrics(limit),b=DATA.report.rules
 $('report').innerHTML=`<div class="grid">${card('TEST PAYMENTS','8,356','Days 76–90')}${card('SIMULATED FRAUD','167','2.0% of test payments')}${card('FALSE ALARMS',m.fp,'Genuine payments flagged','warn')}${card('FRAUD CAUGHT',m.tp,'Of 167 fraud labels','good')}</div>
 <article><div class="lensRow"><b>Full test period · ${m.tp+m.fp} alerts at cutoff ${limit}</b><button id="exportAlerts">Export alerts as CSV ↓</button></div><p>Includes all qualifying test payments, even those still waiting to replay. Review notes and labels are excluded.</p></article>${comparison()}${performancePanel(m,b)}<div class="pair"><article><h2>Rules vs hybrid</h2><p>Blue · rules at ${b.threshold} &nbsp; Mint · hybrid at ${limit}</p>
 ${['precision','recall','f1','auc'].map(k=>{const v=k==='auc'?DATA.report.hybrid.auc:m[k];return `<div class="line"><span>${k==='auc'?'PR-AUC':k.toUpperCase()}</span><b class="blue">${pct(b[k])}</b><b class="good">${pct(v)}</b></div>${bar(b[k]*100,'blue')}${bar(v*100,'good')}`}).join('')}</article>
 <article><h2>Confusion matrix</h2><table><tr><th>Decision</th><th>Fraud</th><th>Genuine</th></tr><tr><td>Alert</td><td class="good">${m.tp}</td><td class="warn">${m.fp}</td></tr><tr><td>Pass</td><td class="warn">${m.fn}</td><td>${m.tn}</td></tr></table>
 <h2>Benchmark</h2><p>At validation-selected thresholds, hybrid caught 141 frauds vs 123 with rules alone. False alarms rose from 62 to 103. F1 fell from 69.9% to 68.6%.</p>
 <p>Days 1–60 trained the classifier and forest. Days 61–75 selected the thresholds using an assumed cost of five false alarms per missed fraud. PR-AUC summarizes the full curve and stays fixed as the slider moves.</p>
 <p>Only synthetic data was evaluated. This is a simulation, not evidence of banking performance.</p></article></div>${impact()}`
 drawComparison();$('exportAlerts').onclick=downloadAlerts
 calculateImpact()
}
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-i]'),nav=e.target.closest('[data-page]')
 if(link){backStack=[];openCase(+link.dataset.i)}
 if(nav)show(nav.dataset.page)
})
$('play').onclick=()=>{
 if(timer){pause();return}
 clearSlice();if(end>=rows.length){end=1;current=0;backStack=[]}
 show('desk');$('play').textContent='Ⅱ Pause replay'
 timer=setInterval(()=>{if(end<rows.length){end++;desk()}if(end===rows.length)pause()},+$('speed').value)
}
$('speed').onchange=()=>{if(timer){pause();$('play').click()}}
$('restart').onclick=()=>{pause();clearSlice();$('search').value='';$('filter').value='All payments';end=1;current=0;backStack=[];desk()}
$('search').oninput=$('filter').onchange=()=>{count=30;list()}
$('more').onclick=()=>{count+=30;list()}
$('openMap').onclick=openNetwork
$('example').onclick=()=>{backStack=[];openCase(examples[0])}
$('cut').oninput=()=>{limit=+$('cut').value;updateThreshold();if(page==='case')$('amount').oninput();else if(page==='report')report();else if(page==='lab')simulate();else desk()}
$('latency').textContent='Scoring on this device · '+(scoringMs*1000/rows.length).toFixed(2)+' µs/payment on average · '+scoringMs.toFixed(1)+' ms for '+rows.length.toLocaleString('en-IN')+' payments · excludes loading and rendering'
$('reset').textContent='Suggested cutoff · '+DATA.report.hybrid.threshold+' (lowest validation cost)'
$('reset').onclick=()=>{$('cut').value=DATA.report.hybrid.threshold;$('cut').oninput()}
