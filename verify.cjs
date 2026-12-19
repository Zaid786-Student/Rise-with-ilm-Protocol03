const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const scripts=['ledger','model','performance'].map(x=>fs.readFileSync('site/'+x+'.js','utf8')).join('\n')
vm.runInNewContext(scripts+`
assert.equal(rows.length,8356)
predictions.forEach((p,i)=>assert(Math.abs(p.hybrid-DATA.scores[i])<1e-8,rows[i].id+' '+p.hybrid+' vs '+DATA.scores[i]))
for(const key of ['hybrid','rules','classifier','isolation']){
 const report=DATA.report[key]
 assert(Math.abs(prCurve(key).area-report.auc)<1e-9)
 for(const [k,v] of Object.entries(metrics(report.threshold,key))) assert(Math.abs(v-report[k])<1e-9)
}
console.log('Verified 8,356 scores against Python and four confusion matrices and PR areas.')
`,{assert,console,performance,document:{addEventListener(){}}})
