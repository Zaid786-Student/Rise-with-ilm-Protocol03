// All intervals are half-open in simulated seconds, including the last observed second.
let hours=24, zoomed=false, slice=null, view, hovering=-1, lastPayment=-1
const palette=['#52e3bf','#799fff','#f7bb62','#ff897c']
const bandNames=['Low · 0–<25','Moderate · 25–<50','High · 50–<75','Critical · 75–100']
const bandOf=i=>Math.min(3,Math.floor(predictions[i].hybrid/25))
const compact=n=>n>=1e7?'₹'+(n/1e7).toFixed(2)+' Cr':n>=1e5?'₹'+(n/1e5).toFixed(2)+' L':money(n)
const blank=()=>({n:0,value:0,flag:0,amount:0,open:0,done:0,risk:0,max:0})
function addPayment(b,i){
 const r=rows[i],score=predictions[i].hybrid,alert=score>=limit,done=!!reviews[r.id]
 b.n++;b.value+=r.amount;b.done+=+done;b.risk+=score;b.max=Math.max(b.max,score)
 if(alert){b.flag++;b.amount+=r.amount;if(!done)b.open++}
}
function monitorData(){
 const until=rows[end-1].t+1,duration=hours*3600,start=until-duration
 const length=hours===1?30:hours===6?36:hours===24?48:56,step=duration/length
 const bins=Array.from({length},(_,j)=>({...blank(),start:start+j*step,until:start+(j+1)*step}))
 const total=blank(),prev=blank(),bands=[0,0,0,0],pending=[]
 for(let i=end-1;i>=0;i--){
  const t=rows[i].t
  if(t<start-duration)break
  if(t<start){addPayment(prev,i);continue}
  addPayment(total,i);addPayment(bins[Math.floor((t-start)/step)],i)
  bands[bandOf(i)]++
  if(predictions[i].hybrid>=limit&&!reviews[rows[i].id]&&pending.length<4)pending.push(i)
 }
 return {bins,total,prev,bands,pending,start,until,duration,step,complete:start-duration>=75*86400}
}
const kpis=[
 ['Payments','Payments in the selected replay period.',b=>b.n],
 ['Total value','Sum of payments in the period, including flagged payments.',b=>b.value],
 ['Flagged value','Value at or above the cutoff. This does not measure confirmed losses.',b=>b.amount],
 ['Open alerts','Flagged payments without a saved analyst review.',b=>b.open],
 ['Alert rate','Share of all payments scoring at or above the cutoff.',b=>b.n?b.flag/b.n:0],
 ['Reviewed','Payments in this period with a saved local review, regardless of the cutoff.',b=>b.done]]
function renderCards(v){
 const opened=Array.from($('cards').querySelectorAll('details')).findIndex(d=>d.open)
 $('cards').innerHTML=kpis.map(([label,help,get],j)=>{
  const n=get(v.total),old=get(v.prev),samples=v.bins.map(get),max=Math.max(.001,...samples)
  const color=palette[[1,0,3,2,3,0][j]]
  const fmt=x=>j===4?pct(x):j===1||j===2?compact(x):x.toLocaleString('en-IN')
  const delta=!v.complete?'Short history':j===4&&!v.prev.n?'No prior payments':j===4?(Math.abs(n-old)*100).toFixed(1)+' pp':old?(Math.abs(n-old)/old*100).toFixed(1)+'%':n?'New activity':'No change'
  const coords=samples.map((x,i)=>(i*140/(samples.length-1)).toFixed(1)+','+(32-x/max*29).toFixed(1)).join(' ')
  return `<article><details><summary>${label}</summary><div>${help} ${v.complete?'Previous period: '+fmt(old):'Two complete periods needed.'}</div></details>
  <div class="big" title="${j===1||j===2?money(n):fmt(n)}">${fmt(n)}</div>
  <svg viewBox="0 0 140 35" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,35 ${coords} 140,35" fill="${color}" opacity=".1"/><polyline points="${coords}" fill="none" stroke="${color}" stroke-width="1.7"/></svg>
  <div class="change">${v.complete&&(old||j===4&&v.prev.n)&&n!==old?(n>old?'↑ ':'↓ '):''}${delta}</div></article>`
 }).join('')
 if(opened>=0)$('cards').querySelectorAll('details')[opened].open=true
}
function distribution(v){
 let offset=0
 $('donut').innerHTML='<svg viewBox="0 0 120 120">'+v.bands.map((n,i)=>{
  const share=n/v.total.n*100
  const item=n?`<circle data-band="${i}" cx="60" cy="60" r="49" pathLength="100" stroke="${palette[i]}" stroke-width="13" fill="none" stroke-dasharray="${share} ${100-share}" stroke-dashoffset="-${offset}"><title>${bandNames[i]} · ${n}</title></circle>`:''
  offset+=share;return item
 }).join('')+'</svg><div>'+v.total.n.toLocaleString('en-IN')+'<small>PAYMENTS</small></div>'
 $('bands').innerHTML=v.bands.map((n,i)=>`<button data-band="${i}" ${n?'':'disabled'}><span style="color:${palette[i]}">● ${bandNames[i]}</span><b>${n}</b><small>${pct(n/v.total.n)}</small></button>`).join('')+'<p>Fixed score bands. The alert threshold operates separately. Select a band to filter payments.</p>'
}
function pipeline(v){
 const i=end-1,r=rows[i],p=predictions[i],flag=p.hybrid>=limit
 $('lastId').textContent=r.id+' · '+stamp(r.t)
 const steps=[['01 / PAYMENT',money(r.amount),r.user+' → '+r.target],['02 / BEHAVIOUR',(r.amount/r.mean).toFixed(1)+'× usual',r.recent+' prior in 5 min · '+r.city],['03 / HYBRID SCORE',p.hybrid.toFixed(1)+' / 100','Classifier + rules + isolation'],['04 / DECISION',flag?'Flagged ↗':'Below cutoff ↗','Review threshold '+limit]]
 $('steps').innerHTML=steps.map(([k,a,b],j)=>`<button data-i="${i}" class="${i!==lastPayment?'flash':''}" style="--delay:${j*(timer?Math.min(220,+$('speed').value/5):180)}ms"><small>${k}</small><strong class="${j===3?(flag?'warn':'good'):''}">${a}</strong><span>${b}</span></button>`).join('')
 lastPayment=i
 $('queue').innerHTML=v.pending.map(i=>`<button data-i="${i}"><small>${rows[i].id} ↗</small><strong>${money(rows[i].amount)}</strong><span>Risk ${risk(i)} · ${rows[i].city}</span></button>`).join('')||'No open alerts'
}
let previousLines=[],previousFrame=-1,previousKey=""
let plotBins=[],geo,peakIndex=0
function lines(){
 if(!view||page!=='desk')return
 const mode=$('mode').value,riskMode=mode==='risk',value=mode==='value'
 $('style').querySelector('[value=sum]').disabled=riskMode
 if(riskMode&&$('style').value==='sum')$('style').value='line'
 const sum=$('style').value==='sum',smooth=$('style').value==='curve'
 const all=view.bins.filter(b=>b.until>75*86400)
 let a=0,b=0
 const full=all.map(bin=>{
  const first=riskMode?bin.risk/(bin.n||1):value?bin.value:bin.n
  const second=riskMode?bin.max:value?bin.amount:bin.flag
  return {...bin,y1:sum?(a+=first):first,y2:sum?(b+=second):second}
 })
 plotBins=zoomed?full.slice(Math.floor(full.length/2)):full
 const bins=plotBins,el=$('plot'),w=Math.max(240,el.clientWidth),h=el.clientHeight||250,left=w<450?46:66,right=w-12,bottom=h-34
 const max=riskMode?100:Math.max(1,...bins.map(n=>n.y1))*1.08
 const x=i=>bins.length===1?right:left+(right-left)*i/(bins.length-1),y=v=>bottom-(bottom-16)*v/max
 geo={x,left,right}
 const axis=n=>riskMode?Math.round(n):value?n>=100000?'₹'+(n/100000).toFixed(1)+'L':n>=1000?'₹'+(n/1000).toFixed(1)+'k':money(n):Math.round(n)
 const path=k=>{
  let d=''
  bins.forEach((n,i)=>{
   if(riskMode&&!n.n)return
   const prev=bins[i-1],mid=(x(i-1)+x(i))/2
   d+=!i||riskMode&&!prev.n?'M'+x(i)+' '+y(n[k]):smooth?'C'+mid+' '+y(prev[k])+' '+mid+' '+y(n[k])+' '+x(i)+' '+y(n[k]):'L'+x(i)+' '+y(n[k])
  });return d
 }
 const labels=riskMode?['Mean score','Peak score']:['All payments','Flagged']
 $('legend').innerHTML=`<span class="good">● ${labels[0]}</span><span class="warn">● ${labels[1]}</span>${sum?'Running total · ':''}${view.step<3600?view.step/60+' min':view.step/3600+' hr'} intervals`
 const rank=n=>riskMode?n.max:value?n.amount:n.flag
 peakIndex=bins.reduce((best,n,i)=>rank(n)>rank(bins[best])?i:best,0)
 $('spike').disabled=!rank(bins[peakIndex])
 $('hint').textContent=(zoomed?'Latest half · ':'')+(riskMode?'Dashed line = cutoff. ':'')+'Select a point to filter the stream.'
 const ticks=Math.min(bins.length,w<450?3:5)
 const grid=Array.from({length:5},(_,j)=>{const n=max*j/4;return `<path d="M${left} ${y(n)}H${right}" stroke="#27384b" stroke-dasharray="4 4"/><text x="${left-8}" y="${y(n)+4}" text-anchor="end">${axis(n)}</text>`}).join('')
 const dates=Array.from({length:ticks},(_,j)=>{
  const i=ticks===1?0:Math.round((bins.length-1)*j/(ticks-1)),t=bins[i].until-1
  return `<text x="${x(i)}" y="${h-8}" text-anchor="${j===ticks-1?'end':!j?'start':'middle'}">${hours===168?stamp(t).slice(0,11):stamp(t).slice(-8,-3)}</text>`
 }).join('')
 const key=[mode,sum,smooth,hours,w,h,zoomed,bins.length].join('/')
 const animate=timer&&previousFrame===end-1&&previousKey===key&&!riskMode&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 previousKey=key;previousFrame=end
 const series=['y1','y2'].map((k,j)=>{
  const c=palette[j?3:0],d=path(k),i=bins.length-1
  const old=previousLines[j];previousLines[j]=d
  const tween=(tail='')=>animate&&old?'<animate attributeName="d" from="'+old+tail+'" to="'+d+tail+'" dur="'+Math.min(350,+$('speed').value*.75)+'ms" fill="freeze"/>':''
  const tail='L'+right+' '+bottom+'L'+x(0)+' '+bottom+'Z'
  return `<defs><linearGradient id="fill${j}" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="${c}" stop-opacity=".29"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
  ${riskMode?'':'<path fill="url(#fill'+j+')" d="'+d+tail+'">'+tween(tail)+'</path>'}
  <path fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" d="${d}">${tween()}</path>
  ${bins.map((n,l)=>l===i||riskMode&&n.n||j&&n.flag?`<circle cx="${x(l)}" cy="${y(n[k])}" r="${l===i?4:2.4}" fill="${c}"/>`:'').join('')}`
 }).join('')
 $('trend').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${labels.join(' and ')} across the selected period">${grid}${dates}${series}${riskMode?'<path stroke="#f7bb62" stroke-dasharray="5 4" d="M'+left+' '+y(limit)+'H'+right+'"/>':''}</svg>`
 if(hovering>=0)inspect(Math.min(bins.length-1,hovering))
}
function inspect(i){
 hovering=i
 const n=plotBins[i],x=geo.x(i),tip=$('tip'),cursor=$('cursor')
 cursor.hidden=tip.hidden=false;cursor.style.left=x+'px'
 tip.innerHTML='<small>'+stamp(Math.max(n.start,75*86400)).slice(0,-3)+' – '+stamp(n.until-1).slice(-8,-3)+'</small>'+
 [['Payments',n.n],['Value',money(n.value)],['Flagged',n.flag],['Flagged value',money(n.amount)],['Alert rate',n.n?pct(n.flag/n.n):'—'],['Peak score',n.n?n.max.toFixed(1):'—'],...($('style').value==='sum'?[['Running total',$('mode').value==='value'?money(n.y1):n.y1],['Flagged total',$('mode').value==='value'?money(n.y2):n.y2]]:[])].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')
 tip.style.left=Math.max(0,Math.min($('plot').clientWidth-tip.offsetWidth,x>geo.right/2?x-tip.offsetWidth-10:x+10))+'px'
}
function hideTip(){hovering=-1;$('cursor').hidden=$('tip').hidden=true}
function clearSlice(){slice=null;count=30;$('clearSlice').hidden=true}
function selectSlice(b,band,alertsOnly=false){
 pause();hideTip();expand(false);slice={start:b.start,until:b.until,band}
 $('filter').value=alertsOnly?'Alerts':'All payments';$('search').value='';count=30
 $('clearSlice').hidden=false
 $('clearSlice').textContent=(band==null?stamp(Math.max(b.start,75*86400))+' – '+stamp(b.until-1):bandNames[band]+' · selected period')+'  × Clear'
 list();$('stream').scrollIntoView({block:'start'})
}
function expand(on){$('market').classList.toggle('full',on);$('expand').textContent=on?'✕':'⛶';$('expand').setAttribute('aria-label',on?'Close expanded chart':'Expand chart');lines()}
function desk(){
 view=monitorData()
 $('clock').textContent=stamp(rows[end-1].t)+' IST'
 $('period').textContent=(view.start<75*86400?'Partial window · ':'')+(view.complete?'vs previous '+(hours===168?'7 days':hours===1?'hour':hours+' hours'):'Replay history only')
 $('asof').textContent=stamp(rows[end-1].t)+' IST · '+end.toLocaleString('en-IN')+' / 8,356'
 renderCards(view);distribution(view);pipeline(view);lines();list()
}
function point(e){
 const {left,right}=geo
 return Math.round(Math.max(0,Math.min(1,(e.clientX-$('plot').getBoundingClientRect().left-left)/(right-left)))*(plotBins.length-1))
}
$('plot').onpointermove=e=>inspect(point(e))
$('plot').onpointerleave=hideTip
$('plot').onclick=e=>selectSlice(plotBins[point(e)])
$('plot').onkeydown=e=>{
 if(e.key==='Enter'&&hovering>=0)selectSlice(plotBins[hovering])
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();inspect(Math.max(0,Math.min(plotBins.length-1,hovering<0?plotBins.length-1:hovering+(e.key==='ArrowLeft'?-1:1))))}
}
$('ranges').onclick=e=>{
 if(!e.target.dataset.hours)return
 hours=+e.target.dataset.hours;clearSlice();hideTip()
 for(const b of $('ranges').children)b.setAttribute('aria-pressed',+b.dataset.hours===hours)
 desk()
}
$('zoom').onclick=()=>{zoomed=!zoomed;$('zoom').classList.toggle('on',zoomed);$('zoom').textContent=zoomed?'−':'＋';hideTip();lines()}
$('expand').onclick=()=>expand(!$('market').classList.contains('full'))
$('spike').onclick=()=>selectSlice(plotBins[peakIndex],null,$('mode').value!=='risk')
$('clearSlice').onclick=()=>{clearSlice();$('filter').value='All payments';list()}
$('mode').onchange=$('style').onchange=()=>{hideTip();lines()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideTip();expand(false)}})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-band]')
 if(b)selectSlice(view,+b.dataset.band)
 if(e.target.closest('#cards summary'))for(const d of document.querySelectorAll('#cards details'))if(!d.contains(e.target))d.open=false
})
new ResizeObserver(()=>lines()).observe($('plot'))

show('desk')
