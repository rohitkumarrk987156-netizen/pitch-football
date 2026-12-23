const main=document.querySelector('main'), modal=document.querySelector('dialog')
const positions='GK CB LB RB LWB RWB CDM CM CAM LM RM LW RW CF ST'.split(' ')
const date=n=>{let d=new Date();d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
let player,page=0,metric=0,category=0,signup=false,session=null
async function api(op,d={}){
 try{
  {
   const r=await fetch('/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)})
   const data=await r.json();if(!r.ok)throw Error(data);player=data
  }
  if(player){
   prepare(player)
   player.team?.forEach(prepare)
  }
  if(['login','register','logout'].includes(op)){page=0;metric=0;pick=0;other=1;board=null;stopClock()}
  if(op==='board'){board=null;toast('Board saved.')}
  if(['review','verify','record','test','profile'].includes(op))toast('Saved successfully.')
  modal.close();render();if(op==='plan')document.querySelector('#notice').textContent='Plan saved.'
 }catch(e){alert(e.message)}
}
const pitch='<svg viewBox="0 0 420 270" fill="none" stroke="#96d297" stroke-width="2"><path d="M10 10H410V260H10Z M210 10V260 M10 55H80V215H10 M410 55H340V215H410 M10 95H38V175H10 M410 95H382V175H410"/><circle cx="210" cy="135" r="48"/><path stroke="#cefa65" stroke-width="3" stroke-dasharray="7 5" d="M112 193L193 92L287 177L363 124"/><g fill="#cefa65"><circle cx="112" cy="193" r="8"/><circle cx="193" cy="92" r="8"/><circle cx="287" cy="177" r="8"/></g></svg>'
const profile=()=>'<label>Name<input name="name" maxlength="40" required value="'+esc(player?.name||'')+'"></label><label>Position<select name="position">'+(player?(player.position==="Coach"?["Coach"]:positions):[...positions,"Coach"]).map(p=>'<option '+(player?.position===p?'selected':'')+'>'+p+'</option>').join('')+'</select></label><label>Age group<select name="age"><option>Adult</option><option '+(player?.age==='Youth'?'selected':'')+'>Youth</option></select></label>'
function submitForm(event,op){
 event.preventDefault()
 let d=Object.fromEntries(new FormData(event.target))
 if(d.email)d.email=d.email.trim().toLowerCase()
 if(d.name!==undefined&&!(d.name=d.name.trim()))return alert('Enter a name.')
 if(op==='record'){
  if(player.tests.some(r=>r[0]===d.day&&[0,1,4].includes(r[1]))&&!confirm('Replace this date’s sprint, shooting and run results? These will need fresh verification.'))return
  d={row:[d.day,+d.time,+d.hits,+d.distance]}
 }
 api(op,d)
}
function login(){
 return `<div class="split login"><section class="hero">${pitch}<div><small class="tag">Football training & performance</small><h1>Track your game.</h1><p>Log a sprint, check your shooting accuracy and find a drill for your next session.</p></div></section><section><h2>${signup?'Create a profile':'Player & coach sign in'}</h2><form onsubmit="submitForm(event,'${signup?'register':'login'}')">${signup?profile():''}<label>Email<input type="email" name="email" maxlength="120" required></label><label>Password<input name="password" type="password" minlength="8" placeholder="8 or more characters" required></label><button class="primary">${signup?'Register':'Sign in'}</button><button type="button" onclick="signup=!signup;render()">${signup?'Back to sign in':'Create an account'}</button></form><small>For a coach account, choose Coach under Position when registering.</small></section></div>`
}
function openForm(edit=false){
 modal.innerHTML=`<div class="row"><h2>${edit?'Edit profile':'Log session'}</h2><button onclick="modal.close()">Close</button></div><form onsubmit="submitForm(event,'${edit?'profile':'record'}')">${edit?profile():`<label>Training date<input type="date" name="day" max="${date(0)}" value="${date(0)}" required></label><label>30 m sprint (seconds)<input name="time" type="number" step=".01" min="3" max="60" required></label><label>Target zone hits out of 20<input name="hits" type="number" min="0" max="20" required></label><label>12-minute run (metres)<input name="distance" type="number" min="50" max="4500" required></label>` }<button class="primary">Save ${edit?'profile':'session'}</button></form>`
 modal.showModal()
}
const labels=['30 m sprint','Shot accuracy','12-minute run'],units=['s','%','m']
const val=(r,i)=>i===1?r[2]*5:r[i+1]
const delta=(a,b,i)=>Math.round((val(a,i)-val(b,i))*100)/100
const better=(d,i)=>i===0?d<0:d>0
function change(d,i){
 return '<b class="'+(better(d,i)||!d?'good':'bad')+'">'+(d>0?'+':'')+d+' '+(i===1?'pp':units[i])+'</b>'
}
function chart(rows){
 let vs=rows.slice(-7).map(r=>val(r,metric)),lo=Math.min(...vs),hi=Math.max(...vs)
 let pts=vs.map((v,i)=>[vs.length===1?300:46+508*i/(vs.length-1),hi===lo?96:154-115*(v-lo)/(hi-lo)])
 return `<svg class="chart" viewBox="0 0 600 210" role="img" aria-label="Recent results">${[40,96,154].map(y=>'<path stroke="#dee6dc" d="M16 '+y+'h568"/>').join('')}<polyline points="${pts.join(' ')}" stroke="#187856" stroke-width="4" fill="none"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="6" fill="#cafa62" stroke="#145d44" stroke-width="3"/><g font-size="15" text-anchor="middle" fill="#163f32"><text x="${x}" y="${y-15}">${vs[i]} ${units[metric]}</text><text x="${x}" y="193">${rows.slice(-7)[i][0].slice(5)}</text></g>`).join('')}</svg>`
}
function dashboard(){
 let rows=player.rows,a=rows.at(-1),b=rows.at(-2)
 let focus=0
 return `<section class="hero">${pitch}<div><small class="tag">${player.position} &nbsp; / &nbsp; ${rows.length} sessions</small><h1>Hi, ${esc(player.name.split(' ')[0])}.</h1><p>${a?'Latest complete session · '+a[0]:'Log all three tests on one date for dashboard trends.'}</p><button class="lime" onclick="openForm()">＋ Log session</button></div></section>`+(!a?'':`<div class="grid">${labels.map((l,i)=>`<article><small class="tag">${l}</small><div class="row"><span>${val(a,i)} ${units[i]}</span>${b?change(delta(a,b,i),i):''}</div><small>${b?'vs '+b[0]:'Baseline'} · ${i?'Higher':'Lower'} is better</small></article>`).join('')}</div>
 <div class="split"><section><div class="row"><h2>Recent form</h2><select aria-label="Chart metric" onchange="metric=+this.value;render()">${labels.map((l,i)=>'<option value="'+i+'" '+(metric===i?'selected':'')+'>'+l+'</option>').join('')}</select></div>${chart(rows)}<small>Last ${Math.min(rows.length,7)} sessions · Dates shown as MM-DD</small></section>
 <section><small class="tag">Suggested drill</small>${adviceBox(player)}</section></div>`)
}
const guides=[
 ['Skills',['Close control','Place four markers a metre apart. Weave through them with small touches. Repeat with the other foot and count clean runs.'],['First touch','Pass against a wall. Cushion the return across your body into a marked square. Alternate feet for ten passes.']],
 ['Speed',['Sprint starts','Mark a straight lane. After warming up, practise three short controlled starts. Lean slightly forward and drive your arms. Walk back between attempts.'],['30 m test','Mark 30 metres on a clear, level surface. Use a standing start and the same timer on each test day. Record elapsed seconds.']],
 ['Shooting',['Target shooting','Mark two 1 × 1 m lower corners in the goal. From 11 m without a keeper, aim ten shots at each zone. Count only hits inside the selected zone.'],['Plant foot','Place your non-kicking foot beside the ball, pointing at the target. Practise five controlled inside-foot shots on each side.']],
 ['Fitness',['Steady running','Warm up with a walk. Alternate an easy jog and a walk for a few rounds, keeping a comfortable pace. Stop if you feel unwell.'],['Distance log','Use the same measured loop. For a 12-minute run, add the distance of complete laps and the final partial lap. Four 400 m laps plus 100 m equals 1700 m.']],
 ['Nutrition',['Before practice','Choose familiar food such as a banana or toast and keep water available. Avoid trying unfamiliar foods just before a match.'],['After practice','One simple meal is rice, dal, curd and vegetables. Adapt portions and ingredients to your needs and allergies. This is general education.']],
 ['Tactics',['Create a passing triangle','Three players form a triangle. Pass, then move into open space so the receiver has two passing options. Add a passive defender to practise finding the free player.'],['Defensive cover','One defender approaches the ball while a teammate stays slightly behind and inside to cover the central route. Swap roles on the next attack.']]
]
function drill(){
 let route=['M60 100L150 45L240 155L330 45L420 155L520 100','M60 100L515 100','M90 150L510 50','M140 40H450Q545 100 450 160H140Q45 100 140 40','', 'M100 150L300 35L500 150Z'][category]
 if(!route)return ''
 return '<svg class="drill" viewBox="0 0 600 200" aria-label="Animated practice route"><rect x="15" y="15" width="570" height="170" fill="none" stroke="#648b66"/><path d="M300 15V185 M585 60H535V140H585" stroke="#648b66" fill="none"/><path d="'+route+'" stroke="#cafa62" stroke-dasharray="9 6" stroke-width="3" fill="none"/><circle r="10" fill="white"><animateMotion dur="5s" repeatCount="indefinite" path="'+route+'"/></circle></svg>'
}
function training(){
 return '<h1>Training library</h1><nav>'+guides.map(([l],i)=>`<button class="${category===i?'on':''}" onclick="category=${i};render()">${l}</button>`).join('')+'</nav><section>'+drill()+guides[category].slice(1).map(([l,t],i)=>`<details ${i?'':'open'}><summary>${l}</summary><p>${t}</p></details>`).join('')+'</section>'
}
function removeDay(day){if(confirm('Delete sprint, shooting and run for '+day+'?'))api('delete',{day})}
function historyView(){
 return '<div class="row"><h1>Session history</h1><button class="primary" onclick="openForm()">＋ Log session</button></div><section><p>Complete three-test sessions only. Individual results are under Test lab.</p><table><tr><th>Date</th><th>30 m sprint</th><th>Target hits</th><th>12-minute run</th><th></th></tr>'+[...player.rows].reverse().map(([d,t,h,m])=>`<tr><td>${d}</td><td>${t} s</td><td>${h}/20 · ${h*5}%</td><td>${m} m</td><td><button class="danger" onclick="removeDay('${d}')">Delete</button></td></tr>`).join('')+'</table></section>'
}
function go(i){stopClock();if(page===9)board=null;page=i;render();scrollTo(0,0)}
const tabs=['Overview','Training','History','Weekly planner','Diet planner','BMI calculator','Player profile','Test lab','My coach','Tactics board','Laws of the Game','My report','Compare','Squad']
const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 9v6 M6 6v12 M6 12h12 M18 6v12 M21 9v6','M3 11a9 9 0 1 1 2 7 M3 4v7h6 M12 7v6l4 2','M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4','M3 3v6q0 5 6 2V3 M6 3v18 M19 21V3q-5 3-5 10h5','M3 4h18v16H3z M8 9q4-4 8 0 M12 12l2-4','M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M4 21a8 7 0 0 1 16 0','M13 2L4 14h7l-1 8 10-13h-8z','M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0','M2 12h5l3-9 4 18 3-9h5']
function icon(i){return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[i%10]}"/></svg>`}
function scores(r){return [Math.min(100,Math.round(400/r[1])),5*r[2],Math.min(100,Math.round(r[3]/30))]}
function rating(r){
 let avg=ppr(player)
 return `<button class="ring" onclick="go(6)" style="--v:${avg}%"><div><span>${avg}</span><small>PPR / 100</small></div></button>`
}
const oldDashboard=dashboard
dashboard=function(){
 let rows=player.rows,a=rows.at(-1),b=rows.at(-2)
 let output=oldDashboard().replace(pitch,'').replace('</div></section>','</div>'+(a?rating(a):'')+'</section>').replace('Hi, ','Welcome back, ').replace('Recent form','Performance trend').replace('Next practice','Suggested drill').replace(/<aside>.*?<\/aside>/,'')
 let i=0
 return output.replace(/<article>/g,()=>'<article><em>'+icon(7+i++)+'</em>').replaceAll('#163f32','var(--muted)').replaceAll('#dee6dc','var(--line)').replaceAll('#187856','var(--accent)').replaceAll('#145d44','var(--accent)')
}
function toggle(){stopClock();document.body.classList.toggle('light');localStorage.setItem('pitchMode',document.body.className);render()}
document.body.className=localStorage.getItem('pitchMode')||''
function render(){
 if(!player)page=0
 let mode='<button class="mode" onclick="toggle()">'+(document.body.className?'☾  Dark':'☼  Light')+' mode</button>'
 let logo='<strong>PITCH</strong>'
 main.className=player?'signed':''
 if(!player)main.innerHTML='<header>'+logo+mode+'</header>'+login()
 else{
 let coach=player.position==='Coach'
 if(coach&&page===0)page=13
 let order=coach?[13,12,9,10,1]:[0,7,2,11,8,1,9,10,3,4,5,6]
 let content=page>=7?modules():page===0?dashboard()+statusLine():page===1?training():page===2?historyView():extras()
 main.innerHTML=`<div class="side">${logo}<div class="links">${order.map(i=>(i===0||i===3||i===6?'<small class="tag">'+(i===0?'Workspace':i===3?'Planning':'Account')+'</small>':'')+`<button class="${page===i?'on':''}" onclick="go(${i})">${icon(i)}${tabs[i]}</button>`).join('')}</div><button onclick="signup=false;api('logout')">↪　 Sign out</button></div>
 <header><h2>${coach?'Coach workspace':page?'Player workspace':'Dashboard'}</h2><nav>${mode}<button onclick="openForm(true)" aria-label="Profile"><b class="avatar">${esc(player.name[0].toUpperCase())}</b> ${esc(player.name)}</button></nav></header>${content}`
 }
 main.innerHTML+='<footer>Pitch &nbsp; / &nbsp; '+'Football training and performance'+'</footer>'
}
function bmi(e){
 e.preventDefault()
 let f=new FormData(e.target)
 document.querySelector('#result').textContent='BMI = '+(+f.get('weight')/(+f.get('height')/100)**2).toFixed(1)+' kg/m²'
}
function savePlan(e,kind){
 e.preventDefault()
 api('plan',{kind,items:Array.from(new FormData(e.target).values())})
}
function radar(a){
 let points=([x,y,z])=>`150,${145-x} ${150+y*.866},${145+y*.5} ${150-z*.866},${145+z*.5}`
 return `<svg viewBox="0 0 300 245" style="width:min(100%,420px);display:block;margin:auto" fill="var(--fg)" font-size="12">${[25,50,75,100].map(n=>'<polygon points="'+points([n,n,n])+'" fill="none" stroke="var(--muted)"/>').join('')}<polygon points="${points(a)}" fill="var(--accent)" fill-opacity=".35" stroke="var(--accent)" stroke-width="3"/><text x="150" y="27" text-anchor="middle">Sprint ${a[0]}</text><text x="285" y="219" text-anchor="end">Accuracy ${a[1]}</text><text x="10" y="219">Endurance ${a[2]}</text></svg>`
}
function extras(){
 let title='<h1>'+tabs[page]+'</h1>'
 if(page===5)return title+`<section><p>Body mass index = weight in kilograms ÷ height in metres squared. This value is separate from your football rating.</p><form style="max-width:460px" onsubmit="bmi(event)"><label>Height (cm)<input name="height" type="number" step="0.1" min="30" max="280" required></label><label>Weight (kg)<input name="weight" type="number" step="0.1" min="1" max="600" required></label><button class="primary">Calculate BMI</button></form><h2 id="result" aria-live="polite"></h2></section>`
 if(page===6)return profilePage(player)
 let diet=page===4,kind=diet?'diet':'training'
 let defaults=diet?['Oats and banana / Dal and rice / Roti and vegetables','Poha / Rajma and rice / Paneer and roti','Curd and fruit / Chana and roti / Vegetable pulao','Idli and sambar / Rice and dal / Tofu wrap','Besan chilla / Roti and sabzi / Rice and rajma','Oats and fruit / Paneer roll / Vegetable khichdi','Upma / Chana rice / Roti and dal']:['Close control · 15 min','Passing triangles · 20 min','Rest','Target shooting · 20 shots','Sprint starts · 10 min','Steady running · 12 min','Rest and review']
 let values=player.plans?.[kind]||defaults
 return title+`<section><p>${diet?'Breakfast / lunch / dinner. Edit the sample meals for your preferences and allergies.':'Edit your recurring practice week. Include rest days and your preferred drills.'}</p><form onsubmit="savePlan(event,'${kind}')">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day,i)=>`<label class="day">${day}<input maxlength="160" name="d${i}" value="${esc(values[i])}"></label>`).join('')}<button class="primary" style="max-width:240px">Save plan</button><p id="notice" role="status"></p></form></section>`
}
