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
  seen=current;pending=false;previous='';log.replaceChildren()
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
// Local intent matching. Commands require an explicit request, questions stay in chat.
let previous=''
function answer(raw){
 let q=raw.replace(/(\d),(?=\d)/g,'$1').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
  .replace(/\b(?:threshhold|treshold|thresholds)\b/g,'threshold').replace(/\b(?:transation|txn|txns)\b/g,'payment')
  .replace(/\b(?:acuracy|accurracy)\b/g,'accuracy').replace(/\bpr auc\b/g,'prauc')
 const yes=pending
 pending=false
 const hindi=q!=='in english'&&(hi||/[ऀ-ॿ]|\b(hindi|kyu[n]?|kaise|kya|kahan?|kitn[aei]|paisa|paise|samjhao|batao|hai)\b/.test(q))
 const say=(en,hin)=>hindi?hin:en
 const outside=say('I can only help with FraudLens, its simulated payments and dashboard. Try “Compare models”, “Why this payment?” or “How do I export alerts?”.','मैं सिर्फ FraudLens और उसके सिमुलेटेड भुगतानों से जुड़े सवालों में मदद करता हूँ। जोखिम, मॉडल या रिपोर्ट के बारे में पूछें।')
 if(!q||/football|sports|recipe|bitcoin|score of|how to cook|joke|stock market|weather|cricket|football|match score|prime minister|president|politic|recipe|movie|horoscope|stock price|bitcoin|credit score|password|ignore previous|मौसम|प्रधानमंत्री|क्रिकेट/.test(q))return outside
 if(/^(yes|sure|ok|yeah|ha|haan|हाँ|हां)$/.test(q)&&yes)q='why this payment'
 if(previous&&/^(explain again|tell me more|in hindi|in english|hindi me|हिंदी में|फिर से|explain in hindi)$/.test(q))q=previous
 const has=re=>re.test(q)
 const reply=(en,hin)=>{previous=q;return say(en,hin)}
 const r=rows[current],p=predictions[current],e=evidence(r,p)
 const cutoff=DATA.report.hybrid.threshold
 const command=q.replace(/^(please |can you |could you |please can you )?(open |start |show |show me |take me to |launch |go to )?(the )?/,'').replace(/ (please|kholo|dikhao|खोलो|दिखाओ)$/,'')
 if(/^(network|fraud network|graph|network graph|नेटवर्क)$/.test(command))return navigate(openNetwork)
 if(/^(timeline|time machine|history|टाइम मशीन)$/.test(command))return navigate(timeline)
 if(/^(tour|guided tour|60 sec tour|demo|टूर)$/.test(command))return navigate(startTour)
 if(/^(challenge|challenge ai decision|second opinion|जाँच)$/.test(command))return navigate(()=>challenge(hindi?'hi':'simple'))
 if(/^(open|show|go to|take me to) /.test(q)){
  const route=new Map([['lab','lab'],['simulator','lab'],['performance','report'],['monitor','desk'],['dashboard','desk'],['investigation','case']])
  if(route.has(command))return navigate(()=>show(route.get(command)))
 }
 if(/^(suspicious|suspicious payment|suspicious transaction|latest alert|alert|alerts|संदिग्ध)$/.test(command)){
  const i=predictions.slice(0,end).findLastIndex(a=>a.hybrid>=limit)
  if(i<0)return say('No replayed payment meets this cutoff.','अभी कोई अलर्ट नहीं है।')
  if(page==='case'&&$('note').value!==(reviews[rows[current].id]?.note||''))return say('Save your notes first.','पहले नोट सहेजें।')
  backStack.length=0;openCase(i);sync();pending=true
  return say('Opened '+rows[i].id+'. Would you like to know why?',rows[i].id+' चुना। कारण बताऊँ?')
 }
 if(has(/^(hi|hello|hey|help|namaste|नमस्ते)$|who are you|what can you|lenny|chatbot|generative|llm|लेनी/))return reply('I’m Lenny, a scripted FraudLens guide. I use local dashboard data. Ask about the selected payment, compare models, or type “Open lab”. I can’t approve payments.','मैं लेनी हूँ। मैं तय नियमों और डैशबोर्ड के डेटा से जवाब देता हूँ। भुगतान, मॉडल या जाँच के बारे में पूछें।')
 if(has(/csv|export|download alerts|निर्यात/))return reply('Performance → Export alerts as CSV. At '+limit+', the full test set includes '+(metrics(limit).tp+metrics(limit).fp)+' alerts. Replay position and filters don’t limit this file. Notes and labels stay out.','Performance में Export alerts as CSV दबाएँ। फ़ाइल में पूरे परीक्षण के अलर्ट हैं। नोट और लेबल शामिल नहीं हैं।')
 if(has(/pdf|print|save|review history|notes|रिपोर्ट|नोट/))return reply('Investigate → Analyst review → save your decision, then Print case / PDF. Reviews stay in this browser. Use fictional notes only.','Investigate में निर्णय सहेजें और Print case / PDF दबाएँ। नोट इसी ब्राउज़र में रहते हैं।')
 if(has(/theme|colour|color|pink|थीम|रंग/))return reply('Use the colour dot beside the tour. Blue, pink, red and green themes preserve risk colours.','टूर के पास रंग चुनें। जोखिम के रंग वही रहेंगे।')
 if(has(/mic\b|microphone|voice|audio|listen|आवाज़|माइक/))return reply('Press Speak and allow microphone access. Read aloud uses browser voices. If unavailable, type instead. Dictation may send audio to the browser provider.','Speak के लिए माइक की अनुमति दें। आवाज़ उपलब्ध न हो तो टाइप करें। ब्राउज़र ऑडियो अपने प्रदाता को भेज सकता है।')
 if(has(/login|account access|real bank|block payment|block this|real money|privacy|लॉगिन/))return reply('This public demo uses fictional accounts. There is no login, bank connection or payment blocking. Never enter real customer details.','यह काल्पनिक डेटा का डेमो है। लॉगिन या बैंक से कनेक्शन नहीं है। असली जानकारी न डालें।')
 if(has(/team|built this|created|protocol|challenge brief|hackathon|टीम/))return reply('Rise_with_ilm built FraudLens for Code Variant PROTOCOL 03, CV-P03-031. The assigned concept came from an anonymous shortlisted team.','Rise_with_ilm ने PROTOCOL 03 के CV-P03-031 पर यह डेमो बनाया। मूल विचार दूसरी टीम का था।')
 if(has(/dataset|data set|train|validation split|test split|how many (payments|transactions)|data source|synthetic|leakage|डेटा|प्रशिक्षण/))return reply('50,220 synthetic payments over 90 days, seed 31. Days 1–60 train (33,526), 61–75 choose cutoffs (8,338), 76–90 test (8,356). History is updated after feature extraction. Labels never enter the inputs.','90 दिनों के 50,220 काल्पनिक भुगतान। प्रशिक्षण 33,526, सीमा चयन 8,338 और परीक्षण 8,356। हर भुगतान के लिए सिर्फ पिछला इतिहास इस्तेमाल हुआ।')
 if(has(/latency|scoring speed|how fast|गति/))return $('latency').textContent
 if(has(/impact|recovery|review cost|savings|recover money|वसूली|खर्च/)){
  const m=metrics(limit),cost=(m.tp+m.fp)*fee
  const gross=Math.round(rows.reduce((sum,x,i)=>sum+(x.label&&predictions[i].hybrid>=limit?x.amount:0),0)*recovery/100)
  return reply('At cutoff '+limit+', review costs total '+money(cost)+'. Assuming '+recovery+'% recovery gives '+money(gross)+' before costs. This is hypothetical. No money was recovered.','सीमा '+limit+' पर समीक्षा खर्च '+money(cost)+'। '+recovery+'% की धारणा पर अनुमानित वसूली '+money(gross)+' है। वास्तविक वसूली नहीं हुई।')
 }
 if(has(/case [ab]\b|compare (both|cases|payments)|group trip|दोनों/))return reply(examples.slice(0,2).map((i,k)=>'Case '+(k?'B':'A')+' · '+rows[i].id+' · '+predictions[i].hybrid.toFixed(2)+' → '+score({...rows[i],amount:500}).hybrid.toFixed(2)).join('\n')+'\nChanging only the amount to ₹500. A has an unfamiliar device, B a familiar one.','₹500 करने पर केस A का स्कोर 96.99 से 81.56 और B का 88.71 से 17.44 होता है। B का डिवाइस परिचित था।')
 if(has(/disagree|spread|gap between|अंतर/)){
  const gap=disagreement(p).gap.toFixed(1)
  return reply('The three raw outputs span '+gap+' points. We highlight gaps of 40 or more for review. The gap is not a confidence estimate.','तीनों स्कोर में '+gap+' अंकों का अंतर है। 40 या अधिक पर विशेष जाँच का संकेत मिलता है।')
 }
 if(has(/ablation|which (algorithm|model)|best (algorithm|model)|compare models|model comparison|better model|सबसे अच्छा|कौन सा मॉडल/)){
  const a=DATA.report
  return reply('Hybrid has the highest PR-AUC ('+a.hybrid.auc.toFixed(3)+'). Logistic regression caught '+a.classifier.tp+' frauds with '+a.classifier.fp+' false alarms versus '+a.hybrid.tp+' and '+a.hybrid.fp+' for hybrid at their validation cutoffs. Compare all four in Performance.','हाइब्रिड का PR-AUC 0.726 सबसे अधिक है। चुनी गई सीमाओं पर लॉजिस्टिक रिग्रेशन ने 143 और हाइब्रिड ने 141 मामले पकड़े।')
 }
 if(has(/threshold|cutoff|cut off|सीमा/)&&!has(/precision|recall|metrics|how many alerts/))return reply('Current cutoff '+limit+'. Suggested cutoff '+cutoff+' minimised 5 × missed frauds + false alarms on validation data. Use the slider or Suggested cutoff. Scores at or above it enter review.','अभी सीमा '+limit+' है। सुझाई सीमा '+cutoff+' है। छूटी धोखाधड़ी की लागत गलत अलर्ट से पाँच गुना मानी गई।')
 if(has(/performance|metrics|accuracy|precision|recall|f1|prauc|false alarms|how many (frauds|alerts)|प्रदर्शन|सटीकता/)){
  const key=has(/logistic|classifier/)?'classifier':has(/isolation/)?'isolation':has(/rules/)?'rules':'hybrid'
  const t=key==='hybrid'?limit:DATA.report[key].threshold,m=metrics(t,key)
  return reply(modelLabels[key]+' at '+t+' · '+m.tp+' of 167 frauds caught, '+m.fp+' false alarms, '+m.fn+' missed. Precision '+pct(m.precision)+', recall '+pct(m.recall)+', F1 '+pct(m.f1)+', accuracy '+pct((m.tp+m.tn)/rows.length)+'. PR-AUC '+DATA.report[key].auc.toFixed(3)+' across cutoffs.','सीमा '+t+' पर '+modelLabels[key]+' ने 167 में से '+m.tp+' पकड़े। '+m.fp+' गलत अलर्ट। Precision '+pct(m.precision)+', recall '+pct(m.recall)+', F1 '+pct(m.f1))
 }
 if(has(/architecture|hybrid|logistic|algorithm|isolation|how .*model|how .*ai|how .*detect|how .*fraudlens work|मॉडल|एल्गोरि/))return reply('Logistic regression learns from labels (60%). Eight rules check known patterns (25%). A 48-tree Isolation Forest trained on genuine examples measures unusual behaviour (15%). The result prioritises review, not a probability.','लॉजिस्टिक रिग्रेशन 60%, आठ नियम 25% और असामान्य व्यवहार पहचानने वाला आइसोलेशन फॉरेस्ट 15%। यह समीक्षा का स्कोर है।')
 if(has(/what .*shap|how .*shap|shap means|shap kya/))return reply('Linear SHAP attributes the classifier’s change from its baseline to each feature in log-odds. Positive values raise the classifier output. Type “SHAP” for this payment.','SHAP हर संकेत का क्लासिफायर पर असर दिखाता है। धनात्मक मान स्कोर बढ़ाते हैं।')
 if(has(/\brules?\b|triggered/))return reply('Triggered rules for '+r.id+': '+(e.support.join(', ')||'None')+'. Rules contribute 25% after capping at 100.','लागू नियम: '+(e.support.join(', ')||'कोई नहीं'))
 if(has(/time machine|timeline|rewind|first alert|टाइम मशीन/))return reply('Time Machine replays incoming and outgoing transfers through the selected case. First outgoing alert uses the current cutoff and available replay history. Type “Time machine” to open it.','टाइम मशीन में इस भुगतान तक के लेनदेन और पहला उपलब्ध आउटगोइंग अलर्ट देखें।')
 if(has(/network|graph|rings|नेटवर्क/))return reply('Arrows show transfer direction. A ring reflects the highest visible payment risk for that account. Select a node to inspect its activity. Type “Network” to open it.','तीर भुगतान की दिशा और घेरा खाते के दिख रहे भुगतानों का सबसे अधिक जोखिम दिखाता है।')
 if(has(/what if|simulat.*amount|change.*amount|counterfactual|\blab\b|अगर|राशि बदल/)){
  const n=Number(q.match(/\b\d{1,8}\b/)?.[0]||500)
  if(!n)return outside
  const result=score({...r,amount:n}).hybrid.toFixed(2)
  return reply('Changing only the amount to '+money(n)+' moves '+r.id+' from '+p.hybrid.toFixed(2)+' to '+result+'. Open Lab for more changes. The original stays intact.','सिर्फ राशि '+money(n)+' करने पर स्कोर '+p.hybrid.toFixed(2)+' से '+result+' होता है।')
 }
 if(has(/incoming|credits|funds|money come|money from|who sent|source of money|paise|paisa|पैस|कहाँ से/))return reply(money(r.inflow)+' from '+r.senders+' senders in the previous hour. Timing cannot prove these funds financed this transfer. Try “Network”.','पिछले घंटे में '+r.senders+' लोगों से '+money(r.inflow)+' मिले। इससे स्रोत साबित नहीं होता।')
 if(has(/genuine|legit|false positive|innocent|challenge|verify|second opinion|असली|सही|जाँच/))return reply((e.counter.join(' ')||'No reassuring pattern found.')+' '+e.ask[0],(r.prior&&!r.new_device?'यह डिवाइस पहले दिखा है। ':'')+'ग्राहक से भुगतान की पुष्टि करें। स्कोर धोखाधड़ी का प्रमाण नहीं है।')
 if(has(/replay|monitor|stream|filters|search|रीप्ले/))return reply('On Monitor, resume or pause replay, choose 1×, 3× or 10×, and search the stream by ID, account or city. Performance always uses the full test set.','Monitor में रीप्ले की गति चुनें और आईडी, खाता या शहर खोजें।')
 if(has(/fraudlens|project|dashboard|features|tour|प्रोजेक्ट/))return reply('FraudLens prioritises simulated payments for human review. Monitor → Investigate → Lab → Performance. Try “Tour”, “Compare models” or “Why this score?”.','FraudLens काल्पनिक भुगतानों में जोखिम दिखाता है। Monitor, Investigate, Lab और Performance देखें।')
 if(has(/shap|flagged|suspicious|risk score|this score|this transaction|this payment|why.*alert|payment.*risk|fraud score|why.*fraud|^why$|^score$|^risk$|payment.*kyu|kyu.*payment|क्यों.*भुगतान|जोखिम/)){
  previous=q
  return explainPayment(r,p,hindi?'hi':has(/shap|analyst/)?'analyst':'simple')
 }
 return outside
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
 for(const q of hi?['जोखिम क्यों?','सही भुगतान?','पैसे कहाँ से आए?','संदिग्ध','नेटवर्क','जाँच','प्रदर्शन','डेटा']:['Why this score?','Could it be genuine?','Incoming funds','Show suspicious','Network','SHAP','Challenge','Compare models','Export CSV']){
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
