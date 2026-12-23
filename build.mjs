// Publish only browser assets. Python, databases, and project documents stay out.
import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for (const file of ['style.css','player.png','pdf.js','jsPDF-license.txt','modules.js','index.html'])
  copyFileSync(file,'public/'+file)
const base=readFileSync('app.js','utf8')
if(!base.includes("fetch('/'+op"))throw Error('Use the PITCH GitHub edition of app.js')
async function stretch(d){
  const bytes=s=>new TextEncoder().encode(s)
  const material=await crypto.subtle.importKey('raw',bytes(d.password),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes('pitch-v1:'+d.email.trim().toLowerCase()),iterations:600000,hash:'SHA-256'},material,256)
  d.password=btoa(String.fromCharCode(...new Uint8Array(bits)))
}
const app=base.replace("const r=await fetch('/'+op", "if(op==='register'||op==='login')await stretch(d)\n   const r=await fetch('/api/'+op")
  .replace('if(!r.ok)throw Error(data);', "if(r.status===401){player=null;modal.close();render()}if(!r.ok)throw Error(data);")
  .replace('For a coach account,','College project · Use fictional player details and a unique password. For a coach account,')
  .replace('8 or more characters','12 or more characters').replace('minlength="8"', 'minlength="12"')
writeFileSync('public/app.js',stretch.toString()+'\n'+app)
writeFileSync('public/_headers',`/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
`)
