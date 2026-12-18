/* Shared by login, signup access and signup. */
(() => {
  'use strict';
  const root=new URL('../',document.currentScript.src),$=id=>document.getElementById(id);
  const {view}=document.body.dataset;
  const signup=view==='signup',access=view==='signup-access';
  const form=$('authForm'),submit=form.querySelector('button[type="submit"]');
  const unavailable=signup||access?'회원가입 서비스를 준비 중입니다.':'로그인 서비스를 준비 중입니다.';
  let busy=false,pending=false,emailEnabled=false;

  function status(message,error=false){
    $('status').textContent=message;
    $('status').dataset.error=String(error);
  }
  function showError(error){
    status(error.name==='TimeoutError'||error instanceof TypeError?unavailable:error.message,true);
  }
  function updateButtons(){
    submit.disabled=busy||(signup&&!pending);
    if(signup)$('sendCode').disabled=busy||!emailEnabled;
  }
  async function api(path,body){
    const csrf=document.cookie.split('; ').find(value=>value.startsWith('nyanko_csrf='))?.split('=')[1]||'';
    const response=await fetch(new URL(path,root),{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000),headers:body?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:body?JSON.stringify(body):undefined});
    let data;try{data=await response.json();}catch(_){throw new Error(unavailable);}
    if(signup&&response.status===403&&data.signupAccessRequired===true){
      location.replace(new URL('mypage/working.html',root));
    }
    if(!response.ok)throw new Error(data.error||unavailable);return data;
  }

  async function sendCode(){
    if(busy||!emailEnabled)return;
    if(!pending){
      if(!form.reportValidity())return;
      if($('password').value!==$('confirmPassword').value){
        status('비밀번호가 일치하지 않습니다.',true);
        $('confirmPassword').focus();
        return;
      }
    }
    busy=true;
    updateButtons();
    const fields=['email','nickname','password','confirmPassword'].map($);
    for(const input of fields)input.readOnly=true;
    status('인증코드를 발송하고 있습니다.');
    try{
      if(pending)await api('api/auth/resend-email',{});
      else await api('api/auth/signup',Object.fromEntries(new FormData(form)));
      pending=true;
      $('codeField').hidden=false;
      $('emailCode').disabled=false;
      $('emailCode').required=true;
      for(const id of ['password','confirmPassword']){
        $(id).value='';
        $(id).disabled=true;
      }
      $('sendCode').textContent='재발송';
      status('이메일로 받은 인증코드를 입력해 주세요.');
      $('emailCode').focus();
    }catch(error){showError(error);}
    finally{
      if(!pending)for(const input of fields)input.readOnly=false;
      busy=false;
      updateButtons();
    }
  }
  if(signup)$('sendCode').addEventListener('click',sendCode);

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy||signup&&!pending)return;
    busy=true;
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
      if(signup)await api('api/auth/verify-email',{username:$('username').value,code:$('emailCode').value});
      else await api('api/auth/login',Object.fromEntries(new FormData(form)));
      $('password').value='';
      location.assign(new URL('mypage/',root));
    }catch(error){showError(error);if(access)$('password').focus();}
    finally{busy=false;updateButtons();}
  });

  const bootstrapReady=api('api/bootstrap').then(boot=>{
    emailEnabled=boot.emailCodeEnabled===true;
    if(signup&&!emailEnabled)status('이메일 인증 준비 중입니다.');
    updateButtons();
  });
  void bootstrapReady.catch(showError);
})();
