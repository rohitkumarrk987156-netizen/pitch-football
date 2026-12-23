const $=s=>document.querySelector(s), btn=(s,on,cls='primary')=>`<button type="button" class="${cls}" onclick="${on}">${s}</button>`
const names=['30 m sprint','12-minute run','5-10-5 shuttle','Standing broad jump','Shooting','Passing','Cone dribble','Ball juggling','Tackling','Goalkeeping']
const unit=['s','m','s','cm','hits','hits','s','touches','won','saves']
const limits=[[3,60],[50,4500],[3,60],[10,400],[0,20],[0,20],[4,180],[0,10000],[0,500],[0,500]]
const instructions=[
 'Mark a flat 30 m lane. Start standing. A partner starts the clock on first movement and stops when your torso crosses the finish. Repeat with the same timer.',
 'Run on a measured loop for 12 minutes. Enter full laps × lap length plus the last partial lap in metres. This estimates endurance.',
 'From the middle run 5 yards right, 10 left and 5 back to centre. Touch each outside line. Keep starting direction fixed. This tests planned changes of direction.',
 'Start behind a line on both feet. Jump forward and land on both feet. Measure from line to nearest heel in centimetres. Repeat a failed landing.',
 'From 11 metres, take 10 shots at each lower corner zone (1 × 1 m), no keeper. Count only hits in the chosen zone. This is a practice drill.',
 'Make 20 ground passes from 10 m through a 1.5 m gate. Alternate feet. Count passes through the gate.',
 'Set five cones 2 m apart. Start 2 m before cone one, weave out and back through all five. Stop as the ball returns across the start line. Repeat a missed cone.',
 'Count consecutive controlled foot touches before the ball falls. Use the same ball and surface. This measures juggling only.',
 'A coach counts legal standing challenges won and total attempts in a supervised drill. Count a win only when possession is gained. Exclude fouls from wins.',
 'Count saves and total shots on target faced in the same shooting drill. Exclude misses and blocked attempts. Keep shot locations consistent.'
]
const tips=['Standing starts','Steady running','Direction changes','Two-foot takeoffs','Target shooting','Gate passing','Cone control','Alternating touches','Defensive positioning','Keeper positioning']
const timed=[0,2,6], roles=['ST CF LW RW','CM CAM CDM LM RM','CB LB RB LWB RWB','GK']
const weights=[[15,10,10,10,25,10,10,10,0,0],[10,15,10,5,10,20,15,10,5,0],[10,10,10,15,5,10,5,5,30,0],[5,5,15,15,0,10,0,5,5,40]]
const group=p=>roles.findIndex(x=>x.split(' ').includes(p.position))
const weight=p=>weights[group(p)]||weights[1]
function prepare(p){
 const days={}
 p.tests.sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1])
 for(let [d,k,v] of p.tests)(days[d]??={})[k]=v
 p.rows=Object.entries(days).filter(([d,a])=>[0,4,1].every(k=>k in a)).map(([d,a])=>[d,a[0],a[4],a[1]])
}
const series=(p,k)=>p.tests.filter(r=>r[1]===k),latest=(p,k)=>series(p,k).at(-1)
const raw=r=>r[3]?100*r[2]/r[3]:r[2]
const show=r=>r?(r[3]?r[2]+'/'+r[3]+' ('+Math.round(raw(r))+'%)':r[2]+' '+unit[r[1]]):'—'
function score(r){
 if(!r)return null
 const [,k,v,n]=r,goal=[4,3000,4.5,240,0,0,12,60,0,0][k]
 return Math.min(100,Math.round(n?raw(r):100*(timed.includes(k)?goal/v:v/goal)))
}
function calc(p){
 let total=0,w=0
 weight(p).forEach((x,i)=>{let n=score(latest(p,i));if(n!==null){total+=n*x;w+=x}})
 return [w?Math.round(total/w):null,w]
}
const ppr=p=>calc(p)[0]??'—'
function statusLine(){
 let [n,w]=calc(player)
 return `<section><b>PPR · ${n??'Pending'} ${w<100?'(partial)':''}</b> · ${w}% of position weight recorded · ${player.position} · ${player.age}<p>Latest result per test. Unverified entries included. pp = percentage points. Open your profile for scoring details.</p>${btn('View test log','go(7)')} ${btn('Download report','report(player)','lime')}</section>`
}
function rank(p){
 return names.map((name,k)=>{
  let a=series(p,k).slice(-4),r=a.pop()
  if(!r||!a.length||!weight(p)[k])return null
  let base=a.reduce((v,x)=>v+raw(x),0)/a.length
  let loss=(base-raw(r))*(timed.includes(k)?-1:1)
  return {name,k,loss:100*loss/Math.max(1,base),count:a.length}
 }).filter(x=>x&&x.loss>0).sort((a,b)=>b.loss-a.loss)[0]
}
function advice(p){
 let a=rank(p)
 return a?{k:a.k,msg:a.name+' declined by '+a.loss.toFixed(1)+'% relative to the prior '+a.count+' result(s). Repeat under similar conditions.'}:{k:5,msg:'No comparable decline found. Practise gate passing and repeat the same tests to build a trend.'}
}
function adviceBox(p){
 let a=advice(p)
 return `<h2>${tips[a.k]}</h2><p>${a.msg}</p>${btn('Open drill','testIndex='+a.k+';go(7)')}`
}
function profilePage(p){
 let a=p.rows.at(-1)
 return `<section class="hero"><div><small class="tag">${p.position} · ${p.age}</small><h1>${esc(p.name)}</h1>${btn('Edit profile','openForm(true)','lime')}</div>${calc(p)[1]?rating(a):''}</section>`+statusLine()+`<section><h2>Scoring breakdown</h2><p>PITCH Performance Rating (PPR) uses project targets, not official FIFA standards. Each result earns up to 100. Timed scores use target ÷ time, others use result ÷ target or success rate. Multiply by 100 and round. Missing scores are excluded and the remaining weights are rescaled. Age groups are separate comparison groups. Never compare partial ratings as equivalent.</p>${logTable(p)}<small>Targets in test order · 4 s, 3000 m, 4.5 s, 240 cm, 20 hits, 20 hits, 12 s, 60 touches, 100% won, 100% saved. Coach observations remain separate.</small></section>`
}
function logTable(p){
 return '<table><tr><th>Test</th><th>Date</th><th>Result</th><th>Score</th><th>Weight</th><th>Review</th></tr>'+names.map((s,i)=>{
 let r=latest(p,i)
 return `<tr><td>${s}</td><td>${r?.[0]||'—'}</td><td>${show(r)}</td><td>${score(r)??'—'}</td><td>${weight(p)[i]}%</td><td>${r?r[4]?'Verified':'Unverified':'—'}</td></tr>`
 }).join('')+'</table>'
}
let testIndex=0,clock=null,elapsed=0,started=0
function stopClock(){clearInterval(clock);clock=null;elapsed=0}
function clockAction(op){
 let time=$('#timeValue'),k=testIndex
 function paint(){
  let t=elapsed+(clock!==null?(performance.now()-started)/1000:0)
  time.textContent=k===1?Math.max(0,720-t).toFixed(1)+' s left':t.toFixed(2)+' s'
  if(k===1&&t>=720){stopClock();time.textContent='Finished · enter distance'}
 }
 if(op===0)stopClock()
 if(op===1&&clock===null){started=performance.now();clock=setInterval(paint,40)}
 if(op===2&&clock!==null){elapsed+=(performance.now()-started)/1000;clearInterval(clock);clock=null;if(timed.includes(k))$('#reading').value=elapsed.toFixed(2)}
 paint()
}
function counter(hit){
 let a=$('#reading'),b=$('#attempts'),max=[4,5].includes(testIndex)?20:500
 if(+b.value>=max)return
 b.value=+b.value+1;a.value=+a.value+hit
}
function saveTest(e){
 e.preventDefault()
 let f=new FormData(e.target),day=f.get('day'),v=+f.get('v'),n=+f.get('n')||null,k=testIndex
 if([4,5].includes(k)&&n!==20)return alert('Record exactly 20 attempts.')
 if(k>=8&&(!n||v>n))return alert('Successes cannot exceed attempts.')
 if(player.tests.some(r=>r[0]===day&&r[1]===k)&&!confirm('Replace this test and clear its verification?'))return
 stopClock();api('test',{day,k,v,n})
}
function lab(){
 let k=testIndex,ratio=[4,5,8,9].includes(k),fixed=k<8
 let path=['M30 85H470','M95 30H405A55 55 0 1 1 405 140H95A55 55 0 1 1 95 30','M250 85H465H35H250','M50 140Q180 -70 330 140','M70 85L465 35','M50 85H455','M25 85L100 35L175 135L250 35L325 135L400 35L475 85','M240 135Q265 -80 290 135Q265 -80 240 135','M30 85L265 85L120 30','M20 85L430 115L340 35'][k]
 return `<h1>Test lab</h1><div class="split"><section><select aria-label="Test" onchange="testIndex=+this.value;go(7)">${names.map((x,i)=>`<option value="${i}" ${k===i?'selected':''}>${i+1}. ${x}</option>`).join('')}</select>
 <svg class="drill" viewBox="0 0 500 170"><path d="${path}" stroke="#bafa48" stroke-width="3" fill="none" stroke-dasharray="6 4"/><circle r="9" fill="white"><animateMotion dur="4s" path="${path}" repeatCount="indefinite"/></circle></svg>
 <small>Illustrative movement · not to scale</small><p>${instructions[k]}</p>
 ${timed.includes(k)||k===1?`<h2 id="timeValue">${k===1?'720 s left':'0.00 s'}</h2>${['Reset','Start','Stop'].map((x,i)=>btn(x,'clockAction('+i+')',i===1?'lime':'mode')).join(' ')}`:''}
 <aside>Use the same setup and timing method. Measurements are manual. The input limits flag entry mistakes and cannot verify that the activity happened.</aside></section>
 <section><form onsubmit="saveTest(event)"><label>Test date<input type="date" name="day" max="${date(0)}" value="${date(0)}" required></label>
 <label>Result · ${unit[k]} (${limits[k].join('–')})<input required id="reading" type="number" name="v" step="${timed.includes(k)?.01:1}" min="${limits[k][0]}" max="${limits[k][1]}" value="${ratio||k===7?0:''}"></label>
 ${ratio?`<label>Total attempts ${fixed?'· 20 required':''}<input id="attempts" name="n" type="number" min="1" max="${fixed?20:500}" required value="0"></label>${btn('+ Success','counter(1)','mode')+btn('+ Miss','counter(0)','mode')}`:k===7?btn('+ Touch',"$('#reading').stepUp()",'mode'):''}
 <button class="primary">Save result</button></form><small>One result per test per day. A full dashboard session needs sprint, shooting and endurance on the same date.</small></section></div>
 <section><h2>${names[k]} history</h2>${series(player,k).reverse().map(r=>`<div class="row">${r[0]} · ${show(r)} · ${r[4]?'Verified':'Unverified'} ${btn('Remove',"if(confirm('Remove result?'))api('remove',{day:'"+r[0]+"',k:"+k+"})",'danger')}</div>`).join('')||'No readings yet.'}</section><section>${logTable(player)}</section>`
}
let pick=0,other=1
function myCoach(){
 return '<h1>My coach</h1><section>'+(player.coach?`<h2>${esc(player.coach)}</h2><p>Assignment · ${esc(player.task||'Pending')}</p><p>Feedback · ${esc(player.note||'Pending')}</p><p>Tactical awareness · ${player.tac||'—'}/5<br>Teamwork & communication · ${player.soc||'—'}/5</p>${btn('Leave team',"if(confirm('Clear feedback and verification?'))api('leave')",'danger')}`:`<form onsubmit="event.preventDefault();api('join',{code:this.code.value})"><label>Team code<input name="code" required></label><p>Joining shares your name, age group, position and test history with this coach. Only join a trusted coach.</p><button class="primary">Join team</button></form>`)+'</section>'
}
function selector(i,key){
 return `<select aria-label="${key}" onchange="${key}=+this.value;render()">${player.team.map((p,j)=>`<option value="${j}" ${j===i?'selected':''}>${esc(p.name)} · ${p.position} · #${p.id}</option>`).join('')}</select>`
}
function review(e,id){
 e.preventDefault()
 let d=Object.fromEntries(new FormData(e.target))
 api('review',{...d,pid:id,tac:+d.tac||null,soc:+d.soc||null})
}
function verify(i){
 let p=player.team[pick],[day,k,v,n,a]=p.tests[i]
 api('verify',{pid:p.id,day,k,v,n,approved:!a})
}
function squad(){
 let p=player.team[pick]
 return `<h1>Squad</h1><section class="row"><div><small>Share this join code with your players</small><h2>${player.code}</h2></div>${btn('Refresh squad',"api('state')",'mode')}${selector(pick,'pick')}</section>`+(!p?'Ask a player to join using My coach.':`
 <div class="split"><section><h2>${esc(p.name)} · PPR ${ppr(p)} · ${calc(p)[1]}% coverage</h2><p>${p.age} · ${p.position} · ${p.tests.length} readings</p>${p.rows.length?chart(p.rows):'Awaiting a complete session'}<p>30 m sprint · last seven complete sessions</p>${btn('Download report','report(player.team[pick])')}</section>
 <section><form onsubmit="review(event,${p.id})"><label>Training assignment<input name="task" maxlength="350" value="${esc(p.task||'')}"></label><label>Feedback<input name="note" maxlength="350" value="${esc(p.note||'')}"></label>${[['tac','Tactical awareness'],['soc','Teamwork & communication']].map(([a,b])=>`<label>${b} (1–5)<input type="number" min="1" max="5" name="${a}" value="${p[a]||''}"></label>`).join('')}<button class="primary">Save review</button></form></section></div>
 <section><h2>Verify observed results</h2><p>Approve only readings you checked. Changes reset approval.</p><table>${p.tests.map(([day,k,v,n,a],i)=>`<tr><td>${day}</td><td>${names[k]}</td><td>${show(p.tests[i])}</td><td>${btn(a?'Revoke':'Verify','verify('+i+')',a?'mode':'primary')}</td></tr>`).reverse().join('')}</table></section>`)
}
function compare(){
 let a=player.team[pick],b=player.team[other]
 let head='<h1>Compare players</h1><section class="row">'+selector(pick,'pick')+selector(other,'other')+'</section>'
 if(!a||!b||a===b)return head+'Select two different assigned players.'
 let eligible=a.age===b.age&&group(a)===group(b)&&[a,b].every(p=>calc(p)[1]===100)
 return head+`<section><p>${eligible?'Same age group and position group.':'Different group or missing data. Avoid ranking these players by overall rating.'} Check dates, conditions and verification in Squad. Charts include unverified results.</p><div class="grid">${[a,b].map(p=>`<article><h2>${esc(p.name)}</h2>${p.position} · ${p.age}<p>PPR ${ppr(p)} · ${calc(p)[1]}% coverage</p>${p.rows.length?radar(scores(p.rows.at(-1))):'No full session'}</article>`).join('')}<article><h2>Reading the charts</h2><p>Radar uses the latest complete session. Bars compare the latest individual results against the same custom targets. Longer bars mean higher scores.</p></article></div>
 <table><tr><th>Test</th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr>${names.map((s,k)=>`<tr><td>${s}</td>${[a,b].map(p=>{let r=latest(p,k);return '<td>'+show(r)+(r?' · '+r[0]+'<progress max="100" value="'+score(r)+'"></progress>':'')+'</td>'}).join('')}</tr>`).join('')}</table></section>`
}
function report(p){
 let doc=new window.jspdf.jsPDF(),y=0
 function line(t,size=11,b=false){
  doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(size)
  for(let s of doc.splitTextToSize(String(t),178)){
   if(y>278){doc.addPage();y=19}
   doc.text(s,16,y);y+=size*.46+2
  }
 }
 function heading(title){
  doc.setFillColor(12,44,36);doc.rect(0,0,210,33,'F');doc.setTextColor(197,248,89);y=21;line(title,19,true);y=46;doc.setTextColor(17,53,43)
 }
 heading('PITCH   /   Player performance')
 line(p.name+'  |  '+p.position+'  |  '+p.age+'  |  '+date(0),14,true)
 line('Custom PPR: '+ppr(p)+' / 100   |   Weight covered: '+calc(p)[1]+'%   |   Latest per test')
 line('Includes self-reported data. Missing weights are excluded. Not a FIFA rating.',10)
 let list=[]
 names.forEach((s,i)=>{
  let r=latest(p,i)
  if(r&&weight(p)[i]>0)list.push([score(r),s])
  line(s+'   /   '+(r?r[0]+'    '+show(r)+'    '+score(r)+'/100    '+(r[4]?'Verified':'Unverified'):'No data'),10)
 })
 list.sort((a,b)=>b[0]-a[0])
 if(list.length>1&&list[0][0]!==list.at(-1)[0])line('Strongest score: '+list[0][1]+'    |    Lowest score: '+list.at(-1)[1],11,true)
 line('Practice: '+tips[advice(p).k]+' · '+advice(p).msg)
 line(instructions[advice(p).k],10)
 doc.addPage();heading('PITCH   /   Progress & coaching')
 line('Most recent complete sessions, oldest first',13,true)
 labels.forEach((s,i)=>{
  let rows=p.rows.slice(-7),vs=rows.map(r=>val(r,i))
  line(s+' ('+units[i]+')',11,true)
  if(!rows.length){line('No complete session');return}
  let base=y+26,lo=Math.min(...vs),hi=Math.max(...vs),pts=vs.map((v,j)=>[24+j*26,base-20*(v-lo)/(hi-lo||1)])
  doc.setDrawColor(22,126,84);doc.setLineWidth(.8);doc.setFontSize(9)
  pts.forEach(([x,z],j)=>{if(j)doc.line(...pts[j-1],x,z);doc.circle(x,z,1);doc.text(String(vs[j]),x,z-3,{align:'center'});doc.text(rows[j][0],x,base+7,{align:'center'})})
  y=base+17
 })
 line('Assignment: '+(p.task||'Pending'));line('Feedback: '+(p.note||'Pending'))
 line('Tactics: '+(p.tac||'-')+'/5     Teamwork: '+(p.soc||'-')+'/5')
 doc.save('Pitch_Report_'+date(0)+'.pdf')
}
let board=null,selected=0
const formations=['4-3-3','4-4-2','3-5-2','4-2-3-1']
function setup(f='4-3-3',mode='Balanced'){
 let lines=f.split('-').map(Number),points=[[50,93]]
 lines.forEach((n,i)=>{for(let j=0;j<n;j++)points.push([100*(j+1)/(n+1),76-i*59/(lines.length-1)+(mode==='Attack'?-8:mode==='Defend'?8:0)])})
 board={f,mode,points,numbers:Array.from({length:18},(_,i)=>i+1),used:0,limit:5,windows:3,breaks:0}
 selected=0
}
function swapPlayer(){
 let i=+$('#bench').value
 if(board.used>=board.limit)return alert('Substitution limit reached.')
 if(!$('#interval').checked&&board.breaks>=board.windows)return alert('No in-play opportunities left.')
 if(!$('#interval').checked)board.breaks++
 let a=board.numbers
 ;[a[selected],a[i]]=[a[i],a[selected]]
 board.used++;render()
}
function drag(e,i){
 e.preventDefault();selected=i
 let el=e.currentTarget,pitch=el.parentElement
 pitch.querySelectorAll('button').forEach(b=>b.classList.remove('chosen'));el.classList.add('chosen')
 $('#chosen').textContent='Selected #'+board.numbers[i]+(i===0?' · goalkeeper':'')
 el.setPointerCapture(e.pointerId)
 el.onpointermove=ev=>{
  let r=pitch.getBoundingClientRect(),cap=x=>Math.max(5,Math.min(95,x))
  let x=cap(100*(ev.clientX-r.left)/r.width),y=cap(100*(ev.clientY-r.top)/r.height)
  board.points[i]=[x,y];el.style.left=x+'%';el.style.top=y+'%'
 }
 el.onlostpointercapture=()=>el.onpointermove=null
}
function tactics(){
 if(!board)board=player.board
 if(!board)setup()
 let b=board
 let options=(ar,v)=>ar.map(s=>'<option '+(v===s?'selected':'')+'>'+s+'</option>').join('')
 return `<h1>Tactics board</h1><div class="split"><section><div class="row"><select aria-label="Formation" onchange="setup(this.value,board.mode);render()">${options(formations,b.f)}</select><select aria-label="Style" onchange="setup(board.f,this.value);render()">${options(['Balanced','Attack','Defend'],b.mode)}</select></div>
 <div class="field"><svg viewBox="0 0 68 105" fill="none" stroke="white" stroke-width=".23"><rect x=".1" y=".1" width="67.8" height="104.8"/><circle cx="34" cy="52.5" r="9.15"/><circle cx="34" cy="52.5" r=".35" fill="white"/><path d="M0 52.5H68"/>${[0,180].map(r=>`<g transform="rotate(${r} 34 52.5)"><path d="M13.84 0V16.5H54.16V0M24.84 0V5.5H43.16V0M26.69 16.5A9.15 9.15 0 0 0 41.31 16.5M1 0A1 1 0 0 1 0 1M67 0A1 1 0 0 0 68 1"/><circle cx="34" cy="11" r=".25" fill="white"/><path stroke-width=".8" d="M30.34 0H37.66"/></g>`).join('')}</svg>
 ${b.points.map(([x,y],i)=>`<button class="${i===selected?'chosen':''}" style="left:${+x}%;top:${+y}%" onpointerdown="drag(event,${i})" aria-label="Shirt ${+b.numbers[i]}">${i===0?'GK ':''}${+b.numbers[i]}</button>`).join('')}</div></section>
 <section><h2>11-a-side · 105 × 68 m</h2><p>Drag a shirt to move it. Tap a shirt to select it. The keeper slot stays marked GK. Changing presets resets the line-up.</p>
 ${btn('Save board',"api('board',{board})")} ${btn('Reset',"setup();render()",'mode')}
 <aside id="chosen">Selected #${+b.numbers[selected]}</aside>
 <h2>Practice substitutions</h2><p>Choose your competition limits before the first swap. Each live swap here uses one opportunity. Interval swaps use only the player allowance.</p>
 <label>Player allowance<select ${b.used?'disabled':''} onchange="board.limit=+this.value">${options([0,1,2,3,4,5,6,7],b.limit)}</select></label>
 <label>In-play opportunities<select ${b.used?'disabled':''} onchange="board.windows=+this.value">${options([0,1,2,3,4,5,6,7],b.windows)}</select></label>
 <label>Bench<select id="bench">${b.numbers.slice(11+b.used).map((n,i)=>'<option value="'+(11+b.used+i)+'">#'+(+n)+'</option>').join('')}</select></label><label><input type="checkbox" id="interval"> During an interval</label>
 ${btn('Swap selected','swapPlayer()')}<p>${+b.used} used · ${+b.breaks} live opportunities used</p><small>Planning aid. Grouped changes, extra-time exceptions, return and concussion substitutes require separate competition checks.</small></section></div>`
}
const laws=[
 ['The field of play','the-field-of-play','A rectangular pitch has longer touchlines than goal lines. For international matches length is 100–110 m and width 64–75 m. The board uses a 105 × 68 m example.'],
 ['The ball','the-ball','The standard ball is spherical, 68–70 cm around and 410–450 g at the start. Youth formats may differ.'],
 ['The players','the-players','Each side fields up to 11, including one goalkeeper. Seven is the normal minimum, subject to the specified temporary exceptions. Check substitution rules for the competition.'],
 ['Player equipment','the-players-equipment','Players need a sleeved shirt, shorts, socks, covered shinguards and footwear. Remove jewellery. Keepers must be visually distinguishable.'],
 ['The referee','the-referee','The referee enforces the laws, manages restarts and may allow advantage. A coach reviewing an app result has no refereeing authority.'],
 ['Other match officials','the-other-match-officials','Assistants help with boundary calls, offside and other incidents. Video review is limited to approved protocols. The referee makes the final decision.'],
 ['Match duration','the-duration-of-the-match','Normally two 45-minute halves. The referee allows time lost in each half. The half-time interval normally cannot exceed 15 minutes.'],
 ['Start and restart','the-start-and-restart-of-play','A kick-off starts each half and restarts play after a goal. The ball is in play when kicked and clearly moving. Some other stoppages require a dropped ball.'],
 ['Ball in and out','the-ball-in-and-out-of-play','The whole ball must cross the whole touchline or goal line, on the ground or in the air. Referee stoppages and certain contacts with officials also stop play.'],
 ['Match outcome','determining-the-outcome-of-a-match','A goal requires the whole ball to cross the goal line between the posts under the bar without a scoring offence. Competition rules govern tie-breaks.'],
 ['Offside','offside','At the relevant team-mate touch, compare the attacker with the ball and second-last opponent in the opponents’ half. Being ahead of both can put a player in an offside position. Penalise only active involvement. No direct offside from a throw-in, corner or goal kick.'],
 ['Fouls and misconduct','fouls-and-misconduct','A careless tackle can earn a direct free kick. Reckless play warrants a caution (yellow), excessive force a sending-off (red). Deliberate handling or making the body unnaturally bigger can be handball. Accidental contact can also matter when scoring. A keeper controlling the ball by hand for over eight seconds in their own penalty area normally gives opponents a corner.'],
 ['Free kicks','free-kicks','A direct free kick can score directly against the opponents. An indirect kick requires a further touch for a goal. The referee signals indirect with an arm raised.'],
 ['Penalty kick','the-penalty-kick','A direct free kick offence by defenders inside their own penalty area ordinarily gives a penalty. Kick forward from the mark 11 m from goal. At the kick at least part of one keeper foot must touch, be in line with or be behind the goal line.'],
 ['Throw-in','the-throw-in','The opponents of the last player to touch the ball take the throw at the exit point with both hands from behind and over the head. Part of each foot stays on or outside the line. Unfair delay can trigger a referee five-second countdown, then a turnover.'],
 ['Goal kick','the-goal-kick','When an attacker last touches the ball before it crosses the goal line without a goal, defenders normally restart inside the goal area. Unfair delay can trigger a referee five-second countdown, then an opposing corner.'],
 ['Corner kick','the-corner-kick','A defender touching the ball last before it leaves over their goal line without a goal normally gives a corner. Kick from the appropriate corner area. Additional corner awards include certain delay offences.']
]
function lawAnimation(i){
 if(![10,11,13].includes(i))return ''
 return `<svg class="drill" viewBox="0 0 500 170" fill="white" font-size="13"><path stroke="white" fill="none" d="M460 0V170M460 30H370V140H460M460 58H475V112H460"/><circle cx="452" cy="85" r="9" fill="orange"/>${i===10?'<path d="M320 0V170" stroke="orange" stroke-dasharray="6 3"/><circle cx="320" cy="119" r="10" fill="orange"/><circle cx="368" cy="47" r="10" fill="#cafa55"/><circle cx="80" cy="90" r="10" fill="#cafa55"/><text x="20" y="25">At the pass: receiver beyond the line</text>':i===11?'<rect x="80" y="51" width="42" height="62" fill="gold"/><rect x="260" y="51" width="42" height="62" fill="red"/><text x="47" y="141">Reckless tackle</text><text x="226" y="141">Excessive force</text>':'<text x="25" y="80">Penalty mark · 11 m</text>'}${i===11?'':'<circle r="6"><animateMotion dur="3s" repeatCount="indefinite" path="'+(i===10?'M95 90L360 50':'M400 85L466 62')+'"/></circle>'}</svg>`
}
function library(){
 return `<h1>Laws of the Game</h1><section><p>IFAB 2026/27 · 11-a-side football. These are study summaries. For exceptions, youth modifications and competition protocols, consult the full laws and organiser.</p><input type="search" placeholder="Find a law, e.g. offside or handball" oninput="filterLaws(this.value)"><div id="laws"></div></section>`.replace('<div id="laws"></div>','<div id="laws">'+lawItems('')+'</div>')
}
function lawItems(q){return laws.map(([n,slug,s],i)=>(i+1+' '+n+' '+s).toLowerCase().includes(q.toLowerCase())?`<details ${q?'open':''}><summary>${i+1}. ${n}</summary><p>${s}</p>${lawAnimation(i)}<a target="_blank" rel="noopener" href="https://www.theifab.com/laws/latest/${slug}/">Latest Law ${i+1} online ↗</a></details>`:'').join('')||'No matching laws.'}
function filterLaws(q){$('#laws').innerHTML=lawItems(q)}
function modules(){
 if(player.team&&pick>=player.team.length)pick=0
 if(page===11)return '<h1>My report</h1>'+statusLine()+'<section>'+logTable(player)+'</section><section>'+adviceBox(player)+'</section>'
 return ({7:lab,8:myCoach,9:tactics,10:library,12:compare,13:squad})[page]()
}
if(location.protocol==='file:')main.innerHTML='<section><h1>Start PITCH</h1><p>Run Start.bat or python server.py first. Open the URL printed in the terminal.</p></section>'
else api('state')
function toast(msg){
 const el=document.createElement('div')
 el.className='toast';el.role='status';el.textContent=msg
 document.body.append(el);setTimeout(()=>el.remove(),1800)
}
