let run=null,watchId=null,beat=null,lock=null,runMode=0
const modes=['Ground','Road','Distance','Time','Intervals']
const fmt=s=>[Math.floor(s/3600),Math.floor(s%3600/60),Math.floor(s%60)].map(x=>String(x).padStart(2,'0')).join(':')
const pace=k=>k>0?fmt(Math.round(3600/k)).replace(/^00:/,'')+' /km':'—'
const km=m=>(m/1000).toFixed(2)+' km'
const routeKey=id=>'pitch-route-'+player.id+'-'+id
const active=r=>r.bank+(r.live?(performance.now()-r.start)/1000:0)
function releaseGPS(){
 if(watchId!==null)navigator.geolocation.clearWatch(watchId)
 watchId=null;clearInterval(beat)
 lock?.release().catch(()=>{});lock=null
}
function cancelRun(){releaseGPS();run=null}
function saveRoute(id){
 if(run&&id&&$('#routeOpt')?.checked){
  try{localStorage.setItem(routeKey(id),JSON.stringify(run.path))}catch{alert('Summary saved. Browser storage was full, so the route was skipped.')}
 }
}
function routeSvg(points){
 const a=points.filter(Boolean)
 if(a.length<2)return '<p>Waiting for movement…</p>'
 let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity
 for(const [i,j] of a){x=Math.min(x,i);X=Math.max(X,i);y=Math.min(y,j);Y=Math.max(Y,j)}
 const scale=Math.min(440/Math.max(1,X-x),205/Math.max(1,Y-y))
 const xy=([i,j])=>[235+(i-(x+X)/2)*scale,120-(j-(y+Y)/2)*scale]
 let start=true,line=''
 for(const pt of points){if(!pt){start=true;continue}line+=(start?'M':'L')+xy(pt).join(' ');start=false}
 const dot=(pt,c)=>{let [i,j]=xy(pt);return '<circle cx="'+i+'" cy="'+j+'" r="6" fill="'+c+'"/>'}
 return '<svg viewBox="0 0 470 240" class="route" aria-label="Local GPS route, north up"><path stroke="#cafa52" stroke-width="4" fill="none" d="'+line+'"/>'+dot(a[0],'white')+dot(a.at(-1),'orange')+'</svg>'
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function gpsPoint(pos){
 let r=run;if(!r?.live)return
 const {accuracy,latitude,longitude}=pos.coords,t=pos.timestamp/1000
 r.acc=accuracy
 if(!Number.isFinite(accuracy)||accuracy>25){r.info='Weak signal. Waiting for accuracy within 25 m.';return}
 if(!r.origin)r.origin=[latitude,longitude]
 let pt=[(longitude-r.origin[1])*111195*Math.cos(r.origin[0]*Math.PI/180),(latitude-r.origin[0])*111195,t]
 if(!r.last||t-r.last[2]>15){
  if(r.last){r.path.push(null);r.gaps=1;r.speed=0;r.info='GPS gap excluded.'}
  r.last=pt;r.path.push(pt);return
 }
 const previous=r.last
 let step=dist(r.last,pt),dt=t-r.last[2]
 if(dt<=0||step<Math.max(2.5,accuracy*.45)||step/dt>12)return
 r.speed=step/dt*3.6;r.top=Math.max(r.top,r.speed);r.metres+=step;r.last=pt;r.path.push(pt);r.info='Tracking'
 if(r.mode===0){
  let from=dist([0,0],pt)
  if(from>35)r.away=true
  const before=dist([0,0],previous), radius=Math.max(10,Math.min(16,accuracy))
  const closest=from<=2.5?r.metres:before<=radius&&from>=before?r.metres-step:0
  if(r.away&&closest-r.prevLap>=Math.max(90,r.lap*.65)){
   r.laps++;r.away=false
   if(r.laps===1){r.lap=Math.round(closest);$('#lapValue').value=r.lap;$('#lapConfirm').hidden=false}
   r.prevLap=closest
  }
 }
 let seconds=active(r)
 if(seconds-r.bucket>=30){
  r.splits.push((r.metres-r.bucketM)*3.6/(seconds-r.bucket));r.bucket=seconds;r.bucketM=r.metres
  if(r.splits.length>180)r.splits=[(r.splits[0]+r.splits[1])/2,...r.splits.slice(2)]
 }
}
function pauseRun(message='Paused'){
 if(!run?.live)return
 run.bank=active(run);run.live=false;run.last=null;run.speed=0;run.info=message;run.path.push(null)
 releaseGPS();paintRun()
}
async function resumeRun(){
 const r=run
 if(!r||r.live||r.done)return
 r.live=true;r.start=performance.now();r.info='Waiting for a GPS fix…'
 try{
  watchId=navigator.geolocation.watchPosition(p=>{if(run===r)gpsPoint(p)},e=>{
   if(r!==run)return
   if(e.code===1)pauseRun('Permission denied. Allow location for this site and resume.')
   else{r.info='No reliable GPS signal.';r.gaps=1}
  },{enableHighAccuracy:true,maximumAge:0,timeout:15000})
  beat=setInterval(paintRun,500);paintRun()
 }catch{pauseRun('GPS unavailable. Use a phone on HTTPS.');return}
 try{
  let l=await navigator.wakeLock.request('screen')
  if(run===r&&r.live)lock=l;else await l.release()
 }catch{}
}
function startRun(e){
 e.preventDefault()
 if(run)return
 if(!navigator.geolocation||!isSecureContext)return alert('Open the HTTPS site on your GPS-enabled phone.')
 const d=dataOf(e.target)
 run={mode:runMode,goal:+d.goal||0,work:+d.work||60,rest:+d.rest||30,weight:+d.weight||0,metres:0,bank:0,live:false,done:false,gaps:0,path:[],laps:0,lap:0,prevLap:0,top:0,speed:0,splits:[],bucket:0,bucketM:0}
 render();resumeRun()
}
function stopRun(){pauseRun('Stopped');run.done=true;paintRun()}
function confirmLap(){
 let n=+$('#lapValue').value
 if(n<90||n>50000||!Number.isFinite(n))return alert('Check lap length in metres.')
 run.lap=n;run.confirmed=true;run.info='Lap length confirmed';paintRun()
}
function runData(r){
 let s=active(r),m=r.metres
 if(r.mode===0&&r.confirmed)m=r.laps*r.lap+Math.max(0,r.metres-r.prevLap)
 let avg=s?3.6*m/s:0
 return [r.mode,s,m,r.top,r.lap,r.laps,Math.round(r.weight*m/1000),r.goal,r.gaps,r.mode===4?r.work+r.rest:0,...(r.splits.length?r.splits:[avg])]
}
function paintRun(){
 let r=run;if(!r||!$('#readings'))return
 let [mode,s,m,top,lap,laps,kcal,goal]=runData(r),avg=s?m*3.6/s:0
 let target=mode===2?m>=goal:mode===3?s>=goal:false
 let hint=mode===4?((s%(r.work+r.rest))<r.work?'Work ':'Recover ')+Math.ceil(((s%(r.work+r.rest))<r.work?r.work:r.work+r.rest)-s%(r.work+r.rest))+' s':mode===2?km(goal)+' target':mode===3?fmt(goal)+' target':''
 $('#readings').innerHTML=`<h1>${km(m)} · ${fmt(s)}</h1><p>${r.info} · GPS ${r.acc?'±'+r.acc.toFixed(0)+' m':'pending'} · ${lock&&!lock.released?'Screen lock held':'Keep screen on'}</p>
 <div class="statline"><b>Now ${r.last&&Date.now()/1000-r.last[2]<6?r.speed.toFixed(1):0} km/h</b><b>Avg ${avg.toFixed(1)} km/h</b><b>Peak ${top.toFixed(1)} km/h</b><b>${pace(avg)}</b><b>${kcal?kcal+' kcal est.':''}</b></div>
 <p>${mode===0?laps+' completed laps · '+(lap?lap+' m '+(r.confirmed?'confirmed':'estimate'):'return to start for lap detection'):hint} ${target?'· Target reached':''}</p>`
 if(r.drawn!==r.path.length){$('#trace').innerHTML=routeSvg(r.path);r.drawn=r.path.length}
 const key=String(r.done)+r.live
 if($('#controls').dataset.key!==key){
 $('#controls').dataset.key=key
 $('#controls').innerHTML=r.done?btn('Save run','commitRun()','lime'):btn(r.live?'Pause':'Resume',r.live?'pauseRun()':'resumeRun()','lime')+' '+btn('Stop','stopRun()','mode')
 }
 if(target&&r.live)stopRun()
}
function commitRun(){
 if(!run?.done)return
 let v=runData(run)
 if(v[1]<1||v[2]<1||v[2]>v[1]*13)return alert('No valid distance yet. Check GPS or lap correction.')
 saveEvent('run',v)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run?.live){run.gaps=1;pauseRun('Auto-paused when screen was hidden. Resume to continue.')}})
window.addEventListener('pagehide',()=>{if(run?.live)pauseRun()})
function runSetup(){
 return `<section><h2>Start a run</h2><form onsubmit="startRun(event)">
 <label>Mode<select id="runMode" onchange="runMode=+this.value;render()">${modes.map((n,i)=>opt(n,i,runMode)).join('')}</select></label>
 ${runMode===2?num('goal','Target metres · 1k, 3k, 5k, 10k or custom',50000,5000,50):runMode===3?num('goal','Target seconds · 720 = 12 min, 2700 = 45 min',86400,720,10):runMode===4?num('work','Work seconds',3600,60,5)+num('rest','Recovery seconds',3600,30,5):''}
 ${num('weight','Optional weight in kg · 0 skips calorie estimate',300,0,0,.1)}
 <small>Very rough estimate of 1 kcal per kg per km. Only the estimate is saved.</small>
 <aside>Start outdoors at the line with phone location enabled. Keep this page visible. Hidden screens auto-pause. GPS distance is approximate. Ground mode needs a clear loop of at least 90 m and a point over 35 m from the start. Confirm the first estimate before using corrected lap lengths.</aside>
 <p>GPS points stay on your device. Saved summaries are visible to your assigned coach. No location access until you press Start.</p>
 <button class="lime">Start GPS run</button></form></section>`
}
function runMetrics(v){
 let [mode,s,m,top,lap,laps,kcal,goal,gaps,interval,...splits]=v
 let avg=m/s*3.6,mean=sum(splits)/splits.length,dev=Math.sqrt(sum(splits.map(x=>(x-mean)**2))/splits.length)
 let n=Math.max(1,Math.floor(splits.length/3)),first=sum(splits.slice(0,n))/n,last=sum(splits.slice(-n))/n
 return `<h3>${modes[mode]} · ${km(m)} in ${fmt(s)}</h3><p>Average ${avg.toFixed(2)} km/h · Peak ${top.toFixed(1)} km/h · ${pace(avg)} ${lap?'· '+laps+' laps at ~'+lap+' m':''} ${kcal?'· ~'+kcal+' kcal':''} ${interval?'· '+interval+' s interval cycle':''}</p><p>${splits.length>=3&&first?'Speed variation '+(dev/mean*100).toFixed(1)+'% · First-to-last speed change '+((last/first-1)*100).toFixed(1)+'%':'More sustained running needed for split analysis.'} ${gaps?'GPS interruption flagged.':''}</p>`
}
function runComparison(p){
 const runs=eventsOf(p,'run')
 return '<section><h2>'+esc(p.name)+' · Runs</h2>'+runs.slice(0,3).map(e=>e.day+runMetrics(e.v)).join('')+(runs.length?'':'No saved runs.')+'</section>'
}
function runSummary(p){
 let runs=eventsOf(p,'run'),a=runs[0]?.v
 if(!a)return ''
 let comparable=runs.filter(e=>!e.v[8]&&a[0]===e.v[0]&&a[7]===e.v[7]&&a[9]===e.v[9]&&(a[0]===2?Math.abs(e.v[2]-a[2])<=a[2]*.03:Math.abs(e.v[1]-a[1])<=a[1]*.05))
 const speed=v=>v[2]/v[1]*3.6
 return '<section><h2>Distance totals</h2><div class="statline">'+[1,7,30].map(n=>'<b>'+ (n===1?'Today':n+' days')+' · '+km(sum(runs.filter(e=>e.day>=date(n-1)).map(e=>e.v[2])))+'</b>').join('')+'</div><p>'+(!a[8]&&comparable.length?'Personal best · '+Math.max(...comparable.map(e=>speed(e.v))).toFixed(2)+' km/h'+(comparable.length>1?' · Change vs previous '+((speed(a)/speed(comparable[1].v)-1)*100).toFixed(1)+'%':''):'Latest run has gaps.')+'</p><small>Best average speed for similar continuous efforts. Same mode and goal, within 5% active time or 3% distance for distance mode. Check terrain and rests. Duration, distance and split trends are endurance indicators, not a clinical assessment.</small></section>'
}
function runPage(p,coach){
 let h=head('Run tracker','Active time and distance · GPS estimates')
 if(run)return h+`<section><div id="readings"></div><div id="controls"></div>
 <div hidden id="lapConfirm"><label>First lap estimate · edit metres<input type="number" id="lapValue"></label>${btn('Confirm lap','confirmLap()','mode')}</div>
 <div id="trace"></div><small>North up · White start · Orange current point · Paused gaps excluded</small><label><input type="checkbox" id="routeOpt"> Keep a relative route trace on this browser only. Avoid shared devices.</label>
 ${btn('Discard',"if(confirm('Discard run?')){cancelRun();render()}",'danger')}</section>`
 return h+(coach?selector(pick,'pick'):runSetup())+(!p?'No players assigned.':runSummary(p)+historyList(p,'run',(v,_,e)=>{
  let points=!coach&&localStorage.getItem(routeKey(e.id))
  return runMetrics(v)+(points?'<details><summary>Private device trace</summary>'+routeSvg(JSON.parse(points))+'</details>':'')
 }))
}
