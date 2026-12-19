// Pool ties before computing precision and recall, just like the Python benchmark.
function prCurve(key){
 const sorted=rows.map((r,i)=>[predictions[i][key],r.label]).sort((a,b)=>b[0]-a[0])
 const positives=sorted.reduce((total,pair)=>total+pair[1],0)
 const points=[[0,1]]
 let hits=0,area=0
 for(let i=0;i<sorted.length;i++){
  hits+=sorted[i][1]
  if(sorted[i][0]===sorted[i+1]?.[0])continue
  const recall=hits/positives,precision=hits/(i+1),prev=points.at(-1)
  area+=(recall-prev[0])*(precision+prev[1])/2
  points.push([recall,precision])
 }
 return {area,path:points.map(([r,p])=>(48+470*r).toFixed(2)+','+(232-210*p).toFixed(2)).join(' ')}
}
const curves={hybrid:prCurve('hybrid'),rules:prCurve('rules')}
function performancePanel(m,b){
 const delta=m.tp-b.tp,extra=m.fp-b.fp
 const signed=v=>v>0?'+'+v:String(v)
 const dot=(model,color)=>`<circle cx="${48+470*model.recall}" cy="${232-210*model.precision}" r="5" stroke="#fff" stroke-width="1.5" fill="${color}"><title>Recall ${pct(model.recall)} · Precision ${pct(model.precision)}</title></circle>`
 const thresholds=[...new Set([10,27,50,75,limit])].sort((a,b)=>a-b)
 return `<div class="columns"><article><h2>Precision–recall curve <small>HELD-OUT PAYMENTS</small></h2>
 <div class="controls"><span class="blue">● Rules · ${pct(curves.rules.area)} area</span><span class="good">● Hybrid · ${pct(curves.hybrid.area)} area</span></div>
 <svg class="chart" viewBox="0 0 550 275" role="img" aria-label="Precision and recall at all score thresholds">
 ${[0,.25,.5,.75,1].map(n=>`<path stroke="#28394c" d="M48 ${232-210*n}H518M${48+470*n} 22V232"/><text x="39" y="${236-210*n}" text-anchor="end">${100*n}%</text><text x="${48+470*n}" y="250" text-anchor="middle">${100*n}%</text>`).join('')}
 <text x="48" y="12">Precision</text><text x="285" y="270" text-anchor="middle">Recall</text>
 <polyline fill="none" stroke="#799fff" stroke-width="2" points="${curves.rules.path}"/>
 <polyline fill="none" stroke="#52e3bf" stroke-width="2" points="${curves.hybrid.path}"/>
 ${dot(b,'#799fff')}${dot(m,'#52e3bf')}</svg>
 <p>Each dot shows the selected operating point. Move the slider to change the hybrid threshold. The rules baseline stays at ${b.threshold}.</p></article>
 <article><h2>Review workload</h2><small>HYBRID AT ${limit} VS RULES AT ${b.threshold}</small>
 <div class="big">${m.tp+m.fp} alerts</div>
 <div class="line"><span>Frauds caught · change</span><b class="${delta>=0?'good':'warn'}">${signed(delta)}</b></div>
 <div class="line"><span>False alarms · change</span><b class="${extra<=0?'good':'warn'}">${signed(extra)}</b></div>
 <div class="scroll"><table><thead><tr><th>Cutoff</th><th>Caught</th><th>False</th><th>Missed</th></tr></thead>
 <tbody>${thresholds.map(t=>{const v=metrics(t);return `<tr class="${t===limit?'good':''}"><td><button data-cut="${t}">${t}</button></td><td>${v.tp}</td><td>${v.fp}</td><td>${v.fn}</td></tr>`}).join('')}</tbody></table></div><p>Select a cutoff to test it.</p></article></div>`
}
document.addEventListener('click',e=>{
 const cut=e.target.closest('[data-cut]')
 if(cut){$('cut').value=cut.dataset.cut;$('cut').oninput()}
})
const modelLabels={rules:'Rules only',classifier:'Logistic regression',isolation:'Isolation Forest',hybrid:'Hybrid'}
function comparison(){
 const entries=Object.entries(modelLabels)
 const table=entries.map(([key,name])=>{
  const m=DATA.report[key]
  return `<tr><td>${name}</td><td>${m.threshold}</td><td>${m.tp}</td><td>${m.fp}</td><td>${pct(m.precision)}</td><td>${pct(m.recall)}</td><td>${pct(m.f1)}</td><td>${m.auc.toFixed(3)}</td></tr>`
 }).join('')
 return `<article id="ablation"><h2>Which signals help? <small>ABLATION STUDY</small></h2>
 <p>Same 8,356 test payments. Each method uses its own validation cutoff, chosen to minimise 5 × missed frauds + false alarms. The slider changes the live hybrid scenario only.</p>
 <label>Compare by <select id="compareMetric"><option value="auc">PR-AUC</option><option value="recall">Recall</option><option value="precision">Precision</option><option value="f1">F1</option></select></label>
 <div id="modelBars" aria-live="polite"></div>
 <div class="scroll"><table><thead><tr><th>Method</th><th>Cutoff</th><th>Caught</th><th>False alarms</th><th>Precision</th><th>Recall</th><th>F1</th><th>PR-AUC</th></tr></thead><tbody>${table}</tbody></table></div></article>`
}
let comparisonMetric='auc'
function drawComparison(){
 const select=$('compareMetric')
 select.value=comparisonMetric
 select.onchange=()=>{comparisonMetric=select.value;drawComparison()}
 $('modelBars').innerHTML=Object.entries(modelLabels).map(([key,name])=>{
  const value=DATA.report[key][comparisonMetric]
  return `<div style="display:grid;grid-template-columns:minmax(90px,145px) 1fr 52px;gap:12px;align-items:center;margin:14px 0"><span>${name}</span><div style="background:var(--border);border-radius:6px"><div style="height:11px;border-radius:6px;background:var(--${key==='hybrid'?'green':'blue'});width:${100*value}%"></div></div><b>${comparisonMetric==='auc'?value.toFixed(3):pct(value)}</b></div>`
 }).join('')
}

// Export the same cohort as Performance, independent of the replay cursor.
function alertsCSV(cutoff){
 const lines=['transaction_id,simulation_time,sender,recipient,amount_inr,city,channel,hybrid_score,cutoff,classifier,rules,isolation,triggered_rules']
 const cell=value=>'"'+String(value).replace(/^\s*[=+@-]/,s=>"'"+s).replaceAll('"','""')+'"'
 predictions.forEach((p,i)=>{
  if(p.hybrid<cutoff)return
  const r=rows[i]
  const reasons=DATA.rules.filter((name,j)=>p.points[j]).join(' | ')
  lines.push([r.id,stamp(r.t),r.user,r.target,r.amount,r.city,r.method,p.hybrid.toFixed(4),cutoff,p.classifier.toFixed(4),p.rules,p.isolation.toFixed(4),reasons].map(cell).join(','))
 })
 return lines.join('\r\n')
}
function downloadAlerts(){
 const blob=new Blob(['\uFEFF',alertsCSV(limit)],{type:'text/csv;charset=utf-8'})
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download='fraudlens-test-alerts-cutoff-'+limit+'.csv'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
