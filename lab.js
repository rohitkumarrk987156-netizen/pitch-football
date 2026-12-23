tabs.push('Academy','Dribbling','Shooting zones','Ball speed','Technique','Match log','Run tracker')
const opt=(label,v,current)=>`<option value="${v}" ${v===current?'selected':''}>${label}</option>`
const sum=a=>a.reduce((x,y)=>x+y,0),ratio=(x,y)=>y?(x*100/y).toFixed(1)+'%':'—'
const head=(title,sub)=>`<small class="tag">PITCH / Performance</small><h1>${title}</h1><p>${sub}</p>`
const num=(name,label,max=999,value=0,min=0,step=1)=>`<label>${label}<input type="number" name="${name}" min="${min}" max="${max}" value="${value}" step="${step}" required></label>`
const onDay=()=>`<label>Date<input type="date" name="day" value="${date(0)}" max="${date(0)}" required></label>`
const dataOf=f=>Object.fromEntries(new FormData(f))
const eventsOf=(p,k)=>(p?.events||[]).filter(x=>x.kind===k)
let drStart=0,drTimer,attempts=[],aim=5,clipURL='',marks=[null,null],matchRole=0,saving=false
function clearTools(){
 clearInterval(drTimer);drStart=0;attempts=[];marks=[null,null]
 if(clipURL)URL.revokeObjectURL(clipURL);clipURL=''
 if(typeof cancelRun==='function')cancelRun()
}
function canChange(){
 if(saving)return false
 if(run&& !confirm('Leave and discard this unsaved run?'))return false
 clearTools();return true
}
function shortcuts(){return '<section class="row"><b>Practice tools</b>'+[14,15,16,17,19,20].map(i=>btn(tabs[i],'go('+i+')','mode')).join(' ')+'</section>'}
function phasePage(){
 const coach=player.position==='Coach',p=coach?player.team[pick]:player
 if(page===14)return academy()
 if(page===20)return runPage(p,coach)
 if(coach&&page===18)return '<div class="row"><h1>Coach assessment</h1>'+selector(pick,'pick')+'</div>'+(p?technique(p):'Ask a player to join your squad.')
 return ({15:dribble,16:zones,17:videoLab,18:()=>technique(player),19:matchLog})[page]()
}
async function saveEvent(kind,v,day=date(0)){
 if(saving)return
 saving=true
 try{
  const r=await fetch('/api/activity',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,day,v,pid:player.team?.[pick]?.id})})
  const result=await r.json()
  if(!r.ok)throw Error(result)
  if(kind==='run')saveRoute(result.events.find(e=>e.kind==='run')?.id)
  player=result;prepare(player);player.team?.forEach(prepare)
  clearTools();render();toast('Saved to history.')
 }catch(e){alert(e.message)}finally{saving=false}
}
function historyList(p,kind,format){
 let items=eventsOf(p,kind)
 return '<section><h2>History · '+items.length+'</h2>'+ (items.map((e,i)=>`<div class="entry"><div class="row"><small>${e.day} ${e.coach?'· Coach assessment':''}</small>${p===player?btn('Delete','eraseEvent('+e.id+')','danger'):''}</div>${format(e.v,items[i+1]?.v,e)}</div>`).join('')||'<p>Saved results will appear here.</p>')+'</section>'
}
async function eraseEvent(id){
 if(confirm('Delete this entry permanently?')&&canChange()){
  await api('erase',{id})
  if(!player.events.some(x=>x.id===id))localStorage.removeItem(routeKey(id))
 }
}
function drScore([t,m,l]){return Math.max(0,Math.round(Math.min(100,1200/t)-5*m-3*l))}
function drResult(v,prev){
 let diff=prev?drScore(v)-drScore(prev):0
 return `<strong>${drScore(v)}/100</strong> · ${v[0]} s · ${v[1]} missed · ${v[2]} control losses ${prev?' · '+(diff>0?'+':'')+diff+' pts vs previous':''}`
}
function drClock(){
 const f=$('#drForm'),el=f.elements.t
 if(drStart){clearInterval(drTimer);el.value=((performance.now()-drStart)/1000).toFixed(2);drStart=0;$('#drBtn').textContent='Start timer';drPreview();return}
 drStart=performance.now();$('#drBtn').textContent='Stop timer'
 drTimer=setInterval(()=>el.value=((performance.now()-drStart)/1000).toFixed(2),40)
}
function drPreview(){let {t,m,l}=dataOf($('#drForm'));$('#drPreview').innerHTML=+t>=4&&+t<=180?drResult([+t,+m,+l],eventsOf(player,'dribble')[0]?.v):'Enter 4–180 seconds.'}
function dribble(){
 return head('Dribbling assessment','Five cones, 2 m gaps. Start 2 m before the first cone, weave out and return across the line.')+`
 <section><form id="drForm" oninput="drPreview()" onsubmit="event.preventDefault();if(drStart)return alert('Stop the clock first.');let {t,m,l,day}=dataOf(this);saveEvent('dribble',[+t,+m,+l],day)">
 <div class="grid">${num('t','Course time (s)',180,'',4,.01)+num('m','Missed cones',50)+num('l','Control losses',50)}</div>
 <button id="drBtn" type="button" class="mode" onclick="drClock()">Start timer</button>
 <aside id="drPreview">12 s target. Score = min(100, 1200 ÷ seconds) − 5 per missed cone − 3 per control loss. Minimum 0. Custom drill score, separate from PPR.</aside>
 ${onDay()}<button class="lime">Save dribble</button></form></section>`+historyList(player,'dribble',drResult)
}
function zoneStats(v){
 let a=0,b=0,h=Array(9).fill(0)
 for(let i=0;i<v.length;i+=2){if(v[i+1]){b++;h[v[i+1]-1]++}if(v[i]===v[i+1])a++}
 let n=v.length/2
 return '<p><b>'+n+'/20 shots</b> · Target '+a+' ('+ratio(a,n)+') · Wrong zone '+(b-a)+' · Outside '+(n-b)+' · On frame '+ratio(b,n)+'</p><div class="goal heat">'+h.map((x,i)=>'<div style="background:rgba(119,192,40,'+(x/Math.max(1,...h)*.79)+')">'+x+'</div>').join('')+'</div>'
}
function zoneGrid(target){
 return '<div class="goal">'+Array.from({length:9},(_,i)=>btn(i+1,target?'aim='+(i+1)+';render()':'land('+(i+1)+')',target&&aim===i+1?'lime':'mode')).join('')+'</div>'
}
function land(n){if(attempts.length<40){attempts.push(aim,n);render()}else alert('All 20 shots logged. Save or undo.')}
function zones(){
 return head('9-zone shooting','Face an empty goal. Pick the intended zone, then tap where the ball crossed the goal line. Only a matching zone counts as a target hit.')+`
 <div class="split"><section><h2>1 · Aim for zone ${aim}</h2>${zoneGrid(true)}<h2>2 · Record landing</h2>${zoneGrid(false)}${btn('Outside goal','land(0)','mode')} ${btn('Undo last','attempts.splice(-2);render()','mode')}</section>
 <section><h2>Landing heatmap</h2>${zoneStats(attempts)}<small>Numbers show actual landing counts. This drill is separate from the two-corner PPR test.</small><p>${attempts.length===40?btn('Save 20 shots',"saveEvent('zones',attempts)",'lime'):'Complete 20 attempts to save.'}</p></section></div>`+historyList(player,'zones',zoneStats)
}
function loadClip(file){
 if(!file)return
 if(clipURL)URL.revokeObjectURL(clipURL)
 clipURL=URL.createObjectURL(file);marks=[null,null]
 let v=$('#clip');v.src=clipURL;v.playbackRate=.25;$('#speedOut').textContent='Mark contact and arrival.'
}
function stepFrame(d){
 const v=$('#clip');if(!v.duration)return
 v.pause();v.currentTime=Math.min(v.duration,Math.max(0,v.currentTime+d/(+$('#fps').value||30)))
}
function markTime(i){
 let v=$('#clip');if(!v.duration)return alert('Choose a playable local video.')
 v.pause();marks[i]=v.currentTime;speedPreview()
}
function speedText([dist,a,b,fps]){
 let t=b-a,ms=dist/t
 return `<strong>${(ms*3.6).toFixed(1)} km/h</strong> · ${ms.toFixed(2)} m/s<p>${dist} m in ${t.toFixed(3)} seconds · ${fps} fps setting</p>`
}
function speedPreview(save=false){
 let [a,b]=marks,v=[+$('#dist').value,a,b,+$('#fps').value]
 let ok=a!==null&&b!==null&&b>a&&v[0]/(b-a)<=70&&v[0]>=.1&&v[0]<=150&&v[3]>=1&&v[3]<=480
 $('#speedOut').innerHTML='<p>Contact '+(a?.toFixed(3)??'—')+' s · Arrival '+(b?.toFixed(3)??'—')+' s</p>'+(ok?speedText(v):'Check the distance, FPS and both time marks. Contact must come first.')
 if(save&&ok)saveEvent('video',v)
}
function videoLab(){
 return head('Ball speed','Choose a real-time video. It stays on this device. Save stores distance, time marks and FPS only.')+`
 <div class="split"><section><input type="file" accept="video/*" onchange="loadClip(this.files[0])">
 <video controls playsinline id="clip" ontimeupdate="$('#stamp').textContent=this.currentTime.toFixed(3)+' s'" onerror="$('#stamp').textContent='Try an H.264 MP4 file.'"></video>
 <div class="row"><b id="stamp">0.000 s</b><select aria-label="Playback" onchange="$('#clip').playbackRate=+this.value"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1">1×</option></select></div>
 <p>${btn('− Frame','stepFrame(-1)','mode')} ${btn('+ Frame','stepFrame(1)','mode')}</p>${btn('Mark contact','markTime(0)')} ${btn('Mark arrival','markTime(1)')}
 <p><small>Frame steps seek by 1/FPS. Variable frame rates and browser seeking can shift the visible frame. Use original real-time footage, not a stretched slow-motion export.</small></p></section>
 <section><h2>Average speed</h2><label>Calibrated distance (m)<input type="number" id="dist" value="11" min=".1" max="150" step=".01" oninput="speedPreview()"></label>
 <label>Source FPS<input id="fps" type="number" value="30" step=".01" oninput="speedPreview()"></label><aside id="speedOut">Choose the moment the ball leaves the foot and the moment it reaches the measured line.</aside>
 ${btn('Save speed','speedPreview(true)','lime')}<p>Estimate = distance ÷ elapsed time. Measures average speed along the marked distance, not impact force or power.</p></section></div>`+historyList(player,'video',speedText)
}
const cues=['Balance','Plant foot','Ball contact','Body position','Follow-through'],fixes=['Finish under control before increasing speed.','Check placement beside the ball.','Repeat the intended contact at low speed.','Check trunk position against your target.','Finish the swing along the intended line.']
function techText(v){return '<strong>'+sum(v)+'/100</strong><p>'+cues.map((c,i)=>c+' '+v[i]).join(' · ')+'</p>'+ (Math.min(...v)===20?'Repeat for consistency.':fixes[v.indexOf(Math.min(...v))])}
function technique(p){
 return (p===player?'<h1>Technique review</h1>':'')+`<section><h2>${esc(p.name)} · ${p===player?'Self-review':'Coach review'}</h2><p>Watch a shot together. Score each cue from 0 (missing) to 10 (inconsistent) to 20 (consistent). This is a human observation.</p><form id="tech" oninput="$('#tips').innerHTML=techText(Array.from(new FormData(this).values(),Number))" onsubmit="event.preventDefault();saveEvent('technique',Array.from(new FormData(this).values(),Number))"><div class="grid">${cues.map((c,i)=>num('c'+i,c,20,'')).join('')}</div><aside id="tips">Fill all five cues for a score.</aside><button class="lime">Save assessment</button></form></section>`+historyList(p,'technique',techText)
}
const matchFields=['Minutes','Goals','Assists','Passes attempted','Completed passes','Dribbles tried','Successful dribbles','Shots','Shots on target','Tackles attempted','Tackles won','Interceptions','Possession lost','Yellow cards','Red cards','Saves','Shots on target faced','Clean sheet (0 or 1)']
function matchText(v){
 const role=['Finishing · '+ratio(v[1],v[7]),'Pass completion · '+ratio(v[4],v[3]),'Tackle success · '+ratio(v[10],v[9]),'Save rate · '+ratio(v[15],v[16])][matchRole]
 return '<h3>'+role+'</h3><p>'+v[0]+' min · '+v[1]+' goals · '+v[2]+' assists · Dribbling '+ratio(v[6],v[5])+' · On target '+ratio(v[8],v[7])+'</p><details><summary>All statistics</summary>'+matchFields.map((n,i)=>n+' · '+v[i]).join('<br>')+'</details>'
}
function matchLog(){
 matchRole=group(player)
 return head('Match log','Record one player’s match statistics. Count goals among shots on target. Feedback highlights the current position group.')+`
 <section><form onsubmit="event.preventDefault();let d=dataOf(this);saveEvent('match',matchFields.map((_,i)=>+d['m'+i]),d.day)">${onDay()}<div class="grid">${matchFields.map((n,i)=>num('m'+i,n,i===0?150:i===13?2:[14,17].includes(i)?1:999,i===0?90:0,i===0?1:0)).join('')}</div><button class="lime">Save match</button></form></section>`+matchBars(player)+historyList(player,'match',matchText)
}
function matchBars(p){
 return '<section><h2>'+esc(p.name)+' · Recent matches</h2><small>Pass completion · up to five records</small>'+eventsOf(p,'match').slice(0,5).map(({day,v})=>'<p>'+day+' · '+ratio(v[4],v[3])+' · '+v[1]+' goals · '+v[2]+' assists</p><progress max="100" value="'+(v[3]?100*v[4]/v[3]:0)+'"></progress>').join('')+'</section>'
}
const oldCompare=compare
compare=function(){
 const a=player.team[pick],b=player.team[other]
 return oldCompare()+(a&&b&&a!==b?'<div class="split equal">'+[a,b].map(p=>matchBars(p)+runComparison(p)).map(x=>'<div>'+x+'</div>').join('')+'</div>':'')
}
