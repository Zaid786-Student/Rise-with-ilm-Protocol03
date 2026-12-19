// Local, intent-based assistant. Only the optional browser dictation service uses the microphone.
;(()=>{
const box=document.createElement('aside')
box.id='lenny'
box.innerHTML=`<div id="chatPanel" hidden>
<div class="lensRow"><b>Lenny · Case assistant</b><button id="closeChat" aria-label="Close chat">✕</button></div>
<small id="chatContext"></small>
<div id="messages" role="log" aria-live="polite"></div>
<div id="prompts"></div>
<form id="askLenny"><input aria-label="Ask Lenny" placeholder="Ask about this payment…" maxlength="240" required autocomplete="off"><button class="primary">Send</button></form>
<div class="lensRow"><button id="mic">🎙 Speak</button><button id="readChat">Read aloud</button><button id="lang">हिन्दी</button></div>
<small>Scripted answers from this simulation. Browser dictation may send audio to its provider.</small></div>
<button id="botToggle" aria-controls="chatPanel" aria-expanded="false" aria-label="Ask Lenny">
<svg viewBox="0 0 90 85" width="68" aria-hidden="true">
<path d="M42 21V8" stroke="white" stroke-width="4"/><circle cx="42" cy="7" r="5" fill="currentColor"/>
<rect x="22" y="53" width="41" height="28" rx="14" fill="#bed9ec"/><circle cx="42" cy="69" r="5" fill="#13435d"/>
<rect x="4" y="18" width="76" height="43" rx="20" fill="#f7fcff"/><rect x="11" y="24" width="62" height="31" rx="15" fill="#091e33"/>
<g class="eyes" fill="currentColor"><rect x="24" y="32" width="7" height="13" rx="4"/><rect x="53" y="32" width="7" height="13" rx="4"/></g>
<path class="smile" d="M37 44q5 6 10 0" stroke="currentColor" stroke-width="2" fill="none"/>
<rect class="hand" x="67" y="57" width="13" height="22" rx="7" fill="white"/></svg><span>Lenny</span></button>`
document.body.append(box)
const panel=$('chatPanel'),input=$('askLenny').querySelector('input'),log=$('messages'),toggle=$('botToggle')
let hi=false,pending=false,rec=null,voice=null,last='',seen=-1
function post(msg,user=false){
 const el=document.createElement('div')
 el.className=user?'question':'answer'
 el.textContent=msg
 log.append(el);log.scrollTop=log.scrollHeight
 if(!user)last=msg
}
function sync(){
 if(document.body.classList.contains('touring'))return
 const r=rows[current],p=predictions[current]
 toggle.style.color=p.hybrid>=limit?'#ff9186':'#5ef4cf'
 $('chatContext').textContent='Selected · '+r.id+' · '+money(r.amount)+' · Cutoff '+limit
 if(seen!==current){
  seen=current;pending=false;log.replaceChildren()
  post(hi?'नमस्ते, मैं लेनी हूँ। मैं जोखिम का कारण समझा सकता हूँ और दिखा सकता हूँ कि पैसे कहाँ से आए।':'Hi, I’m Lenny, your FraudLens AI guide. I can explain the risk score for '+r.id+', trace incoming payments, or show you why an alert might be a false alarm.')
 }
}
function stop(){
 if(rec){const old=rec;rec=null;old.abort()}
 if(voice){voice=null;window.speechSynthesis.cancel()}
 box.dataset.state='';$('mic').textContent='🎙 Speak';$('readChat').textContent='Read aloud'
}
function speak(){
 stop()
 if(!window.speechSynthesis){post('Audio unavailable. You can still read the answers here.');return}
 const u=new SpeechSynthesisUtterance(last)
 voice=u;u.lang=/[ऀ-ॿ]/.test(last)?'hi-IN':'en-IN'
 u.onend=u.onerror=()=>{if(voice===u)stop()}
 box.dataset.state='speaking';$('readChat').textContent='Stop'
 window.speechSynthesis.speak(u)
}
function setOpen(on){
 stop();panel.hidden=!on;toggle.setAttribute('aria-expanded',String(on))
 if(on){sync();input.focus()}else toggle.focus({preventScroll:true})
}
function navigate(fn){
 if(page==='case'&&$('note')?.value!==(reviews[rows[current].id]?.note||''))return 'Please save your case note before navigating.'
 setOpen(false);fn();return ''
}
function answer(q){
 const r=rows[current],p=predictions[current],e=evidence(r,p),yes=pending
 pending=false
 const hindi=hi||/[ऀ-ॿ]/.test(q)
 if(/network|graph|नेटवर्क/.test(q))return navigate(openNetwork)
 if(/timeline|time machine|समय/.test(q))return navigate(timeline)
 if(/tour|टूर/.test(q))return navigate(startTour)
 if(/challenge|second opinion|जाँच/.test(q))return navigate(()=>challenge(hindi?'hi':'simple'))
 if(/open lab|open simulator/.test(q))return navigate(()=>show('lab'))
 if(/show suspicious|show.*alert|संदिग्ध/.test(q)){
  const i=predictions.slice(0,end).findLastIndex(a=>a.hybrid>=limit)
  if(i<0)return hindi?'अभी कोई अलर्ट नहीं है।':'No replayed payment meets this cutoff.'
  if(page==='case'&&$('note').value!==(reviews[rows[current].id]?.note||''))return 'Save your notes first.'
  backStack.length=0;openCase(i);sync();pending=true
  return hindi?'चुना गया अलर्ट '+rows[i].id+'। कारण बताऊँ?':'Opened '+rows[i].id+'. Would you like to know why?'
 }
 if(/performance|metrics|accuracy|precision|प्रदर्शन/.test(q)){
  const m=metrics(limit)
  return hindi?'परीक्षण में '+(m.tp+m.fn)+' में से '+m.tp+' धोखाधड़ी के मामले मिले। '+m.fp+' गलत अलर्ट थे।':'Synthetic test at '+limit+' · '+m.tp+' of '+(m.tp+m.fn)+' fraud cases flagged, '+m.fp+' false alarms. Open Performance for the full comparison.'
 }
 if(/incoming|fund|source|पैसे|कहाँ|kaha/.test(q))return hindi?money(r.inflow)+' हाल में मिले। भेजने वालों की संख्या '+r.senders+'। यह स्रोत का प्रमाण नहीं है।':money(r.inflow)+' in recent credits from '+r.senders+' senders. This does not prove those funds financed this payment. Try “Network”.'
 if(/genuine|legit|false positive|असली|सही/.test(q))return hindi?(r.prior&&!r.new_device?'यह डिवाइस पहले दिखा है। ':'')+'ग्राहक से भुगतान की पुष्टि करें। स्कोर धोखाधड़ी का प्रमाण नहीं है।':(e.counter.join(' ')||'No reassuring pattern found.')+' '+e.ask[0]
 if(/shap|model|score|why|flag|risk|explain|kyu|क्यों|जोखिम|hindi|हिंदी/.test(q)||(yes&&/^(yes|ha|sure|हाँ|हां)/.test(q)))return explainPayment(r,p,hindi||/hindi/.test(q)?'hi':/shap|model/.test(q)?'analyst':'simple')
 return hindi?'इस भुगतान का जोखिम, पैसे का स्रोत या नेटवर्क पूछें।':'Try “Why this score?”, “SHAP”, “Incoming funds”, “Performance”, “Time machine”, “Open lab” or “Tour”.'
}
function ask(q,audio=false){
 if(!q.trim())return
 stop();sync();post(q,true);input.value=''
 if(!matchMedia("(prefers-reduced-motion: reduce)").matches)toggle.querySelector("svg").animate([{transform:"rotate(-10deg)"},{transform:"rotate(9deg)"},{transform:"rotate(0deg)"}],420)
 const msg=answer(q.toLowerCase().trim())
 if(msg){post(msg);if(audio)speak()}
}
function prompts(){
 $('prompts').replaceChildren()
 for(const q of hi?['जोखिम क्यों?','सही भुगतान?','पैसे कहाँ से आए?','संदिग्ध','नेटवर्क','जाँच']:['Why this score?','Could it be genuine?','Incoming funds','Show suspicious','Network','SHAP','Challenge']){
  const b=document.createElement('button');b.textContent=q;b.onclick=()=>ask(q);$('prompts').append(b)
 }
}
$('lang').onclick=()=>{stop();hi=!hi;$('lang').textContent=hi?'English':'हिन्दी';prompts();ask(hi?'जोखिम क्यों?':'Why this score?')}
$('askLenny').onsubmit=e=>{e.preventDefault();ask(input.value)}
$('readChat').onclick=()=>voice?stop():speak()
$('mic').onclick=()=>{
 if(rec){stop();return}
 stop()
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!SR){post('Voice input unavailable here. Type your question instead.');return}
 try{
  const s=new SR();rec=s;s.lang=hi?'hi-IN':'en-IN'
  s.onresult=e=>{if(rec===s)ask(e.results[0][0].transcript,true)}
  s.onerror=()=>{if(rec===s){stop();post('Could not hear you. Check microphone permission or type below.')}}
  s.onend=()=>{if(rec===s)stop()}
  s.start();box.dataset.state='listening';$('mic').textContent='Stop mic'
 }catch{stop();post('Microphone unavailable. Please type below.')}
}
toggle.onclick=()=>setOpen(panel.hidden)
$('closeChat').onclick=()=>setOpen(false)
box.onkeydown=e=>{if(e.key==='Escape')setOpen(false)}
document.addEventListener('click',e=>{if(!box.contains(e.target)&&!panel.hidden){stop();panel.hidden=true;toggle.setAttribute("aria-expanded","false")};sync()})
$('cut').addEventListener('input',sync)
sync();prompts()
})()
