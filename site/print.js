function printCase(){
 pause();stopTrace()
 const r=rows[current],p=predictions[current],review=reviews[r.id]
 const entries=review?.history||(review?[review]:[])
 const inbound=priorTransfers(r.user,current,3600,'target')
 const pairs=items=>items.map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')
 const table=(head,body)=>`<table><thead><tr>${head.map(k=>'<th>'+k+'</th>').join('')}</tr></thead><tbody>${body.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table>`
 const head=title=>`<div class="letterhead"><b>FraudLens AI</b><span>SIMULATED DATA &nbsp; / &nbsp; ${r.id}</span></div><h1>${title}</h1>`
 const sheet=document.createElement('div')
 sheet.id='casePrint'
 const oldTitle=document.title
 const oldY=window.scrollY
 const dirty=$('note').value!==(review?.note||'')||$('status').value!==(review?.status||'Escalated')
 sheet.innerHTML=`<div class="paperTools"><span>${dirty?'Unsaved edits excluded. Close and save your review to include them.':'Original payment · saved reviews only'}</span><button id="paperClose">Close preview</button><button id="paperGo" class="primary">Print / Save PDF</button></div>
 <div class="sheet">${head('Payment investigation')}
 <p>${stamp(r.t)} IST · ${r.city} · ${r.method} &nbsp; / &nbsp; Generated ${new Date().toISOString()}</p>
 <div class="summaryBox">${pairs([['Transfer',money(r.amount)],['Risk / 100',p.hybrid.toFixed(2)],['Threshold '+limit,p.hybrid>=limit?'Flagged':'Below cutoff'],['Saved disposition',attr(review?.status||'Unreviewed')]])}</div>
 <h2>01 &nbsp; Account context</h2>
 <div class="paperPairs">${pairs([['Sender',r.user],['Recipient',r.target],['Mean prior payment',r.prior?money(r.mean):'No prior history'],['Prior payments',r.prior],['Payments in prior 5 min',r.recent],['Recipient’s prior senders',r.reach],['Device',r.device],['Incoming funds in 1 hr',money(r.inflow)]])}</div>
 <h2>02 &nbsp; Hybrid score</h2>
 ${table(['Component','Score / 100','Weight','Risk points'],[['Classifier',p.classifier,.60],['Rules',p.rules,.25],['Isolation forest',p.isolation,.15]].map(([name,v,w])=>[name,v.toFixed(2),w*100+'%',(v*w).toFixed(2)]))}
 <p>Weighted scores are rounded for display. Risk is a review indicator, not a probability of fraud.</p>
 <h2>03 &nbsp; Triggered rules</h2>
 <div class="paperPairs">${pairs(p.points.flatMap((n,j)=>n?[[DATA.rules[j],'+'+n]]:[]))||'No rules triggered.'}</div>
 <p>Rule points are capped at 100 before weighting.</p>
 <h2>04 &nbsp; Latest saved note</h2>
 <div class="paperNote">${attr(review?.note?.slice(0,220)||'No saved note.')}${review?.note?.length>220?'… See full review history.':''}</div>
 <p>For demonstration only · Fictional accounts · No payment action taken</p></div>
 <div class="sheet">${head('Evidence and review history')}
 <h2>05 &nbsp; Incoming payments · prior hour</h2>
 <p>${r.senders} distinct senders · ${money(r.inflow)} received. Only transfers in the replay are listed. Prior history may include earlier periods. Matching amounts do not prove fund origin.</p>
 ${inbound.length?table(['Transfer','Simulated time (IST)','Source','Amount','Risk / 100'],inbound.map(i=>[rows[i].id,stamp(rows[i].t),rows[i].user,money(rows[i].amount),predictions[i].hybrid.toFixed(2)])):'No incoming payments visible in this replay window.'}
 <h2>06 &nbsp; Classifier explanation</h2>
 <p>Linear SHAP in log-odds. Positive values raise the classifier output. Baseline ${DATA.w[0].toFixed(3)} → final log-odds ${(DATA.w[0]+p.phi.reduce((a,b)=>a+b,0)).toFixed(3)}. These values explain the classifier only.</p>
 ${table(['Feature','Contribution','Direction'],p.phi.map((v,i)=>[DATA.features[i],v]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([k,v])=>[k,(v>0?'+':'')+v.toFixed(3),Math.abs(v)<.0005?'Minimal':v>0?'Increases':'Decreases']))}
 <h2>07 &nbsp; Saved analyst decisions</h2>
 ${entries.map(e=>`<div class="paperNote"><b>${attr(e.status)}</b> · ${attr(e.time)} · Cutoff ${attr(e.threshold??'unrecorded')}<br>${attr(e.note||'No note')}</div>`).join('')||'<p>No saved review for this payment.</p>'}
 <p>Local browser records · Hypothetical changes and simulation labels excluded · Rise_with_ilm / CV-P03-031</p></div>`
 document.body.append(sheet)
 document.body.classList.add('previewing')
 document.title='FraudLens-'+r.id
 function close(){
  document.removeEventListener('keydown',escape)
  sheet.remove();document.body.classList.remove('previewing')
  document.title=oldTitle;window.scrollTo(0,oldY)
 }
 function escape(e){if(e.key==='Escape')close()}
 document.addEventListener('keydown',escape)
 $('paperClose').onclick=close
 $('paperGo').onclick=()=>window.print()
 window.scrollTo(0,0)
}

