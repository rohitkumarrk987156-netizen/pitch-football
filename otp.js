let pendingOTP=null, otpTimer, authBusy=false
function enterCode(result){
 pendingOTP={...result,again:Date.now()+60000}
 clearInterval(otpTimer)
 render()
 document.querySelector('#pin')?.focus()
 otpTimer=setInterval(()=>{
  const b=document.querySelector('#sendAgain')
  if(!pendingOTP||!b){clearInterval(otpTimer);return}
  const left=Math.ceil((pendingOTP.again-Date.now())/1000)
  b.disabled=left>0||authBusy
  b.textContent=left>0?'Resend in '+left+'s':'Resend code'
 },500)
}
function resetOTP(){
 clearInterval(otpTimer)
 pendingOTP=null
}
function otpPanel(){
 return `<div class="split login"><section class="hero">${pitch}<div><small class="tag">PITCH / Verification</small><h1>Check your inbox.</h1></div></section>
 <section><h2>Verify your email</h2><p style="overflow-wrap:anywhere">Enter the code sent to <strong>${esc(pendingOTP.email)}</strong>.</p>
 <form onsubmit="event.preventDefault();api('confirm',{ticket:pendingOTP.ticket,otp:this.elements.otp.value})">
 <label>6-digit code<input id="pin" name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required style="font-size:1.4rem;letter-spacing:.3em"></label>
 <small>Valid for 5 minutes. Check spam too. Use only the latest code.</small>
 <button class="primary">Verify and continue</button>
 <button type="button" disabled id="sendAgain" onclick="api('resend',{ticket:pendingOTP.ticket})">Resend in 60s</button>
 <button type="button" onclick="if(!authBusy){resetOTP();render()}">Start again</button>
 </form></section></div>`
}
