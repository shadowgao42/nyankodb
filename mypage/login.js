/* Shared by login, signup access and signup. */
(() => {
  'use strict';
  const root=new URL('../',document.currentScript.src),$=id=>document.getElementById(id);
  const {view}=document.body.dataset;
  const signup=view==='signup',access=view==='signup-access';
  const form=$('authForm'),submit=form.querySelector('button[type="submit"]');
  const unavailable=signup||access?'회원가입 서비스를 준비 중입니다.':'로그인 서비스를 준비 중입니다.';
  let busy=false,pending=false,emailEnabled=false;
  let codeDeadline=0,codeTick,emailVerified=false,passwordEdited=false;

  function status(message,error=false){
    $('status').textContent=message;
    $('status').dataset.error=String(error);
  }
  function showError(error){
    status(error.name==='TimeoutError'||error instanceof TypeError?unavailable:error.message,true);
  }
  function updateButtons(){
    submit.disabled=busy||(signup&&(!pending||(!emailVerified&&Date.now()>=codeDeadline)));
    if(signup)$('sendCode').disabled=busy||!emailEnabled||emailVerified;
  }
  function updateCodeTimer(){
    clearTimeout(codeTick);
    if(!pending)return;
    if(emailVerified){$('codeTimer').textContent='인증 완료';return;}
    const remaining=Math.max(0,codeDeadline-Date.now());
    const seconds=Math.ceil(remaining/1000);
    const pad=value=>String(value).padStart(2,'0');
    $('codeTimer').textContent=pad(Math.floor(seconds/60))+':'+pad(seconds%60);
    if(remaining){
      codeTick=setTimeout(updateCodeTimer,remaining-(seconds-1)*1000);
    }else{
      updateButtons();
      if(!busy)status('인증코드가 만료되었습니다. 재발송해 주세요.',true);
    }
  }
  async function api(path,body){
    const csrf=document.cookie.split('; ').find(value=>value.startsWith('nyanko_csrf='))?.split('=')[1]||'';
    const response=await fetch(new URL(path,root),{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(signup?30000:15000),headers:body?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:body?JSON.stringify(body):undefined});
    let data;try{data=await response.json();}catch(_){throw new Error(unavailable);}
    if(signup&&response.status===403&&data.signupAccessRequired===true){
      location.replace(new URL('mypage/working.html',root));
    }
    if(signup&&data.emailVerified===true&&!response.ok){
      emailVerified=true;
      $('emailCode').value='';
      $('emailCode').disabled=true;
      $('emailCode').hidden=true;
      updateCodeTimer();
      $('nickname').readOnly=false;
      $('username').focus();
    }else if(signup&&data.codeExpired===true){
      emailVerified=false;
      codeDeadline=0;
      updateCodeTimer();
    }
    if(!response.ok)throw new Error(data.error||unavailable);return data;
  }

  const siteKey='6Lczw0ouAAAAAFeG2-eX0bbDUWdcOAjEX2X-YNUB';
  const useRecaptcha=signup&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let googleReady;
  function loadRecaptcha(){
    if(!googleReady){
      googleReady=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='https://www.google.com/recaptcha/api.js?render='+siteKey;
        script.async=true;
        script.onload=()=>window.grecaptcha?.ready?grecaptcha.ready(resolve):reject();
        script.onerror=()=>reject();
        document.head.append(script);
      });
    }
    return googleReady;
  }
  async function proof(action){
    if(!useRecaptcha)return {};
    let timer;
    try{
      const token=await Promise.race([
        loadRecaptcha().then(()=>grecaptcha.execute(siteKey,{action})),
        new Promise((_,reject)=>{timer=setTimeout(reject,12000);})
      ]);
      if(!token)throw new Error();
      return {recaptcha:token};
    }catch(_){
      throw new Error('Google reCAPTCHA를 불러올 수 없습니다. 연결 상태를 확인하고 새로고침해 주세요.');
    }finally{clearTimeout(timer);}
  }

  let checks;
  async function namesAvailable(){
    for(const [field,check] of Object.entries(checks)){
      if(!check.valid()&&!await check.check()){
        $(field).focus();
        return false;
      }
    }
    return Object.values(checks).every(check=>check.valid());
  }
  function validPassword(){
    if($('password').value===$('confirmPassword').value)return true;
    status('비밀번호가 일치하지 않습니다.',true);
    $('confirmPassword').focus();
    return false;
  }
  async function sendCode(){
    if(busy||!emailEnabled||emailVerified)return;
    if(!pending&&(!form.reportValidity()||!validPassword()))return;
    busy=true;
    updateButtons();
    if(!pending&&!await namesAvailable()){busy=false;updateButtons();return;}
    const fields=['username','email','nickname','password','confirmPassword'].map($);
    for(const input of fields)input.readOnly=true;
    status('인증코드를 발송하고 있습니다.');
    try{
      const verification=await proof(pending?'resend':'signup');
      const result=pending?await api('api/auth/resend-email',verification):await api('api/auth/signup',{...Object.fromEntries(new FormData(form)),...verification});
      pending=true;
      const seconds=Number.isSafeInteger(result.codeExpiresIn)?Math.max(0,result.codeExpiresIn):600;
      codeDeadline=Date.now()+seconds*1000;
      $('codeField').hidden=false;
      $('emailCode').hidden=false;
      $('emailCode').value='';
      $('emailCode').disabled=false;
      $('emailCode').required=true;
      $('sendCode').textContent='재발송';
      if(seconds)status('이메일로 받은 인증코드를 입력해 주세요.');
      else status('인증코드가 만료되었습니다. 재발송해 주세요.',true);
      updateCodeTimer();
      $('emailCode').focus();
      $('emailCode').scrollIntoView({block:'center'});
    }catch(error){showError(error);}
    finally{
      for(const input of fields)input.readOnly=pending&&input.id==='email';
      busy=false;
      updateButtons();
    }
  }
  if(signup){
    checks=Object.fromEntries(['username','nickname'].map(field=>[field,window.NyankoAuthFields.availability(api,field,$(field),$(field==='username'?'checkUsername':'checkNickname'),$(field+'Status'))]));
    $('sendCode').addEventListener('click',sendCode);
    $('password').addEventListener('input',()=>{if(pending)passwordEdited=true;});
    addEventListener('pagehide',()=>{$('password').value=$('confirmPassword').value='';});
    addEventListener('pageshow',updateCodeTimer);
    document.addEventListener('visibilitychange',updateCodeTimer);
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy||signup&&!pending)return;
    if(signup&&!emailVerified&&Date.now()>=codeDeadline){updateCodeTimer();return;}
    if(signup&&!validPassword())return;
    busy=true;
    if(signup)$('password').readOnly=$('confirmPassword').readOnly=true;
    updateButtons();
    status(access?'확인 중입니다.':signup?'회원가입 중입니다.':'로그인 중입니다.');
    try{
      await bootstrapReady;
      if(access){
        const input=$('password');
        const request=api('api/auth/signup-access',{password:input.value});
        input.value='';
        await request;
        location.replace(new URL('mypage/signup.html',root));
        return;
      }
      if(signup){
        if(!await namesAvailable()){status('아이디와 닉네임을 확인해 주세요.',true);return;}
        const payload={username:$('username').value,nickname:$('nickname').value};
        if(passwordEdited)payload.password=$('password').value;
        if(!emailVerified)payload.code=$('emailCode').value;
        await api('api/auth/verify-email',payload);
        $('confirmPassword').value='';
      }else await api('api/auth/login',Object.fromEntries(new FormData(form)));
      $('password').value='';
      location.assign(new URL('mypage/',root));
    }catch(error){showError(error);if(access)$('password').focus();}
    finally{if(signup)$('password').readOnly=$('confirmPassword').readOnly=false;busy=false;updateButtons();}
  });

  const bootstrapReady=api('api/bootstrap').then(boot=>{
    emailEnabled=boot.emailCodeEnabled===true;
    if(useRecaptcha&&emailEnabled){
      $('recaptchaNotice').hidden=false;
      loadRecaptcha().catch(()=>status('Google reCAPTCHA를 불러올 수 없습니다. 새로고침해 주세요.',true));
    }
    if(signup&&!emailEnabled)status('이메일 인증 준비 중입니다.');
    updateButtons();
  });
  void bootstrapReady.catch(showError);
})();
