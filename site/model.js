const rows=DATA.rows.map(v=>Object.fromEntries(DATA.fields.map((k,i)=>[k,v[i]])))
function score(r){
 const x=[Math.log1p(r.amount/r.mean),Math.min(r.recent,5),+r.new_device,+r.new_city,+r.new_payee,+(r.t%86400<21600),Math.min(5,r.senders),r.inflow?Math.min(1,r.amount/r.inflow):0,Math.log1p(r.reach)]
 const [a,v,d,c,b,n,s,f,h]=x
 const points=[22*(a>Math.log(6)),20*(v>=3),17*d,12*c,8*b,6*n,32*(s>=3&&f>=.8),15*(r.reach>60)]
 const rules=Math.min(100,points.reduce((a,b)=>a+b,0))
 const phi=x.map((z,i)=>(z-DATA.center[i])*DATA.w[i+1])
 const classifier=100/(1+Math.exp(-phi.reduce((a,b)=>a+b,DATA.w[0])))
 let depth=0
 for(let tree of DATA.trees){
   while(Array.isArray(tree)) tree=tree[x[tree[0]]<tree[1]?2:3]
   depth+=tree
 }
 const isolation=100*2**(-depth/(DATA.trees.length*DATA.normalizer))
 return {classifier,isolation,rules,phi,points,hybrid:.6*classifier+.25*rules+.15*isolation}
}
// Benchmark the actual scoring pass. Reading the ledger and drawing the UI are outside the timer.
const scoringStart=performance.now()
const predictions=rows.map(score)
const scoringMs=performance.now()-scoringStart
function metrics(limit,key='hybrid'){
 let tp=0,fp=0,fn=0,tn=0
 predictions.forEach((p,i)=>{
   if(p[key]>=limit) rows[i].label?tp++:fp++
   else rows[i].label?fn++:tn++
 })
 return {tp,fp,fn,tn,precision:tp/Math.max(1,tp+fp),recall:tp/(tp+fn),f1:2*tp/(2*tp+fp+fn)}
}
