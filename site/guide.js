// Model walkthrough uses the same exported weights and predictions as Investigate.
function engineView(index){
 const r=rows[index],p=predictions[index]
 const parts=[
  ['Logistic regression',p.classifier,.60,'Learns patterns from labelled payments. Linear SHAP explains this part.'],
  ['Rule engine',p.rules,.25,'Adds points for explicit conditions, capped at 100. '+p.points.filter(Boolean).length+' rules fired here.'],
  ['Isolation forest',p.isolation,.15,DATA.trees.length+' trees trained on genuine examples. Shorter paths indicate unusual activity.']
 ]
 const logit=p.phi.reduce((s,v)=>s+v,DATA.w[0])
 const ordered=p.phi.map((v,i)=>({name:DATA.features[i],v})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))
 const peak=Math.max(.01,Math.abs(ordered[0].v))
 const split=DATA.report
 return `<div class="aiFlow">
 <div class="aiOrigin"><small>${r.id} · ${stamp(r.t)} IST</small><strong>${money(r.amount)} · ${r.method}</strong>
 <span>${r.user} → ${r.target} · ${r.city}</span></div>
 <div class="aiFeatures"><b>9 signals from the payment and prior history</b>
 <div>${r.prior?(r.amount/r.mean).toFixed(1)+'× usual amount':'No prior history'} · ${r.recent} recent payments · ${r.senders} incoming senders · ${money(r.inflow)} received in the past hour</div></div>
 <svg class="fork" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true"><path d="M300 0V16H100V32M300 16H500V32M300 16V32"/></svg>
 <div class="aiEngines">${parts.map(([label,score,w,desc],i)=>`<div style="--tone:${['#86acff','#51e2be','#f2bd70'][i]}"><b>${label}</b><div class="calc">${score.toFixed(2)} × ${w*100}%</div><strong>${(score*w).toFixed(2)} pts</strong><p>${desc}</p></div>`).join('')}</div>
 <svg class="fork" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0V16H500V0M300 0V32"/></svg>
 <div class="aiResult"><div><small>COMBINED RISK / 100</small><div class="big">${p.hybrid.toFixed(2)}</div></div>
 <div><b class="${p.hybrid>=limit?'warn':'good'}">${p.hybrid>=limit?'Flag for analyst review':'Below alert threshold'}</b><div>Current cutoff · ${limit}</div></div></div>
 <p>Points are rounded for display. A risk score of 97 does not mean a 97% chance of fraud. No real payment is blocked.</p></div>
 <div class="aiTrain"><h2>Same amount, different outcomes</h2>
 <p>Both accounts received ₹1,50,000 before sending ₹1,48,000. Labels are used only for evaluation.</p>
 <div class="bench">${examples.map((i,j)=>{
 const a=predictions[i].hybrid>=limit,f=rows[i].label
 return `<div><b>Case ${j?'B':'A'} · ${predictions[i].hybrid.toFixed(2)} / 100</b>Label · ${f?'Fraud':'Genuine'}<br><strong class="${a===Boolean(f)?'good':'warn'}">${a?(f?'Fraud caught':'False alarm'):(f?'Missed fraud':'Correctly below cutoff')}</strong></div>`
 }).join('')}</div>
 <p>An unusual pattern deserves investigation. It cannot establish a person's intent.</p></div><div class="aiExplain"><h2>Why did the classifier move?</h2>
 <p>Each bar shows a feature’s contribution relative to the training average. Mint lowers the classifier output and coral raises it. These are log-odds, separate from the weighted points above.</p>
 <div class="contrib">${ordered.map(({name,v})=>`<div><span>${name}</span><div class="zero"><i style="width:${Math.abs(v)/peak*50}%;${v<0?'right:50%;background:#52e3bf':'left:50%;background:#ff897c'}"></i></div><b>${v>=0?'+':''}${v.toFixed(3)}</b></div>`).join('')}</div>
 <details><summary>Check the SHAP calculation</summary><p>For each signal we multiply its learned coefficient by its deviation from the training mean. This gives exact interventional SHAP values for the linear model on its log-odds scale.</p>
 <p>Baseline ${DATA.w[0].toFixed(3)} + contributions (${(logit-DATA.w[0]).toFixed(3)}) = ${logit.toFixed(3)}. Applying the logistic function and scaling to 100 gives ${p.classifier.toFixed(2)}.</p></details>
 <details><summary>Which rules fired?</summary>${p.points.map((n,i)=>n?`<div class="line">${DATA.rules[i]}<b>+${n}</b></div>`:'').join('')||'No rules fired.'}</details></div>
 <div class="aiTrain"><h2>How we tested it</h2><p>50,220 simulated transactions in time order. Fraud labels are excluded from input features. Replay uses the fitted model in your browser.</p>
 <div class="timeSplit"><div>Train · 60 days<b>33,526</b></div><div>Validate · 15 days<b>8,338</b></div><div>Test · 15 days<b>8,356</b></div></div>
 <p>We selected cutoffs on validation data, counting one missed fraud as five false alarms. The results below use those frozen cutoffs.</p>
 <div class="bench">${[['Rules',split.rules],['Hybrid',split.hybrid]].map(([name,v])=>`<div><b>${name} at ${v.threshold}</b><div>${v.tp} / 167 frauds caught</div>${bar(v.recall*100,'good')}<div>${v.fp} / 8,189 false alarms</div></div>`).join('')}</div>
 <p>Hybrid caught ${split.hybrid.tp-split.rules.tp} additional frauds and raised ${split.hybrid.fp-split.rules.fp} more false alarms. Results apply only to this simulation.</p></div>`
}
function openLearn(){
 pause();stopTrace()
 const dlg=document.createElement('dialog')
 dlg.id='learn'
 dlg.setAttribute('aria-label','How our AI works')
 dlg.innerHTML=`<div class="learnHead"><div><small>FRAUDLENS AI / MODEL GUIDE</small><h2>How our AI works</h2></div><button id="closeLearn">Close ✕</button></div>
 <div class="guidePick"><button data-pick="${current}">Selected payment</button><button data-pick="${examples[0]}">Case A</button><button data-pick="${examples[1]}">Case B</button></div>
 <div id="math"></div>`
 document.body.append(dlg)
 function choose(btn){
  for(const b of dlg.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',b===btn)
  $('math').innerHTML=engineView(+btn.dataset.pick)
 }
 dlg.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>choose(b))
 choose(dlg.querySelector('[data-pick]'))
 $('closeLearn').onclick=()=>dlg.close()
 dlg.onclose=()=>dlg.remove()
 dlg.showModal()
}
$('howAI').onclick=openLearn
function startTour(){
 const saved={page,current,end,limit,backStack,timer,scroll:window.scrollY}
 const stash={}
 pause();stopTrace()
 // Keep live controls, draft notes and event handlers intact during the walkthrough.
 for(const id of ['case','report','lab']){
  stash[id]=Array.from($(id).childNodes)
  $(id).replaceChildren()
 }
 let index=0,dialog=null,highlight=null
 const anchor=examples[0],r=rows[anchor],p=predictions[anchor]
 const dock=document.createElement('div')
 dock.id='tourDock'
 dock.setAttribute('role','region')
 dock.setAttribute('aria-label','Guided tour')
 const shield=document.createElement('div')
 shield.id='tourShield'
 document.body.append(shield,dock)
 const reference=DATA.report.hybrid.threshold
 const steps=[
  ['Monitor','Spot the change','The green curve tracks all payments. Coral tracks those above the alert cutoff. The spike at the right includes our ₹1,48,000 example. Outside the tour, click a point to filter the stream.',()=>{show('desk');return $('market')}],
  ['Investigation','Follow the ₹1,48,000 transfer','Four senders paid ₹1,50,000 into one account shortly before this transfer. That timing is worth checking. A group booking could look similar.',()=>{show('case');return $('network')}],
  ['Network','See who paid whom','Each arrow represents transfers in one direction. The six accounts shown here include four sources, the account under review and its recipient. Select a node after the tour to explore its history.',()=>{
   openNetwork();dialog=$('netDialog');$('horizon').value='3600';$('horizon').onchange();return $('mapSVG')
  }],
  ['How our AI works','Three signals, one decision',`The classifier, rules and isolation forest combine to give ${p.hybrid.toFixed(1)} out of 100. At the demo cutoff of ${reference}, this payment goes to a human for review.`,()=>{
   openLearn();dialog=$('learn');return dlgPart('.aiEngines')
  }],
  ['Explainability','Read the evidence','The longest bar has the biggest influence on this classifier prediction. Coral raises the score and mint lowers it. SHAP explains only the classifier, which carries 60% of the final weight.',()=>{openLearn();dialog=$('learn');return dlgPart('.contrib')}],
  ['Simulation lab','Change one fact',()=>`We changed just the amount to ₹500. The score moved from ${p.hybrid.toFixed(1)} to ${score({...r,amount:500}).hybrid.toFixed(1)}. Other signals still matter. The original ledger stays unchanged.`,()=>{
   show('lab');$('sim-amount').value=500;simulate();return $('simout')
  }],
  ['Performance','See the cost of catching more fraud','Across 8,356 unseen simulated payments, hybrid caught 18 more frauds than rules alone but raised 41 more false alarms. Change the threshold after the tour to explore that trade-off.',()=>{show('report');return $('report').querySelector('.columns article') || $('report').querySelector('article')}]
 ]
 function dlgPart(selector){return dialog.querySelector(selector)}
 function clean(){
  highlight?.classList.remove('tourFocus')
  document.body.append(dock,shield)
  if(dialog){dialog.close();dialog.remove();dialog=null}
 }
 function position(){
  if(!highlight)return
  const avail=innerHeight-dock.offsetHeight-36
  const target=highlight.getBoundingClientRect()
  const offset=target.top-Math.max(12,(avail-target.height)/2)
  if(dialog)dialog.scrollTop+=offset
  else window.scrollBy(0,offset)
 }
 function step(){
  clean()
  const [name,title,copy,run]=steps[index]
  highlight=run()
  if(dialog){
   dialog.classList.add('tourDialog')
   dialog.addEventListener('cancel',e=>{e.preventDefault();finish()},{once:true})
   dialog.append(shield,dock)
  }
  highlight.classList.add('tourFocus')
  dock.innerHTML=`<div class="tourCopy" aria-live="polite"><small>STEP ${index+1} OF ${steps.length} &nbsp; / &nbsp; ${name.toUpperCase()}</small><h2>${title}</h2><p>${typeof copy==='function'?copy():copy}</p></div>
  <div class="tourActions"><button id="tourExit">Exit</button><button id="tourBack" ${index?'':'disabled'}>Back</button><button class="primary" id="tourNext">${index===steps.length-1?'Finish':'Next →'}</button></div>
  <div class="tourProgress" style="width:${100*(index+1)/steps.length}%"></div>`
  $('tourExit').onclick=finish
  $('tourBack').onclick=()=>{if(index){index--;step()}}
  $('tourNext').onclick=()=>{if(index===steps.length-1)finish();else{index++;step()}}
  $('tourNext').focus({preventScroll:true})
  position()
 }
 function key(e){
  if(!['Escape','ArrowLeft','ArrowRight','Tab'].includes(e.key))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.key==='Escape')finish()
  else if(e.key==='ArrowLeft')$('tourBack').click()
  else if(e.key==='ArrowRight')$('tourNext').click()
  else{
   const buttons=[...dock.querySelectorAll('button:not(:disabled)')]
   buttons[(buttons.indexOf(document.activeElement)+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
  }
 }
 function finish(){
  document.removeEventListener('keydown',key,true)
  window.removeEventListener('resize',position)
  clean();dock.remove();shield.remove()
  document.body.classList.remove('touring')
  current=saved.current;end=saved.end;backStack=saved.backStack;limit=saved.limit;$('cut').value=limit
  hours=saved.hours;zoomed=saved.zoomed;$('zoom').classList.toggle('on',zoomed);$('zoom').textContent=zoomed?'−':'＋';$('mode').value=saved.mode;$('style').value=saved.style
  for(const b of $('ranges').children)b.setAttribute('aria-pressed',+b.dataset.hours===hours)
  show(saved.page)
  for(const id of Object.keys(stash))$(id).replaceChildren(...stash[id])
  $('takeTour').focus({preventScroll:true});window.scrollTo(0,saved.scroll)
  if(saved.timer)$('play').click()
 }
 Object.assign(saved,{hours,zoomed,mode:$('mode').value,style:$('style').value})
 current=anchor;end=anchor+1;backStack=[];limit=reference;$('cut').value=limit
 hours=24;zoomed=false;$('zoom').classList.remove('on');$('zoom').textContent='＋';$('mode').value='value';$('style').value='curve'
 for(const b of $('ranges').children)b.setAttribute('aria-pressed',+b.dataset.hours===hours)
 document.body.classList.add('touring')
 document.addEventListener('keydown',key,true)
 window.addEventListener('resize',position)
 step()
}
$('takeTour').onclick=startTour
