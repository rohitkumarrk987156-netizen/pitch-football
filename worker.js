// PITCH – same-origin API. D1 is shared by signed-in browsers.
const schema=[
 'CREATE TABLE IF NOT EXISTS email_codes(email TEXT PRIMARY KEY, ticket TEXT UNIQUE, proof TEXT, expires INTEGER, attempts INTEGER, payload TEXT)',
 'CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY AUTOINCREMENT,player INTEGER NOT NULL REFERENCES players(id),kind TEXT,day TEXT,payload TEXT,author INTEGER REFERENCES players(id))',
 'CREATE INDEX IF NOT EXISTS activity_owner ON activity(player,day)',
 'CREATE TABLE IF NOT EXISTS lessons(player INTEGER REFERENCES players(id),lesson INTEGER,level INTEGER,PRIMARY KEY(player,lesson,level))',
 'CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT,digest TEXT,name TEXT,position TEXT,age TEXT,code TEXT UNIQUE,coach INTEGER REFERENCES players(id),task TEXT DEFAULT NULL,note TEXT DEFAULT NULL,tac INTEGER,soc INTEGER,board TEXT)',
 'CREATE TABLE IF NOT EXISTS tests(player INTEGER REFERENCES players(id),day TEXT,k INTEGER,result REAL,attempts INTEGER,verifier INTEGER REFERENCES players(id),PRIMARY KEY(player,day,k))',
 'CREATE TABLE IF NOT EXISTS plans(player INTEGER REFERENCES players(id),kind TEXT,content TEXT,PRIMARY KEY(player,kind))',
 'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER REFERENCES players(id),expires INTEGER)',
 'CREATE TABLE IF NOT EXISTS throttle(bucket TEXT PRIMARY KEY,tries INTEGER,expires INTEGER)',
 'CREATE INDEX IF NOT EXISTS assigned ON players(coach)',
 'CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires)',
 'CREATE INDEX IF NOT EXISTS throttle_expiry ON throttle(expires)'
]
let ready=false
const text=(s,n)=>typeof s==='string'&&s.length<=n
const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('')
async function hash(s){
 const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
 return btoa(String.fromCharCode(...new Uint8Array(a)))
}
function json(body,status=200,cookie){
 const headers={'Cache-Control':'no-store'}
 if(cookie!==undefined)headers['Set-Cookie']='pitch='+cookie+'; Max-Age='+(cookie?28800:0)+'; Secure; HttpOnly; Path=/; SameSite=Strict'
 return Response.json(body,{status,headers})
}
function check(ok,msg='Invalid input.',status=400){if(!ok)throw json(msg,status)}
const fields='id,name,position,age,task,note,tac,soc'
async function state(q,uid){
 const u=await q('SELECT '+fields+',code,board,coach FROM players WHERE id=?',uid).first()
 u.plans={};u.tests=[];u.board=JSON.parse(u.board)
 for(const row of (await q('SELECT kind,content FROM plans WHERE player=?',uid).all()).results)u.plans[row.kind]=JSON.parse(row.content)
 if(u.coach)u.coach=await q('SELECT name FROM players WHERE id=?',u.coach).first('name')
 const owners=new Map([[uid,u]])
 if(u.code){
  u.team=(await q('SELECT '+fields+' FROM players WHERE coach=? ORDER BY id',uid).all()).results
  for(const p of u.team){p.tests=[];owners.set(p.id,p)}
 }
 const rows=await q('SELECT player,day,k,result,attempts,verifier IS NOT NULL FROM tests WHERE player=? OR player IN (SELECT id FROM players WHERE coach=?) ORDER BY player,day,k',uid,uid).raw()
 for(const [id,...row] of rows)owners.get(id)?.tests.push(row)
 for(const p of owners.values())p.events=[]
 const events=await q('SELECT id,player,kind,day,payload,author FROM activity WHERE player=? OR player IN (SELECT id FROM players WHERE coach=?) ORDER BY day DESC,id DESC',uid,uid).all()
 for(const e of events.results)owners.get(e.player)?.events.push({id:e.id,kind:e.kind,day:e.day,v:JSON.parse(e.payload),coach:e.author!==null})
 u.done=(await q('SELECT lesson,level FROM lessons WHERE player=?',uid).raw()).map(pair=>pair.join('-'))
 return u
}
function measurement(q,uid,day,k,v,n){
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10)
 check(text(day,10)&&/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day&&day<=today,'Check the date (India time).')
 check(Number.isInteger(k)&&k>=0&&k<10)
 const [min,max]=[[3,60],[50,4500],[3,60],[10,400],[0,20],[0,20],[4,180],[0,10000],[0,500],[0,500]][k]
 check(Number.isFinite(v)&&v>=min&&v<=max&&([0,2,6].includes(k)||Number.isInteger(v)),'Check reading and units.')
 if(k>=8)check(Number.isInteger(n)&&n>=1&&n<=500&&v<=n,'Check attempts.')
 else if([4,5].includes(k)){check(n===20,'Use 20 attempts.');n=20}
 else n=null
 return q('INSERT OR REPLACE INTO tests VALUES(?,?,?,?,?,NULL)',uid,day,k,v,n)
}
async function issueCode(env,q,email,payload,now,previous=null){
 check(env.BREVO_API_KEY&&env.OTP_FROM,'Email delivery is not configured. Contact the project owner.',503)
 const ticket=rand(32),id=await hash(ticket)
 let n
 do {n=crypto.getRandomValues(new Uint32Array(1))[0]} while(n>=4294000000)
 const otp=String(n%1000000).padStart(6,'0'),proof=await hash(ticket+':'+otp)
 await q('DELETE FROM email_codes WHERE expires<=?',now).run()
 await q('DELETE FROM throttle WHERE expires<=?',now).run()
 const existing=await q('SELECT expires FROM email_codes WHERE email=?',email).first()
 check(!existing||existing.expires<=now+240000,'Wait 60 seconds before requesting another code.',429)
 const bucket=await hash('mail:'+email+':'+Math.floor(now/3600000))
 const sent=await q('INSERT INTO throttle VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET tries=tries+1 RETURNING tries',bucket,now+3600000).first('tries')
 check(sent<=8,'Email request limit reached. Try again next hour.',429)
 const change=previous
  ?q('UPDATE email_codes SET ticket=?,proof=?,expires=?,attempts=0 WHERE email=? AND ticket=? AND attempts<5 AND expires>? AND expires<=?',id,proof,now+300000,email,previous,now,now+240000)
  :q('INSERT INTO email_codes VALUES(?,?,?,?,0,?) ON CONFLICT(email) DO UPDATE SET ticket=excluded.ticket,proof=excluded.proof,expires=excluded.expires,attempts=0,payload=excluded.payload WHERE email_codes.expires<=?',email,id,proof,now+300000,payload,now+240000)
 check((await change.run()).meta.changes===1,'Wait a minute and start again.',429)
 let ok=false
 try{
  const r=await fetch('https://api.brevo.com/v3/smtp/email',{
   method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({sender:{name:'PITCH Football',email:env.OTP_FROM},to:[{email}],
    subject:'Your PITCH verification code',textContent:'Your PITCH '+(JSON.parse(payload).uid?'sign-in':'registration')+' code is '+otp+'. It expires in 5 minutes. Never share this code. If you did not request it, ignore this email.'}),
   signal:AbortSignal.timeout(10000)
  })
  ok=r.ok
 }catch{}
 if(!ok){
  await q('DELETE FROM email_codes WHERE ticket=?',id).run()
  throw json('Could not send email. Check the sender setup and start again.',503)
 }
 return json({ticket,email})
}
async function handle(req,env){
 const url=new URL(req.url),op=url.pathname.slice(5)
 if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
 check(req.method==='POST'&&req.headers.get('Origin')===url.origin&&req.headers.get('Content-Type')==='application/json','Use this website to submit data.',403)
 check(+req.headers.get('content-length')<=16384)
 const raw=await req.text()
 check(raw.length<=16384)
 const d=JSON.parse(raw)
 check(d&&typeof d==='object'&&!Array.isArray(d))
 const db=env.DB,q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 if(!ready){await db.batch(schema.map(s=>q(s)));ready=true}
 const now=Date.now(),token=(req.headers.get('cookie')||'').match(/(?:^|; *)pitch=([a-f0-9]{64})(?:;|$)/)?.[1]
 const old=token?await hash(token):''
 if(op==='logout'){
  await q('DELETE FROM sessions WHERE token=?',old).run()
  return json(null,200,'')
 }
 if(op==='register'||op==='profile'){
  check(text(d.name,40)&&d.name.trim()&&'GK CB LB RB LWB RWB CDM CM CAM LM RM LW RW CF ST Coach'.split(' ').includes(d.position)&&['Youth','Adult'].includes(d.age),'Check profile fields.')
 }
 if(['login','register'].includes(op)){
  check(text(d.email,120)&&/^[^\s@]+@[^\s@]+$/.test(d.email)&&text(d.password,44)&&/^[a-zA-Z0-9+/]{43}=$/.test(d.password),'Check email and password.')
  const email=d.email.toLowerCase(),bucket=await hash((req.headers.get('CF-Connecting-IP')||'local')+':'+Math.floor(now/60000))
  const tries=await q('INSERT INTO throttle VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET tries=tries+1 RETURNING tries',bucket,now+120000).first('tries')
  check(tries<=25,'Too many attempts. Try again in a minute.',429)
  let payload
  if(op==='register'){
   check(!await q('SELECT id FROM players WHERE email=?',email).first(),'Registration failed. Try signing in.',409)
   const salt=rand(16)
   payload={salt,digest:await hash(salt+d.password),name:d.name.trim(),position:d.position,age:d.age}
  }else{
   const u=await q('SELECT id,salt,digest FROM players WHERE email=?',email).first()
   check(u&&u.digest===await hash(u.salt+d.password),'Incorrect email or password.',401)
   payload={uid:u.id}
  }
  return issueCode(env,q,email,JSON.stringify(payload),now)
 }
 if(op==='resend'||op==='confirm'){
  check(typeof d.ticket==='string'&&/^[0-9a-f]{64}$/.test(d.ticket),'Start again.')
  const ticket=await hash(d.ticket)
  if(op==='resend'){
   const row=await q('SELECT email,payload FROM email_codes WHERE ticket=? AND expires>? AND attempts<5',ticket,now).first()
   check(row,'Start again to request a new code.',410)
   return issueCode(env,q,row.email,row.payload,now,ticket)
  }
  check(typeof d.otp==='string'&&/^[0-9]{6}$/.test(d.otp),'Enter six digits.')
  const proof=await hash(d.ticket+':'+d.otp)
  const [claimed,miss]=await db.batch([
   q('DELETE FROM email_codes WHERE ticket=? AND proof=? AND expires>? AND attempts<5 RETURNING email,payload',ticket,proof,now),
   q('UPDATE email_codes SET attempts=attempts+1 WHERE ticket=? AND expires>? AND attempts<5 RETURNING attempts',ticket,now)
  ])
  const row=claimed.results[0],count=miss.results[0]?.attempts
  if(!row)throw json(count&&count<5?'Incorrect code. Attempts remaining '+(5-count)+'.':'Code expired or unavailable. Start again.',count&&count<5?400:410)
  const payload=JSON.parse(row.payload)
  let uid=payload.uid
  if(!uid){
   const {salt,digest,name,position,age}=payload
   uid=await q('INSERT OR IGNORE INTO players(email,salt,digest,name,position,age,code) VALUES(?,?,?,?,?,?,?) RETURNING id',row.email,salt,digest,name,position,age,position==='Coach'?rand(6).toUpperCase():null).first('id')
   check(uid,'Already registered. Please sign in.',409)
  }
  const fresh=rand(32)
  await db.batch([q('DELETE FROM sessions WHERE expires<=?',now),q('DELETE FROM sessions WHERE token=?',old),q('DELETE FROM throttle WHERE expires<=?',now),q('INSERT INTO sessions VALUES(?,?,?)',await hash(fresh),uid,now+28800000)])
  return json(await state(q,uid),200,fresh)
 }
 const uid=old&&await q('SELECT uid FROM sessions WHERE token=? AND expires>?',old,now).first('uid')
 if(!uid&&op==='state')return json(null)
 check(uid,'Sign in again.',401)
 const coach=!!await q('SELECT code FROM players WHERE id=?',uid).first('code')
 if(coach)check(['state','profile','board','review','verify','activity','lesson'].includes(op),'Player account required.',403)
 switch(op){
  case 'state':break
  case 'lesson':{
   const {lesson,level,done}=d
   check(Number.isInteger(lesson)&&lesson>=0&&lesson<200&&[0,1,2].includes(level)&&typeof done==='boolean')
   await q(done?'INSERT OR IGNORE INTO lessons VALUES(?,?,?)':'DELETE FROM lessons WHERE player=? AND lesson=? AND level=?',uid,lesson,level).run()
   break
  }
  case 'erase':{
   check(Number.isInteger(d.id))
   await q('DELETE FROM activity WHERE id=? AND player=?',d.id,uid).run()
   break
  }
  case 'activity':{
   const {kind,day,v}=d
   check(text(day,10)&&/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day&&day<=new Date(Date.now()+19800000).toISOString().slice(0,10),'Check activity date (IST).')
   check(Array.isArray(v)&&v.every(Number.isFinite)&&v.length<=200)
   const within=(a,b,c)=>a>=b&&a<=c,ints=(a,b,c)=>a.every(x=>Number.isInteger(x)&&within(x,b,c))
   let valid=false
   if(kind==='dribble')valid=v.length===3&&within(v[0],4,180)&&ints(v.slice(1),0,50)
   if(kind==='zones')valid=v.length===40&&ints(v,0,9)&&v.every((x,i)=>i%2||x>0)
   if(kind==='video')valid=v.length===4&&within(v[0],0.1,150)&&v[1]>=0&&v[2]>v[1]&&within(v[3],1,480)&&v[0]/(v[2]-v[1])<=70
   if(kind==='technique')valid=v.length===5&&ints(v,0,20)
   if(kind==='match')valid=v.length===18&&ints(v,0,999)&&within(v[0],1,150)&&v[1]<=v[8]&&v[8]<=v[7]&&v[4]<=v[3]&&v[6]<=v[5]&&v[10]<=v[9]&&v[13]<=2&&v[14]<=1&&v[15]<=v[16]&&v[17]<=1
   if(kind==='run')valid=v.length>=11&&ints([v[0]],0,4)&&within(v[1],1,86400)&&within(v[2],1,v[1]*13)&&within(v[3],0,50)&&within(v[4],0,50000)&&ints([v[5]],0,5000)&&within(v[6],0,100000)&&within(v[7],0,50000)&&ints([v[8]],0,1)&&within(v[9],0,86400)&&v.slice(10).every(n=>within(n,0,50))
   check(valid,'Check the result, attempts and units.')
   if(coach){
    check(kind==='technique'&&Number.isInteger(d.pid),'Select an assigned player.',403)
    const res=await q('INSERT INTO activity(player,kind,day,payload,author) SELECT id,?,?,?,? FROM players WHERE id=? AND coach=?',kind,day,JSON.stringify(v),uid,d.pid,uid).run()
    check(res.meta.changes===1,'Assigned coach required.',403)
   }else await q('INSERT INTO activity(player,kind,day,payload) VALUES(?,?,?,?)',uid,kind,day,JSON.stringify(v)).run()
   break
  }
  case 'profile':
   check(coach===(d.position==='Coach'),'Cannot change account role.')
   await q('UPDATE players SET name=?, position=?, age=? WHERE id=?',d.name.trim(),d.position,d.age,uid).run();break
  case 'plan':
   check(['training','diet'].includes(d.kind)&&Array.isArray(d.items)&&d.items.length===7&&d.items.every(x=>text(x,160)))
   await q('INSERT OR REPLACE INTO plans VALUES(?,?,?)',uid,d.kind,JSON.stringify(d.items)).run();break
  case 'board':{
   const b=d.board
   check(b&&['4-3-3','4-4-2','3-5-2','4-2-3-1'].includes(b.f)&&['Balanced','Defend','Attack'].includes(b.mode))
   check(Array.isArray(b.points)&&b.points.length===11&&b.points.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(x=>Number.isFinite(x)&&x>=0&&x<=100)))
   check(Array.isArray(b.numbers)&&new Set(b.numbers).size===18&&b.numbers.length===18&&b.numbers.every(x=>Number.isInteger(x)&&x>=1&&x<=18))
   check([b.limit,b.used,b.windows,b.breaks].every(x=>Number.isInteger(x)&&x>=0&&x<=7)&&b.used<=b.limit&&b.breaks<=b.windows)
   await q('UPDATE players SET board=? WHERE id=?',JSON.stringify(b),uid).run();break
  }
  case 'test':await measurement(q,uid,d.day,d.k,d.v,d.n).run();break
  case 'record':{
   check(Array.isArray(d.row)&&d.row.length===4)
   const [day,t,h,m]=d.row
   await db.batch([measurement(q,uid,day,0,t),measurement(q,uid,day,4,h,20),measurement(q,uid,day,1,m)])
   break
  }
  case 'remove':await q('DELETE FROM tests WHERE player=? AND day=? AND k=?',uid,d.day,d.k).run();break
  case 'delete':await q('DELETE FROM tests WHERE player=? AND day=? AND k IN (0,1,4)',uid,d.day).run();break
  case 'join':{
   check(text(d.code,30))
   const cid=await q('SELECT id FROM players WHERE code=?',d.code.trim().toUpperCase()).first('id')
   check(cid,'Unknown team code.')
   check((await q('UPDATE players SET coach=? WHERE id=? AND coach IS NULL',cid,uid).run()).meta.changes,'Leave your current team first.')
   break
  }
  case 'leave':
   await db.batch([q("UPDATE players SET coach=NULL,task='',note='',soc=NULL,tac=NULL WHERE id=?",uid),q('UPDATE tests SET verifier=NULL WHERE player=?',uid)]);break
  case 'review':{
   check(coach&&text(d.task,350)&&text(d.note,350)&&[d.tac,d.soc].every(x=>[null,1,2,3,4,5].includes(x)))
   const r=await q('UPDATE players SET task=?,note=?,tac=?,soc=? WHERE id=? AND coach=?',d.task,d.note,d.tac,d.soc,d.pid,uid).run()
   check(r.meta.changes,'Assigned coach required.',403);break
  }
  case 'verify':{
   check(coach&&typeof d.approved==='boolean')
   const r=await q('UPDATE tests SET verifier=? WHERE player=? AND day=? AND k=? AND result=? AND attempts IS ? AND player IN (SELECT id FROM players WHERE coach=?)',d.approved?uid:null,d.pid,d.day,d.k,d.v,d.n,uid).run()
   check(r.meta.changes,'Refresh and check your assigned players.',409);break
  }
  default:throw json('Unknown request.',404)
 }
 return json(await state(q,uid))
}
export default {async fetch(req,env){
 try{return await handle(req,env)}
 catch(e){
  if(e instanceof Response)return e
  if(e instanceof SyntaxError)return json('Invalid JSON.',400)
  console.error('Pitch API error',e.name)
  return json('Cannot reach the database. Check the DB binding and retry.',500)
 }
}}
