// These lenses describe model output. They never change the ledger or weights.
const lensNames=['spending relative to the usual amount','recent payment count','device history','city history','recipient history','time of day','recent senders','outflow after credits','the recipient’s sender count']
const hindiNames=['सामान्य खर्च की तुलना में राशि','हाल के भुगतानों की संख्या','डिवाइस का इतिहास','शहर का इतिहास','प्राप्तकर्ता का इतिहास','भुगतान का समय','हाल के प्रेषक','आवक के बाद भुगतान','प्राप्तकर्ता के प्रेषकों की संख्या']
function disagreement(p){
 const scores=[['Classifier',p.classifier],['Rules',p.rules],['Isolation forest',p.isolation]].sort((a,b)=>b[1]-a[1])
 const gap=scores[0][1]-scores[2][1]
 return {scores,gap,high:gap>=40}
}
function evidence(r,p){
 const support=p.points.flatMap((v,i)=>v?[DATA.rules[i]+' (+'+v+')']:[])
 const counter=[]
 if(r.prior){
  if(!r.new_device)counter.push('This device has appeared before.')
  if(!r.new_city)counter.push('This city is familiar to the sender.')
  if(!r.new_payee)counter.push('The sender has paid this recipient before.')
  if(r.amount<=r.mean*2)counter.push('The amount is within twice the historical mean.')
 }
 if(r.recent<3)counter.push('No burst of three prior payments in five minutes.')
 if(!p.points[5])counter.push('The payment falls outside the midnight–6 AM rule.')
 const ask=[]
 if(r.new_device||r.new_city)ask.push('Confirm the device or travel history through a trusted customer contact.')
 if(r.inflow&&r.senders>1)ask.push('Ask whether the recent credits were pooled for a shared expense. Amounts alone cannot establish fund origin.')
 if(p.points[0]||r.new_payee)ask.push('Check the invoice and independently verify the intended recipient.')
 if(!r.prior)ask.push('No prior payments were available. The amount baseline uses a ₹1,800 fallback.')
 if(!ask.length)ask.push('Confirm the purpose with the customer before escalating an unusual transfer.')
 return {support,counter,ask}
}
function explainPayment(r,p,mode){
 const top=p.phi.map((v,i)=>({i,v})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0]
 const s=p.hybrid.toFixed(2),flag=p.hybrid>=limit
 if(mode==='hi')return `${r.id} में ${money(r.amount)} का भुगतान हुआ। जोखिम स्कोर 100 में से ${s} है। ${limit} की सीमा पर ${flag?'समीक्षा का संकेत मिला।':'कोई अलर्ट नहीं आया।'} ${r.prior?'राशि सामान्य औसत की '+(r.amount/r.mean).toFixed(1)+' गुना है।':'पहले का भुगतान इतिहास नहीं है।'} पिछले एक घंटे में ${r.senders} लोगों से ${money(r.inflow)} आए। मॉडल पर सबसे बड़ा असर ${hindiNames[top.i]} का था, जिससे स्कोर ${top.v>0?'बढ़ा':'घटा'}। यह धोखाधड़ी का प्रमाण नहीं है।`
 if(mode==='analyst')return `${r.id} · ${s}/100 · ${flag?'Flagged':'Below cutoff'} at ${limit}. Classifier ${(p.classifier*.6).toFixed(2)} + rules ${(p.rules*.25).toFixed(2)} + isolation ${(p.isolation*.15).toFixed(2)} weighted points. Largest absolute linear SHAP term: ${DATA.features[top.i]} (${top.v>=0?'+':''}${top.v.toFixed(3)} classifier log-odds). ${r.prior} earlier payments, ${r.recent} in five minutes, ${r.reach} prior senders to the recipient.`
 return `${r.id} scored ${s} out of 100. ${flag?'It crossed':'It stayed below'} the review cutoff of ${limit}. ${r.prior?'The '+money(r.amount)+' payment is '+(r.amount/r.mean).toFixed(1)+' times the usual amount.':'No prior payments were available.'} The strongest influence on the classifier was ${lensNames[top.i]}, which ${top.v>=0?'raised':'lowered'} its output. ${p.points.some(Boolean)?'Rules picked up '+DATA.rules.filter((_,i)=>p.points[i]).join(', ').toLowerCase()+'.':'No rule fired.'} The score alone cannot establish fraud.`
}
function lensMenu(){
 const d=disagreement(predictions[current])
 return `<button id="challenge">Challenge AI decision</button><button id="historyLens">Time machine</button><button id="gapLens" class="${d.high?'warn':'blue'}" title="Highest minus lowest component score">${d.high?'High disagreement':'Engine spread'} · ${d.gap.toFixed(1)} pts</button>`
}
function lensDialog(title){
 pause();stopTrace()
 const dlg=document.createElement('dialog')
 dlg.className='lensDialog'
 dlg.innerHTML=`<div class="lensTop"><div><small>FRAUDLENS / ${rows[current].id}</small><h2>${title}</h2></div><button aria-label="Close panel">Close ✕</button></div><div class="lensBody"></div>`
 dlg.querySelector('button').onclick=()=>dlg.close()
 dlg.onclose=()=>dlg.remove()
 document.body.append(dlg);dlg.showModal()
 return dlg
}
function challenge(mode='simple',focusGap=false){
 const r=rows[current],p=predictions[current],d=disagreement(p),e=evidence(r,p)
 const dlg=lensDialog('Challenge the decision')
 const items=arr=>'<ul>'+arr.map(s=>'<li>'+s+'</li>').join('')+'</ul>'
 dlg.querySelector('.lensBody').innerHTML=`<div class="lensRow"><b>${money(r.amount)} · ${p.hybrid.toFixed(2)} / 100</b>
 <select aria-label="Explanation language" id="lensMode"><option value="simple">Simple English</option><option value="analyst">Analyst</option><option value="hi">हिन्दी</option></select></div>
 <p id="lensCopy"></p>
 <div class="lensCols"><div><b class="warn">Reasons to look closer</b>${items(e.support.length?e.support:['No explicit rule fired. Inspect the classifier and anomaly signals.'])}</div>
 <div><b class="good">Reasons to question the alert</b>${items(e.counter.length?e.counter:['No reassuring pattern found in the available checks.'])}</div></div>
 <h3>What to verify next</h3>${items(e.ask)}
 <p>These checks revisit the original evidence. They are not an independent model or a fraud verdict. Rule points above are raw, before capping and weighting.</p>
 <div class="lensBlock" id="gapBlock"><h2>${d.high?'High disagreement':'Engine comparison'} <span>${d.gap.toFixed(1)} pt spread</span></h2>
 ${d.scores.map(([name,v],i)=>`<div class="lensRow">${name}<b>${v.toFixed(2)}</b></div>${bar(v,['blue','good','warn'][i])}`).join('')}
 <p>We highlight a gap of 40 points or more between the highest and lowest unweighted outputs. These engines use different scales. The gap suggests where to look, not how certain the prediction is.</p></div>`
 $('lensMode').value=mode
 $('lensMode').onchange=()=>{$('lensCopy').lang=$('lensMode').value==='hi'?'hi':'en';$('lensCopy').textContent=explainPayment(r,p,$('lensMode').value)}
 $('lensMode').onchange()
 if(focusGap)$('gapBlock').scrollIntoView({block:'end'})
}
function timeline(){
 const account=rows[current].user,ids=[]
 for(let i=0;i<=current;i++)if(rows[i].user===account||rows[i].target===account)ids.push(i)
 const dlg=lensDialog('Time machine · '+account)
 const first=ids.findIndex(i=>rows[i].user===account&&predictions[i].hybrid>=limit)
 dlg.querySelector('.lensBody').innerHTML=`<p>Each point is a recorded payment involving this account up to the selected case. Scores belong to payments, not the account. Only replay days are available.</p>
 <div id="historyPoints"></div><div class="lensRow"><small>● INCOMING &nbsp; ◆ OUTGOING</small><span id="position"></span></div>
 <input type="range" aria-label="Event in account history" id="when" min="0" max="${ids.length-1}" value="${ids.length-1}">
 <div class="lensRow"><button id="earlier">← Earlier</button><button id="runHistory">▶ Replay</button><button id="later">Later →</button><button id="firstFlag" ${first<0?'disabled':''}>First outgoing alert</button></div>
 <div id="historyEvent"></div><button id="inspectPast" class="primary">Investigate this transfer ↗</button>`
 let k=ids.length-1,clock
 const X=j=>ids.length===1?320:30+580*j/(ids.length-1),Y=n=>155-1.3*n
 function stop(){clearInterval(clock);clock=null;dlg.querySelector('#runHistory').textContent='▶ Replay'}
 dlg.addEventListener('close',stop)
 function paint(j){
  k=j;const i=ids[k],r=rows[i],p=predictions[i],out=r.user===account
  $('when').value=k;$('earlier').disabled=k===0;$('later').disabled=k===ids.length-1
  $('position').textContent=(k+1)+' / '+ids.length
  const visible=ids.slice(0,k+1)
  $('historyPoints').innerHTML=`<svg class="chart" viewBox="0 0 640 180" aria-label="Risk scores through the selected event"><path d="M30 25H610M30 155H610" stroke="#34495f"/><text x="0" y="28">100</text><text x="10" y="158">0</text><path stroke="#ffbb61" stroke-dasharray="6 5" d="M30 ${Y(limit)}H610"/><text x="35" y="${Y(limit)-6}">cutoff ${limit}</text><polyline points="${visible.map((a,z)=>X(z)+','+Y(predictions[a].hybrid)).join(' ')}" stroke="#698aaf" stroke-width="2" fill="none"/>
  ${visible.map((a,z)=>{const v=predictions[a].hybrid;return `<g data-event="${z}" transform="translate(${X(z)},${Y(v)})" fill="${v>=limit?'#ff907f':'#52e3bf'}" style="cursor:pointer"><title>${rows[a].id} · ${money(rows[a].amount)} · ${v.toFixed(1)}</title>${z===k?'<circle r="12" fill="none" stroke="white"/>':''}${rows[a].user===account?'<path d="M0 -7L7 0L0 7L-7 0Z"/>':'<circle r="6"/>'}</g>`}).join('')}</svg>`
  const credits=visible.filter(a=>rows[a].target===account&&rows[a].t>=r.t-3600)
  const received=credits.reduce((s,a)=>s+rows[a].amount,0)
  $('historyEvent').innerHTML=`<div class="lensBlock"><small>${stamp(r.t)} IST · ${r.id} · ${out?'OUTGOING':'INCOMING'}</small><div class="lensRow"><strong>${money(r.amount)}</strong><b>${risk(i)} / 100</b></div><p>${r.user} → ${r.target} · ${r.method}</p><b>${account} received ${money(received)} in the preceding replay hour through this event.</b><p>Sender rules · ${DATA.rules.filter((_,z)=>p.points[z]).join(' · ')||'None triggered'}</p></div>`
  $('inspectPast').disabled=i===current
  if(k===ids.length-1)stop()
 }
 $('historyPoints').onclick=e=>{const pt=e.target.closest('[data-event]');if(pt){stop();paint(+pt.dataset.event)}}
 $('when').oninput=()=>{stop();paint(+$('when').value)}
 $('earlier').onclick=()=>{stop();paint(k-1)}
 $('later').onclick=()=>{stop();paint(k+1)}
 $('firstFlag').onclick=()=>{stop();paint(first)}
 $('runHistory').disabled=ids.length===1
 $('runHistory').onclick=()=>{
  if(clock){stop();return}
  if(k===ids.length-1)paint(0)
  $('runHistory').textContent='Ⅱ Pause'
  clock=setInterval(()=>{if(!dlg.open){stop();return}paint(k+1)},1100)
 }
 $('inspectPast').onclick=()=>{stop()
  if(page==='case'&&$('note').value!==(reviews[rows[current].id]?.note||'')){
   $('inspectPast').textContent='Save your current review note first'
   return
  }
  dlg.close();backStack.push(current);openCase(ids[k])}
 paint(k)
}
let fee=50,recovery=50
function impact(){
 const totals={exposure:0,flagged:0,missed:0,genuine:0,alerts:0}
 rows.forEach((r,i)=>{
  const flag=predictions[i].hybrid>=limit
  if(flag)totals.alerts++
  if(r.label){totals.exposure+=r.amount;totals[flag?'flagged':'missed']+=r.amount}
  else if(flag)totals.genuine+=r.amount
 })
 return `<article class="impact"><div class="lensRow"><h2>Financial impact simulator</h2><small>8,356 TEST PAYMENTS · CUTOFF ${limit}</small></div>
 <p>Ground-truth labels are used here for retrospective evaluation only. Each simulated fraud is assumed to expose its full amount.</p>
 <div class="lensCols"><div><small>FLAGGED FRAUD VALUE</small><strong class="good">${money(totals.flagged)}</strong>of ${money(totals.exposure)} total exposure</div>
 <div><small>MISSED FRAUD VALUE</small><strong class="warn">${money(totals.missed)}</strong>${money(totals.genuine)} in genuine payments also flagged</div></div>
 <div class="lensRow"><label>Cost per alert ₹ <input type="number" min="0" max="100000" step="1" id="fee" value="${fee}"></label>
 <label>Assumed recovery <input type="range" min="0" max="100" id="recovery" value="${recovery}"><output id="recoveryLabel"></output></label></div>
 <div id="impactResult" data-value="${totals.flagged}" data-alerts="${totals.alerts}" aria-live="polite"></div>
 <p>This scenario assumes some flagged fraud could be recovered. No funds were blocked or recovered. Customer inconvenience, chargebacks and operating overhead are excluded.</p></article>`
}
function calculateImpact(){
 const result=$('impactResult')
 if(!result)return
 recovery=+$('recovery').value;$('recoveryLabel').textContent=recovery+'%'
 if(!$('fee').value||!$('fee').checkValidity()){result.textContent='Enter a whole rupee amount from 0 to 100,000.';return}
 fee=+$('fee').value
 const cost=fee*Number(result.dataset.alerts),gross=Math.round(Number(result.dataset.value)*recovery/100)
 result.innerHTML=`<div class="line">Review cost · ${result.dataset.alerts} alerts<b>${money(cost)}</b></div><div class="line">Hypothetical recovery<b>${money(gross)}</b></div><div class="line">Modelled net benefit<b>${gross<cost?'−':''}${money(Math.abs(gross-cost))}</b></div>`
}
document.addEventListener('input',e=>{if(['fee','recovery'].includes(e.target.id))calculateImpact()})
document.addEventListener('click',e=>{
 switch(e.target.id){
 case 'challenge':challenge();break
 case 'historyLens':timeline();break
 case 'gapLens':challenge('analyst',true);break
 }
})
