// Build a local graph from the replay prefix only. No training labels enter the display.
function networkAsOf(index,seconds,alertsOnly){
 const links=[]
 for(let i=index;i>=0&&rows[i].t>=rows[index].t-seconds;i--){
  if(!alertsOnly||predictions[i].hybrid>=limit||i===index)links.push(i)
 }
 return links
}
const ringColors=['#4ee6ad','#ffe16b','#ff9c43','#ff536c']
function openNetwork(){
 pause();stopTrace()
 const anchor=rows[current]
 const dlg=document.createElement('dialog')
 dlg.id='netDialog'
 dlg.innerHTML=`<div class="top"><div><small>AS OF ${stamp(anchor.t)} IST · ${anchor.id}</small><h2>Transfer network</h2></div>
 <div class="controls"><select id="horizon" aria-label="Graph history"><option value="3600">Past hour</option><option selected value="86400">24 hours</option><option value="604800">7 days</option></select>
 <label><input id="onlyFlags" type="checkbox">Alerts + anchor</label>
 <button id="homeMap">Original pair</button><button id="endMap">Close ✕</button></div></div>
 <div class="netGrid"><div class="board"><div class="top"><span id="netStats"></span><div class="controls">
 <button id="lessMap" aria-label="Zoom out">−</button><button id="fitMap">Fit</button><button id="moreMap" aria-label="Zoom in">+</button>
 </div></div>
 <svg id="mapSVG" viewBox="0 0 900 590" aria-label="Directed payment network">
 <defs>${['#63dfc1','#ff907f'].map((color,i)=>`<marker id="head${i}" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path fill="${color}" d="M0 1L11 6L0 11Z"/></marker>`).join('')}</defs>
 <g id="world"></g></svg>
 <div class="ringKey">${bandNames.map((label,i)=>'<span style="--ring:'+ringColors[i]+'">'+label+'</span>').join('')}</div>
 <div class="mapKey"><span>◌ Selected account</span><span class="good">→ Below threshold</span><span class="warn">→ Flagged transfer</span></div>
 <p>Each ring shows the highest risk score on that account’s visible transfers. It does not label the account as fraudulent. Arrows use the adjustable alert cutoff.</p>
 <p>Drag accounts or pan the grid. Wheel to zoom. Select an account to inspect its payments. Thicker arrows indicate more value. Coral means at least one flagged payment on that link.</p>
 </div><aside id="mapDetails"></aside></div>`
 document.body.append(dlg);dlg.showModal()
 dlg.onclose=()=>dlg.remove()
 $('endMap').onclick=()=>dlg.close()
 const svg=$('mapSVG'),world=$('world')
 let focus=anchor.user,selected=anchor.user,paired=true,indices,shown,coords,edges,scale=1,tx=0,ty=0,drag
 function transform(){world.setAttribute('transform',`translate(${tx} ${ty}) scale(${scale})`)}
 function fit(){scale=1;tx=ty=0;transform()}
 function zoom(f,x=450,y=295){
  const next=Math.min(4,Math.max(.45,scale*f))
  tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;transform()
 }
 function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
 function build(){
  indices=networkAsOf(current,+$('horizon').value,$('onlyFlags').checked)
  const centers=paired?[anchor.user,anchor.target]:[focus]
  coords=new Map(centers.map((id,j)=>[id,[paired?315+j*270:450,295]]))
  const seen=new Set(centers)
  for(const [j,id] of centers.entries()){
   const links=indices.filter(i=>rows[i].user===id||rows[i].target===id)
   const others=[...new Set(links.map(i=>rows[i].user===id?rows[i].target:rows[i].user))].filter(a=>!seen.has(a)).slice(0,paired?7:12)
   others.forEach((account,k)=>{
    const angle=2*Math.PI*k/others.length
    const pos=paired?[j?765+40*Math.cos(k):135-40*Math.cos(k),295+(k-(others.length-1)/2)*79]:[450+332*Math.cos(angle),295+245*Math.sin(angle)]
    coords.set(account,pos);seen.add(account)
   })
  }
  shown=indices.filter(i=>coords.has(rows[i].user)&&coords.has(rows[i].target))
  const groups=new Map()
  for(const i of shown){
   const r=rows[i],key=r.user+'>'+r.target
   if(!groups.has(key))groups.set(key,{a:r.user,b:r.target,amount:0,ids:[],flag:false})
   const g=groups.get(key);g.amount+=r.amount;g.ids.push(i);g.flag ||= predictions[i].hybrid>=limit
  }
  edges=[...groups.values()]
  $('netStats').textContent=coords.size+' accounts · '+shown.length+' visible payments'
  fit();draw();details()
 }
 function peakFor(id){
  const linked=shown.filter(i=>rows[i].user===id||rows[i].target===id)
  if(!linked.length)return {color:'#8da1b6',label:'No visible transfers',score:'—'}
  const top=linked.reduce((a,b)=>predictions[a].hybrid>=predictions[b].hybrid?a:b)
  return {color:ringColors[bandOf(top)],label:bandNames[bandOf(top)].split(' · ')[0],score:predictions[top].hybrid.toFixed(1)}
 }
 function draw(){
  world.innerHTML=edges.map((edge,j)=>{
   const [x,y]=coords.get(edge.a),[X,Y]=coords.get(edge.b)
   const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len
   const bend=edges.some(e=>e.b===edge.a&&e.a===edge.b)?20:0
   const mx=(x+X)/2-uy*bend,my=(y+Y)/2+ux*bend
   const color=edge.flag?'#ff907f':'#63dfc1'
   const d=`M${x+ux*34} ${y+uy*34} Q${mx} ${my} ${X-ux*38} ${Y-uy*38}`
   return `<g data-edge="${j}" role="button" tabindex="0"><title>${edge.a} → ${edge.b} · ${money(edge.amount)} · ${edge.ids.length} payment(s)</title>
   <path fill="none" stroke="transparent" stroke-width="20" d="${d}"/>
   <path fill="none" stroke="${color}" stroke-opacity=".78" stroke-width="${1+Math.min(5,Math.sqrt(edge.amount/6000))}" marker-end="url(#head${+edge.flag})" d="${d}"/>
   ${edge.ids.includes(current)||edges.length<=8?`<text x="${mx}" y="${my-9}" text-anchor="middle">${money(edge.amount)}</text>`:''}</g>`
  }).join('')+[...coords].map(([id,[x,y]])=>{
   const peak=peakFor(id),head=id===selected,role=id===anchor.user?'Sender':id===anchor.target?'Recipient':null
   return `<g transform="translate(${x} ${y})" data-account="${id}" role="button" tabindex="0" aria-label="View ${id}">
    <title>${id} · ${peak.label} · peak visible risk ${peak.score}</title>
    <circle class="riskRing" r="33" fill="#102337" stroke="${peak.color}" stroke-width="3.5"/>
    ${head?'<circle r="39" fill="none" stroke="#eaf3ff" stroke-width="2" stroke-dasharray="4 4"/>':''}
    <text text-anchor="middle" y="-4" style="font-size:12px">${id}</text>
    <text text-anchor="middle" y="16" style="fill:${peak.color};font-weight:bold">${peak.score}</text>${role?`<text text-anchor="middle" y="51">${role}</text>`:''}</g>`
  }).join('')
 }
 function details(edge){
  const list=edge?edge.ids:indices.filter(i=>rows[i].user===selected||rows[i].target===selected)
  const peak=peakFor(selected)
  const income=list.filter(i=>rows[i].target===selected)
  const total=ids=>money(ids.reduce((v,i)=>v+rows[i].amount,0))
  $('mapDetails').innerHTML=`<small>${edge?'DIRECTED LINK':'ACCOUNT ACTIVITY'}</small>
  <h2>${edge?edge.a+' → '+edge.b:selected}</h2>
  ${edge?`<div class="big">${total(list)}</div>`:`<div class="line">Peak visible risk <b style="color:${peak.color}">${peak.label} · ${peak.score}</b></div><div class="line">Received <b class="good">${total(income)}</b></div>
   <div class="line">Sent <b>${total(list.filter(i=>rows[i].user===selected))}</b></div>
   <div class="line">Distinct senders <b>${new Set(income.map(i=>rows[i].user)).size}</b></div>
   <button id="recenter" class="primary">Explore this account ↗</button>`}
  <p>${list.length} payments in the filtered replay. The map shows up to ${paired?'7 recent neighbours per endpoint':'12 recent neighbours'}. These links do not establish the origin of funds.</p>
  ${list.map(i=>`<button data-payment="${i}"><span>${rows[i].user} → ${rows[i].target}</span><strong>${money(rows[i].amount)} · ${risk(i)}</strong><small>${stamp(rows[i].t)} · ${rows[i].id} ↗</small></button>`).join('')}`
  if(!edge)$('recenter').onclick=()=>{focus=selected;paired=false;build()}
  $('mapDetails').scrollTop=0
 }
 function activate(node,edge){
  if(node){selected=node;draw();details()}
  else if(edge!=null)details(edges[edge])
 }
 svg.onpointerdown=e=>{
  const p=point(e)
  drag={x:p.x,y:p.y,node:e.target.closest('[data-account]')?.dataset.account,edge:e.target.closest('[data-edge]')?.dataset.edge,moved:false}
  svg.setPointerCapture(e.pointerId)
 }
 svg.onpointermove=e=>{
  if(!drag)return
  const p=point(e),dx=p.x-drag.x,dy=p.y-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<5)return
  drag.moved=true;drag.x=p.x;drag.y=p.y
  if(drag.node){
   const pos=coords.get(drag.node);pos[0]=Math.max(40,Math.min(860,pos[0]+dx/scale));pos[1]=Math.max(40,Math.min(545,pos[1]+dy/scale));draw()
  }else{tx+=dx;ty+=dy;transform()}
 }
 svg.onpointerup=()=>{if(drag&&!drag.moved)activate(drag.node,drag.edge);drag=null}
 svg.onpointercancel=()=>drag=null
 svg.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();activate(e.target.dataset.account,e.target.dataset.edge)}}
 svg.addEventListener('wheel',e=>{e.preventDefault();const p=point(e);zoom(e.deltaY<0?1.15:1/1.15,p.x,p.y)},{passive:false})
 $('moreMap').onclick=()=>zoom(1.25);$('lessMap').onclick=()=>zoom(.8);$('fitMap').onclick=fit
 $('homeMap').onclick=()=>{selected=focus=anchor.user;paired=true;build()}
 $('horizon').onchange=$('onlyFlags').onchange=build
 $('mapDetails').onclick=e=>{
  const btn=e.target.closest('[data-payment]')
  if(!btn)return
  const i=+btn.dataset.payment
  dlg.close()
  if(i!==current){backStack.push(current);openCase(i)}
 }
 build()
}
