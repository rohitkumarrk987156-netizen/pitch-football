// Publish only browser assets. Python, databases, and project documents stay out.
import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for (const file of ['academy.js','lab.js','run.js','phase.css','style.css','player.png','pdf.js','jsPDF-license.txt','modules.js','index.html'])
  copyFileSync(file,'public/'+file)
const base=readFileSync('app.js','utf8')
 .replace("function go(i){","function go(i){if(!canChange())return;")
 .replace("function toggle(){","function toggle(){if(!canChange())return;")
 .replace("if(['login','register','logout'].includes(op)){","if(['login','register','logout'].includes(op)){clearTools();")
 .replace("function openForm(edit=false){","function openForm(edit=false){if(!canChange())return;")
 .replace("signup=false;api('logout')","if(canChange()){signup=false;api('logout')}")
 .replace("let order=coach?[13,12,9,10,1]:[0,7,2,11,8,1,9,10,3,4,5,6]","let order=coach?[13,12,20,18,14,9,10,1]:[0,14,15,16,17,19,20,18,7,2,11,8,1,9,10,3,4,5,6]")
 .replace("let content=page>=7?", "let content=page>=14?phasePage():page>=7?")
 .replace("let content=page>=14", "let content=page>=14")
 .replace("if(!player)page=0","if(!player){clearTools();page=0}")
 .replace("if(page===9)board=null","if(page===9)board=null")
 .replace("dashboard()+statusLine()", "dashboard()+shortcuts()+statusLine()")
 .replace("Sharing your", "Sharing your")
const html=readFileSync('index.html','utf8').replace('</head>','').replace('<body>','<link rel="stylesheet" href="phase.css"><body>').replace('</body>','<script src="academy.js"></script><script src="run.js"></script><script src="lab.js"></script></body>')
writeFileSync('public/index.html',html)
const modules=readFileSync('modules.js','utf8').replace("test history with this coach","test history, training results, match and run summaries with this coach").replace("else api('state')","else addEventListener('DOMContentLoaded',()=>api('state'))")
writeFileSync('public/modules.js',modules)
if(!base.includes("fetch('/'+op"))throw Error('Use the PITCH GitHub edition of app.js')
async function stretch(d){
  const bytes=s=>new TextEncoder().encode(s)
  const material=await crypto.subtle.importKey('raw',bytes(d.password),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes('pitch-v1:'+d.email.trim().toLowerCase()),iterations:600000,hash:'SHA-256'},material,256)
  d.password=btoa(String.fromCharCode(...new Uint8Array(bits)))
}
const app=base.replace("const r=await fetch('/'+op", "if(op==='register'||op==='login')await stretch(d)\n   const r=await fetch('/api/'+op")
  .replace('function login(){','function login(){if(pendingOTP)return otpPanel();')
  .replace('async function api(op,d={}){',`async function api(op,d={}){
 const auth=['login','register','confirm','resend'].includes(op)
 if(auth&&authBusy)return
 const buttons=auth?[...document.querySelectorAll('.login button:not(:disabled)')]:[]
 if(auth){authBusy=true;buttons.forEach(b=>b.disabled=true)}`)
  .replace('if(!r.ok)throw Error(data);player=data',`if(!r.ok){
    if(r.status===401||r.status===410||op==='resend'&&r.status===503){resetOTP();player=null;modal.close();render()}
    throw Error(data)
   }
   if(data?.ticket){enterCode(data);return}
   if(op==='confirm'){resetOTP();signup=false;op='login'}
   player=data`)
  .replace('}catch(e){alert(e.message)}','}catch(e){alert(e.message)}finally{if(auth){authBusy=false;buttons.forEach(b=>b.disabled=false)}}')
  .replace('For a coach account,','Use an email you can access. We will send a verification code. For a coach account,')
  .replace('minlength="8"', 'minlength="8" autocomplete="${signup?\'new-password\':\'current-password\'}"')
if(!app.includes('enterCode(data)')||!app.includes('otpPanel()')||!app.includes('minlength="8"'))throw Error('Unexpected login template')
writeFileSync('public/app.js',readFileSync('otp.js','utf8')+'\n'+stretch.toString()+'\n'+app)
writeFileSync('public/_headers',`/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://www.youtube-nocookie.com; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
`)
