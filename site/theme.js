;(()=>{
 const root=document.documentElement
 const key='fraudlens.theme'
 const themes=[['blue','Midnight blue','#97baff'],['pink','Orchid pink','#ff99cd'],['red','Rose red','#ff999f'],['green','Forest green','#80e7ac']]
 const host=document.querySelector('header .learnActions')
 host.insertAdjacentHTML('beforeend','<button id="themeButton" aria-expanded="false" aria-controls="palette"><i></i>⌄</button><div id="palette" role="group" aria-label="Dashboard theme" hidden><strong>Dashboard theme</strong><p>Risk colours stay the same.</p></div>')
 const trigger=document.getElementById('themeButton'),panel=document.getElementById('palette')
 function select(name){
  const active=themes.find(t=>t[0]===name)||themes[0]
  root.dataset.theme=active[0]
  trigger.title='Change theme · '+active[1]
  trigger.setAttribute('aria-label',trigger.title)
  for(const b of panel.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.theme===active[0]))
 }
 function toggle(open){
  panel.hidden=!open
  trigger.setAttribute('aria-expanded',String(open))
  if(open)panel.querySelector('[aria-pressed=true]').focus()
 }
 for(const [id,label,color] of themes){
  const b=document.createElement('button')
  b.dataset.theme=id
  b.style.setProperty('--chip',color)
  b.innerHTML='<i></i>'+label
  b.onclick=()=>{
   select(id)
   try{localStorage.setItem(key,id)}catch{}
   toggle(false);trigger.focus()
  }
  panel.lastElementChild.before(b)
 }
 let initial
 try{initial=localStorage.getItem(key)}catch{}
 select(initial)
 trigger.onclick=()=>toggle(panel.hidden)
 document.addEventListener('click',e=>{if(!panel.contains(e.target)&&!trigger.contains(e.target))toggle(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle(false);trigger.focus()}})
 panel.addEventListener('focusout',e=>{if(e.relatedTarget&&!panel.contains(e.relatedTarget)&&e.relatedTarget!==trigger)toggle(false)})
})()
