function lab(){
 const r=rows[current]
 const number=(key,label,value,min,max)=>`<label>${label}<input required id="sim-${key}" type="number" min="${min}" max="${max}" value="${value}"></label>`
 const check=(key,label)=>`<label><input id="sim-${key}" type="checkbox" ${r[key]?'checked':''}>${label}</label>`
 $('lab').innerHTML=`<article class="labIntro"><div class="top"><div><small>REFERENCE PAYMENT · ${r.id}</small><h2>${r.user} → ${r.target} · ${money(r.amount)}</h2></div>${action(current,'View original ↗')}</div>
 <p>Select a payment in Monitor, then open this lab to test variations. Changes stay outside the ledger. The threshold slider above also updates the test-period totals.</p>
 <div class="controls"><button data-preset="0">Routine purchase</button><button data-preset="1">Large purchase</button><button data-preset="2">Rapid transfers</button><button data-preset="3">Incoming funds</button></div></article>
 <div class="pair"><article><h2>Payment details <small>SIMULATION ONLY</small></h2>
 <form id="simform"><div class="labfields">
 ${number('amount','Amount (₹)',r.amount,1,10000000)}
 ${number('hour','Hour of day (0–23)',Math.floor(r.t%86400/3600),0,23)}
 ${number('recent','Prior payments · 5 min',r.recent,0,500)}
 ${number('reach','Prior senders to payee',r.reach,0,10000)}
 ${number('inflow','Credits · past hour (₹)',r.inflow,0,100000000)}
 ${number('senders','Distinct senders · hour',r.senders,0,1000)}
 </div><div class="flags">${check('new_device','Unseen device')}${check('new_city','Unseen city')}${check('new_payee','New recipient')}</div>
 <p>Usual spend stays fixed at ${money(r.mean)}. The scenario uses the same trained weights as the replay.</p>
 <button type="reset">Restore original</button></form></article>
 <article id="simout" aria-live="polite"></article></div>`
 const normal=Math.max(1,Math.round(r.mean))
 const presets=[[normal,13,0,4,0,0,0,0,0],[normal*12,14,0,7,0,0,0,0,0],[4500,2,6,95,0,0,1,1,1],[148000,10,0,15,150000,4,0,0,1]]
 for(const b of $('lab').querySelectorAll('[data-preset]')) b.onclick=()=>{
  const vals=presets[+b.dataset.preset]
  $('simform').querySelectorAll('input').forEach((el,i)=>{if(el.type==='checkbox')el.checked=!!vals[i];else el.value=vals[i]})
  simulate()
 }
 $('simform').onsubmit=e=>e.preventDefault()
 $('simform').oninput=simulate
 $('simform').onreset=()=>setTimeout(simulate,0)
 simulate()
}
function simulate(){
 const r={...rows[current]},base=predictions[current],out=$('simout')
 if(!$('simform').checkValidity()){out.textContent='Enter a whole number within the allowed range for each field.';return}
 for(const el of $('simform').querySelectorAll('input')){
  const key=el.id.slice(4)
  if(key==='hour')r.t=Math.floor(r.t/86400)*86400+3600*Number(el.value)
  else r[key]=el.type==='checkbox'?el.checked:Number(el.value)
 }
 if(Boolean(r.inflow)!==Boolean(r.senders)||r.senders>r.inflow){out.textContent='Enter both incoming funds and a sender count, or set both to zero. Each sender must contribute at least ₹1.';return}
 const p=score(r),delta=p.hybrid-base.hybrid,flag=p.hybrid>=limit
 const reasons=p.points.map((v,i)=>v?`<div class="line"><span>${DATA.rules[i]}</span>+${v}</div>`:'').join('')
 out.innerHTML=`<small>ORIGINAL → SIMULATED RISK / 100</small>
 <div class="big">${base.hybrid.toFixed(1)} → <span class="${flag?'warn':'good'}">${p.hybrid.toFixed(1)}</span></div>
 ${bar(p.hybrid,flag?'warn':'good')}
 <p>${flag?'Flagged':'Below threshold'} at ${limit} · ${delta>0?'+':''}${delta.toFixed(1)} risk points</p>
 ${[['classifier',.6],['rules',.25],['isolation',.15]].map(([key,w])=>`<div class="line"><span>${key.toUpperCase()} · ${w*100}%</span>${(base[key]*w).toFixed(1)} → <b>${(p[key]*w).toFixed(1)} pts</b></div>`).join('')}
 <h2>Triggered rules</h2>${reasons||'<p>No rules fired.</p>'}<p>Raw rule points are capped at 100 before weighting. This score is a review signal, not a probability.</p>`
}

