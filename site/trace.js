// The view is time-bounded. A graph edge always references a ledger row.
let traceTimer, backStack=[]
function stopTrace(){
 clearInterval(traceTimer)
 traceTimer=null
 if($('runTrace')) $('runTrace').textContent='▶ Replay transfers'
}
function priorTransfers(account,until,seconds,side){
 const out=[],cutoff=rows[until].t-seconds
 for(let i=until-1;i>=0&&rows[i].t>=cutoff;i--){
   if(rows[i][side]===account) out.push(i)
 }
 return out.reverse()
}
function tracePanel(r){
 const ids=priorTransfers(r.user,current,3600,'target')
 const previous=priorTransfers(r.target,current,86400,'target').reverse()
 return `<article class="trace">
 <h2>Follow the money <small>01 / TRANSFER NETWORK</small></h2>
 <div class="line"><span>Credits in the last hour</span><b class="good">${money(r.inflow)}</b></div>
 <div class="line"><span>Selected payment</span><b>${money(r.amount)}</b></div>
 <div class="top traceTools"><button id="runTrace">▶ Replay transfers</button>
 <input type="range" aria-label="Transfer timeline" id="frame" min="0" max="${ids.length}" value="${ids.length}" ${ids.length?'':'disabled'}>
 <span id="step"></span></div>
 <div id="network" class="net scroll"></div><div id="caption" aria-live="polite"></div>
 <div class="traceTools controls"><button id="prevLink">← Previous transfer</button><button id="nextLink">Next transfer →</button><button id="expandGraph">Explore connections</button></div>
 <div id="branches" hidden></div>
 <p>Arrows show observed transfers in the replay. Similar amounts do not prove the origin of funds. Account history can include earlier training days.</p>
 <details><summary>Other credits to ${r.target} · previous 24 hours (${previous.length})</summary>
 ${previous.map(i=>transferLine(i)).join('')||'<p>No earlier credits in this window.</p>'}</details>
 </article>`
}
function transferLine(i){
 const x=rows[i]
 return `<div class="line">${i===current?'<b>'+x.id+'</b>':'<button data-trace="'+i+'">'+x.id+' ↗</button>'}<span>${x.user} → ${x.target}<br><small>${stamp(x.t)}</small></span><b>${money(x.amount)}</b>${risk(i)}</div>`
}
function bindTrace(r){
 const ids=priorTransfers(r.user,current,3600,'target')
 const sequence=[...ids,current],last=ids.length
 const frame=$('frame')
 function paint(k){
  frame.value=k
  const visible=ids.slice(0,k+1),active=sequence[k],x=rows[active]
  const h=Math.max(192,64*ids.length+28),mid=h/2
  $('step').textContent=(k+1)+' / '+sequence.length
  $('prevLink').disabled=k===0
  $('nextLink').disabled=k===last
  const sum=visible.reduce((n,i)=>n+rows[i].amount,0)
  $('network').innerHTML=`<svg viewBox="0 0 670 ${h}" role="group" aria-label="Incoming credits and selected outgoing payment">
   <defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L6 3L0 6Z" fill="#69e8cc"/></marker></defs>
   ${visible.map((i,j)=>{
     const s=rows[i],y=h*(j+.5)/ids.length
     return `<path class="wire ${i===active?'pulse':''}" stroke-width="${1+5*s.amount/Math.max(1,r.inflow)}" d="M150 ${y} C215 ${y} 210 ${mid} 272 ${mid}"/>
      <g data-trace="${i}" tabindex="0" role="button" aria-label="Investigate ${s.id}"><title>${stamp(s.t)} · ${s.id} · open transfer</title>
      <rect x="8" y="${y-24}" width="141" height="48" rx="10" class="${i===active?'focusBox':''}"/>
      <text x="20" y="${y-5}">${s.user} ↗</text><text x="20" y="${y+14}">${money(s.amount)}</text></g>`
   }).join('')}
   ${ids.length?'':`<text x="12" y="${mid}">No visible credits</text>`}
   <rect x="278" y="${mid-37}" width="134" height="74" rx="14" class="focusBox"/>
   <text x="345" y="${mid-12}" text-anchor="middle">${r.user}</text>
   <text x="345" y="${mid+13}" text-anchor="middle">${money(sum)} in</text>
   ${k===last?`<path d="M412 ${mid}H533" class="wire pulse" stroke-width="3"/><text x="472" y="${mid-14}" text-anchor="middle">${money(r.amount)}</text><rect x="539" y="${mid-24}" width="122" height="48" rx="10"/><text x="600" y="${mid+4}" text-anchor="middle">${r.target}</text>`:''}
   </svg>`
  $('caption').innerHTML=`<small>${k===last?'SELECTED PAYMENT':'INCOMING CREDIT'} · RISK / 100</small>${transferLine(active)}`
  if(k===last)stopTrace()
 }
 $('runTrace').disabled=!last
 $('runTrace').onclick=()=>{
   if(traceTimer){stopTrace();return}
   if(+frame.value===last)paint(0)
   $('runTrace').textContent='Ⅱ Pause'
   traceTimer=setInterval(()=>paint(+frame.value+1),1250)
 }
 frame.oninput=()=>{stopTrace();paint(+frame.value)}
 for(const [id,delta] of [['prevLink',-1],['nextLink',1]])$(id).onclick=()=>{stopTrace();paint(+frame.value+delta)}
 $('expandGraph').onclick=()=>{
   stopTrace();paint(last)
   const el=$('branches')
   el.hidden=!el.hidden
   $('expandGraph').textContent=el.hidden?'Explore connections':'Hide connections'
   el.innerHTML='<p>One step upstream · previous 24 hours before each credit</p>'+ (ids.map(i=>{
    const src=rows[i],parents=priorTransfers(src.user,i,86400,'target')
    return `<details open><summary>${src.user} → ${r.user} · ${money(src.amount)}</summary>${parents.map(transferLine).join('')||'<p>No earlier credit in this window.</p>'}</details>`
   }).join('')||'<p>No incoming links to expand.</p>')
 }
 paint(last)
}
function radar(r){
 const prior=priorTransfers(r.user,current,90*86400,'user').map(i=>rows[i])
 const labels=['Spend','Velocity','Device','City','Recipient','Night']
 const values=x=>[Math.min(1,x.amount/x.mean/5),Math.min(1,x.recent/3),+x.new_device,+x.new_city,+x.new_payee,+(x.t%86400<21600)]
 const now=values(r),mean=now.map((_,j)=>prior.reduce((sum,x)=>sum+values(x)[j],0)/Math.max(1,prior.length))
 const pos=(i,v)=>[200+v*96*Math.sin(i*Math.PI/3),132-v*96*Math.cos(i*Math.PI/3)]
 const shape=arr=>arr.map((n,i)=>pos(i,n).join(',')).join(' ')
 const ring=d=>shape(now.map(()=>d))
 return `<div class="radar"><h2>Behaviour fingerprint</h2>
 <svg class="chart" viewBox="0 0 400 265" aria-label="Behaviour compared with prior replay payments">
 ${[.25,.5,.75,1].map(n=>`<polygon points="${ring(n)}" stroke="#33475f" fill="none"/>`).join('')}
 ${labels.map((l,i)=>`<path d="M200 132L${pos(i,1)}" stroke="#33475f"/><text x="${pos(i,1.28)[0]}" y="${pos(i,1.28)[1]+4}" text-anchor="middle">${l}</text>`).join('')}
 ${prior.length?`<polygon points="${shape(mean)}" stroke="#52e3bf" fill="#52e3bf33" stroke-width="2"/>`:''}
 <polygon points="${shape(now)}" stroke="#ff907f" fill="#ff907f22" stroke-width="2"/>
 ${now.map((n,i)=>`<circle cx="${pos(i,n)[0]}" cy="${pos(i,n)[1]}" r="3" fill="#ff907f"><title>${labels[i]} · ${pct(n)}</title></circle>`).join('')}</svg>
 <span class="warn">● Selected</span> &nbsp; <span class="good">${prior.length?'● Mean of '+prior.length+' earlier replay payments':'No earlier payments in replay'}</span>
 <details><summary>How to read this chart</summary><p>Spend reaches the edge at 5× usual. Velocity reaches it at 3 prior payments in 5 minutes. Other axes show unseen device, city or recipient, and activity before 6 AM. The historical line averages these indicators. The chart is descriptive, not a score.</p></details></div>`
}
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-trace]')
 if(link){backStack.push(current);openCase(+link.dataset.trace)}
 if(e.target.closest('#backCase')&&backStack.length)openCase(backStack.pop())
})
document.addEventListener('keydown',e=>{
 const link=e.target.closest('g[data-trace]')
 if(link&&['Enter',' '].includes(e.key)){e.preventDefault();backStack.push(current);openCase(+link.dataset.trace)}
})
function showAudit(r){
 const saved=reviews[r.id]
 $('audit').innerHTML=(saved?.history||(saved?[saved]:[])).slice().reverse().map(e=>
  `<p><b>${attr(e.status)}</b> · ${attr(e.time)}<br>${attr(e.note)}</p>`).join('')||'<p>No reviews yet.</p>'
}
function bindReport(r,p){
 $('saved').parentElement.insertAdjacentHTML('beforeend','<details><summary>Review history</summary><div id="audit"></div></details><button id="download">↓ Download case report</button>')
 showAudit(r)
 $('download').onclick=()=>{
  const report={case:r.id,scope:'Simulated payment. Scores support manual review only. Inbound transfers cannot prove fund origin.',
   transaction:r,decision:{threshold:limit,alert:p.hybrid>=limit,risk:p.hybrid,classifier:p.classifier,isolation:p.isolation,rules:p.rules},
   rulePoints:Object.fromEntries(DATA.rules.map((k,i)=>[k,p.points[i]])),
   classifierBaselineLogOdds:DATA.w[0],shapLogOdds:Object.fromEntries(DATA.features.map((k,i)=>[k,p.phi[i]])),
   incomingReplayCredits:priorTransfers(r.user,current,3600,'target').map(i=>rows[i]),
   savedReview:reviews[r.id]||null}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  a.download='FraudLens-'+r.id+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
}
