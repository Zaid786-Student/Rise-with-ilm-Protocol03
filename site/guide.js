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
 const saved={comparisonMetric,page,current,end,limit,backStack,timer,scroll:window.scrollY}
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
 const changedScore=i=>score({...rows[i],amount:500}).hybrid
 function compareCases(original=false){
  const target=$('tourCases')
  target.innerHTML=examples.slice(0,2).map((i,k)=>{
   const value=original?predictions[i].hybrid:changedScore(i)
   const flag=value>=reference
   return `<div class="lensBlock">
    <div class="lensRow"><b>Case ${k?'B':'A'} · ${rows[i].id}</b><small>SIMULATED · ${rows[i].label?'FRAUD':'GENUINE'}</small></div>
    <div class="lensRow"><span>${rows[i].new_device?'Unseen':'Familiar'} device · ${rows[i].reach} prior senders to payee</span><b class="${flag?'warn':'good'}">${value.toFixed(2)} · ${flag?'Review':'Below cutoff'}</b></div>
    <div style="position:relative;margin:12px 0 4px">${bar(value,flag?'warn':'good')}<i style="position:absolute;left:${reference}%;top:-4px;bottom:-4px;width:2px;background:var(--ink)"></i></div>
   </div>`
  }).join('')+`<small>AMOUNT · ${money(original?r.amount:500)} &nbsp; / &nbsp; WHITE LINE · CUTOFF ${reference}</small>`
 }
 const steps=[
  ['Monitor',`Two ${money(r.amount)} payments. One false alarm.`,`Hi, I’m Lenny, your FraudLens guide. Both payments were flagged. Which one was genuine?`,()=>{show('desk');return $('market')}],
  ['Time machine',`What happened before the ${money(r.amount)} transfer?`,`${r.senders} senders transferred ${money(r.inflow)} in the preceding hour. Rewind to inspect the earlier transfers.`,()=>{
   show('case');timeline();dialog=document.querySelector('.lensDialog');return $('historyPoints')
  }],
  ['Network','Follow the incoming money','Four credits, then a transfer ten minutes after the first deposit. The arrows show timing and direction, not proof of fraud.',()=>{
   openNetwork();dialog=$('netDialog');$('horizon').value='3600';$('horizon').onchange();return $('mapSVG')
  }],
  ['Hybrid scoring','Why did this reach review?',`The classifier, rules and isolation forest produced ${p.hybrid.toFixed(1)}/100, above the ${reference} cutoff.`,()=>{
   openLearn();dialog=$('learn');return dlgPart('.aiEngines')
  }],
  ['Linear SHAP','Which signal mattered most?',`At ${(r.amount/r.mean).toFixed(1)}× usual spending, the amount had the largest effect on the classifier. SHAP measures this contribution in log-odds.`,()=>{openLearn();dialog=$('learn');return dlgPart('.contrib')}],
  ['Engine comparison','Do the engines agree?',`The highest and lowest outputs differ by ${disagreement(p).gap.toFixed(1)} points. We highlight gaps of 40 or more for review.`,()=>{challenge('analyst');dialog=document.querySelector('.lensDialog');return $('gapBlock')}],
  ['Second opinion','Could this be a group booking?','A shared expense could explain the incoming transfers. Verify the recipient and ask the customer before deciding.',()=>{challenge();dialog=document.querySelector('.lensDialog');return dlgPart('.lensCols')}],
  ['Lenny · explanations','Explain this payment in Hindi','Switch languages without changing the score. Lenny uses scripted answers grounded in the selected payment.',()=>{challenge('hi');dialog=document.querySelector('.lensDialog');return $('lensCopy')}],
  ['Simulation lab','Same ₹500 test. Two different outcomes.',`Case A stays above ${reference}. Case B drops below it. Only the amount changed. Try Original to compare both alerts.`,()=>{
   dialog=lensDialog('Two lookalike payments')
   dlgPart('small').textContent='FRAUDLENS / WHAT IF?'
   dlgPart('.lensBody').innerHTML='<div id="tourCases"></div>'
   compareCases();return $('tourCases')
  }],
  ['Performance · PR-AUC','Which method would you choose?',()=>`Hybrid leads on PR-AUC at ${DATA.report.hybrid.auc.toFixed(3)}. At their selected cutoffs, logistic regression caught ${DATA.report.classifier.tp} frauds and hybrid caught ${DATA.report.hybrid.tp}.`,()=>{
   show('report');$('compareMetric').value='auc';$('compareMetric').onchange();return $('modelBars')
  }],
  ['Financial impact','What would 244 reviews cost?',()=>`At ${money(fee)} each, reviews cost ${money(244*fee)}. Recovery is hypothetical. After the tour, ask Lenny “Compare models” or open Case B.`,()=>{show('report');return $('impactResult')}]
 ]
 const durations=[6,5,5,5,5,4,5,5,8,6,6]
 let playing=true,remaining=5000,lastTick=0,voice=null
 function quiet(){
  if(voice){voice=null;speechSynthesis.cancel()}
  dock.classList.remove('talking');if($('narrate'))$('narrate').textContent='Listen'
 }
 function refresh(){
  $('tourPause').textContent=playing?'Pause':'Resume'
  const seconds=durations.slice(index+1).reduce((a,b)=>a+b,0)+remaining/1000
  $('tourTime').textContent=Math.ceil(seconds)+'s'
  dock.querySelector('.tourProgress').style.width=(100*(1-seconds/60))+'%'
 }
 function tick(){
  const now=performance.now()
  if(playing)remaining-=now-lastTick
  lastTick=now
  if(remaining<=0)$('tourNext').click()
  else refresh()
 }
 function freeze(){playing=false;quiet();refresh()}
 function visibility(){if(document.hidden)freeze()}
 const interval=setInterval(tick,100)
 document.addEventListener('visibilitychange',visibility)
 function tourControls(){
  remaining=durations[index]*1000;lastTick=performance.now()
  const avatar=$('botToggle').querySelector('svg').cloneNode(true)
  avatar.classList.add('host')
  dock.prepend(avatar)
  const actions=dock.querySelector('.tourActions')
  actions.insertAdjacentHTML('afterbegin',`<button id="tourPause"></button><button id="narrate">Listen</button>`)
  dock.querySelector('small').insertAdjacentHTML('afterbegin','LENNY · <span id="tourTime"></span> / ')
  $('tourPause').onclick=()=>{quiet();playing=!playing;lastTick=performance.now();refresh()}
  const extra=(label,fn)=>{
   const b=document.createElement('button');b.textContent=label
   b.onclick=()=>{freeze();fn(b);position()}
   actions.prepend(b)
  }
  if(index===1)extra('Rewind',b=>{
   const slider=$('when')
   slider.value=+slider.value>0?+slider.value-1:slider.max
   slider.oninput()
   dock.querySelector('p').textContent=$('historyEvent').querySelector('small').textContent+' · '+$('historyEvent').querySelector('strong').textContent
   b.textContent=+slider.value?'Rewind':'Latest'
  })
  if(index===7)extra('English',b=>{
   const mode=$('lensMode')
   mode.selectedIndex=(mode.selectedIndex+1)%3;mode.onchange()
   b.textContent=['Analyst','हिन्दी','English'][mode.selectedIndex]
  })
  if(index===8)extra('Original',b=>{
   const original=b.textContent==='Original'
   compareCases(original)
   b.textContent=original?'Try ₹500':'Original'
   dock.querySelector('h2').textContent=original?'Both payments were flagged':'Same ₹500 test. Two different outcomes.'
   dock.querySelector('p').textContent=original?'One genuine payment reached review. The label is known in this simulation only.':'Case B falls below the cutoff. The sender used a familiar device and the payee had fewer prior senders.'
  })
  if(index===9)extra('Recall',b=>{
   const select=$('compareMetric')
   select.value=select.value==='auc'?'recall':'auc';select.onchange()
   b.textContent=select.value==='auc'?'Recall':'PR-AUC'
   dock.querySelector('h2').textContent=select.value==='auc'?'PR-AUC across cutoffs':'Recall at validation cutoffs'
  })
  if(index===10)extra('0% recovery',b=>{
   const value=b.textContent.startsWith('0')?0:recovery
   const old=recovery
   $('recovery').value=value;calculateImpact();recovery=old
   b.textContent=value===0?'Reset':'0% recovery'
   dock.querySelector('p').textContent=`With ${value}% assumed recovery, review costs still apply. This is a simulated result.`
  })
  const read=$('narrate')
  read.hidden=!window.speechSynthesis||!window.SpeechSynthesisUtterance
  read.onclick=()=>{
   const wasReading=voice
   if(wasReading){quiet();return}
   freeze();read.textContent='Listen'

   const u=new SpeechSynthesisUtterance(index===7?$('lensCopy').textContent:dock.querySelector('p').textContent)
   u.lang=index===7&&$('lensMode').value==='hi'?'hi-IN':'en-IN'
   voice=u;read.textContent='Stop';dock.classList.add('talking')
   u.onend=u.onerror=()=>{if(voice===u){voice=null;read.textContent='Listen';dock.classList.remove('talking')}}
   try{speechSynthesis.speak(u)}catch{quiet()}
  }
  refresh()
 }

 function dlgPart(selector){return dialog.querySelector(selector)}
 function clean(){
  quiet()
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
  tourControls()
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
  clearInterval(interval);document.removeEventListener('visibilitychange',visibility)
  document.removeEventListener('keydown',key,true)
  window.removeEventListener('resize',position)
  clean();dock.remove();shield.remove()
  document.body.classList.remove('touring')
  current=saved.current;end=saved.end;backStack=saved.backStack;limit=saved.limit;$('cut').value=limit
  hours=saved.hours;zoomed=saved.zoomed;$('zoom').classList.toggle('on',zoomed);$('zoom').textContent=zoomed?'−':'＋';$('mode').value=saved.mode;$('style').value=saved.style
  for(const b of $('ranges').children)b.setAttribute('aria-pressed',+b.dataset.hours===hours)
  comparisonMetric=saved.comparisonMetric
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
 // Start speech inside the tour click so browsers can use the user gesture.
 if(!$('narrate').hidden){
  $('narrate').click()
  playing=true;lastTick=performance.now();refresh()
  if(voice)$('narrate').textContent='Mute'
 }
}
$('takeTour').onclick=startTour
