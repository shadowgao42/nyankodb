(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  let mode='username',busy=false,deadline=0,timer,recipient='';
  const cooldowns=new Map();
  let cooldownTimer;
  function updateSend(){
    clearTimeout(cooldownTimer);
    const now=Date.now();
    for(const [key,end] of cooldowns)if(end<=now)cooldowns.delete(key);
    const end=cooldowns.get($('email').value.trim().toLowerCase());
    const seconds=end?Math.ceil((end-now)/1000):0;
    const label=mode==='username'?'아이디 메일 받기':deadline?'인증번호 재발송':'인증번호 발송';
    $('sendRecovery').disabled=busy||seconds>0;
    $('sendRecovery').textContent=seconds?label+' ('+seconds+'초)':label;
    if(seconds)cooldownTimer=setTimeout(updateSend,end-now-(seconds-1)*1000);
    return seconds;
  }
  function status(text,error=false){
    $('status').textContent=text;
    $('status').dataset.error=String(error);
  }
  async function api(path,body){
    const csrf=document.cookie.split('; ').find(v=>v.startsWith('nyanko_csrf='))?.split('=')[1]||'';
    const response=await fetch(path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(25000),
      headers:body?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:body?JSON.stringify(body):undefined});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'요청을 처리하지 못했습니다.');
    return data;
  }
  function pending(on){
    busy=on;
    updateSend();
    for(const id of ['findUsername','findPassword','resetSubmit'])$(id).disabled=on;
    $('email').readOnly=on;
    if(deadline&&deadline<=Date.now())$('resetSubmit').disabled=true;
  }
  function clearCode(){
    clearTimeout(timer);
    deadline=0;recipient='';
    $('resetFields').hidden=true;
    $('resetFields').reset();
    updateSend();
  }
  function tick(){
    clearTimeout(timer);
    const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    $('recoveryTime').textContent=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
    if(seconds)timer=setTimeout(tick,500);
    else{
      $('resetSubmit').disabled=true;
      if(!busy)status('인증번호가 만료되었습니다. 다시 발송해 주세요.',true);
    }
  }
  function select(next){
    if(busy||next===mode)return;
    mode=next;
    clearTimeout(timer);
    $('resetFields').reset();
    $('resetFields').hidden=mode!=='password'||!deadline;
    status('');
    if(!$('resetFields').hidden)tick();
    updateSend();
    $('findUsername').setAttribute('aria-pressed',String(mode==='username'));
    $('findPassword').setAttribute('aria-pressed',String(mode==='password'));
    $('email').focus();
  }
  $('findUsername').onclick=()=>select('username');
  $('findPassword').onclick=()=>select('password');
  $('email').addEventListener('input',()=>{clearCode();status('');});
  $('recoverForm').addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy||updateSend())return;
    pending(true);status('메일을 요청하고 있습니다.');
    try{
      const email=$('email').value.trim();
      const result=await api('/api/auth/recover',{email,mode});
      cooldowns.set(email.toLowerCase(),Date.now()+(result.retryAfter||60)*1000);
      if(result.retryAfter){
        status('아이디·비밀번호 찾기는 같은 이메일로 1분에 한 번 요청할 수 있습니다.',true);
        return;
      }
      clearCode();
      status('가입한 이메일이라면 안내 메일이 발송됩니다. 메일이 오지 않으면 스팸함을 확인하거나 1분 후 다시 시도해 주세요.');
      if(mode==='password'){
        recipient=email;deadline=Date.now()+600000;
        $('resetFields').hidden=false;
        tick();$('recoveryCode').focus();
        $('recoveryCode').scrollIntoView({block:'center'});
      }
    }catch(e){status(e.message,true);}
    finally{pending(false);}
  });
  $('resetFields').addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy||!recipient||Date.now()>=deadline)return;
    if($('newPassword').value!==$('repeatPassword').value){
      status('비밀번호가 일치하지 않습니다.',true);$('repeatPassword').focus();return;
    }
    pending(true);status('비밀번호를 변경하고 있습니다.');
    try{
      await api('/api/auth/reset-password',{email:recipient,code:$('recoveryCode').value,password:$('newPassword').value});
      clearCode();$('recoverForm').hidden=true;document.querySelector('.recovery-tabs').hidden=true;
      status('비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.');
      document.querySelector('.auth-footer a').focus();
    }catch(e){status(e.message,true);}
    finally{pending(false);}
  });
  addEventListener('pagehide',clearCode);
  api('/api/bootstrap').catch(()=>status('페이지를 새로고침해 주세요.',true));
})();
