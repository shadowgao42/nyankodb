/* Shared by signup, account settings and recovery. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  function availability(api,field,input,button,message){
    let version=0,checked='';
    function show(text,error=false){
      message.textContent=text;
      message.dataset.error=String(error);
    }
    function reset(){
      version++;
      checked='';
      button.disabled=false;
      show('');
    }
    const value=()=>input.value.trim();
    const label=field==='username'?'아이디':'닉네임';
    async function check(){
      const id=++version, name=value();
      checked='';
      if(!name||!input.checkValidity()||name.length<input.minLength){
        show(field==='username'?'영문·숫자·밑줄 4~24자를 입력해 주세요.':'닉네임은 2~20자로 입력해 주세요.',true);
        return false;
      }
      button.disabled=true;
      show('확인 중입니다.');
      try{
        const result=await api('/api/auth/availability',{field,value:name});
        if(id!==version||name!==value())return false;
        if(result.available===true){
          checked=name;
          show('사용 가능한 '+label+'입니다.');
          return true;
        }
        show('이미 사용 중인 '+label+'입니다.',true);
      }catch(e){
        if(id===version)show(e.message||'잠시 후 다시 확인해 주세요.',true);
      }finally{if(id===version)button.disabled=false;}
      return false;
    }
    function requireChecked(){
      if(checked&&checked===value())return true;
      if(!button.disabled){
        if(!message.textContent||checked)show(label+' 중복 확인을 해 주세요.',true);
        button.focus();
      }
      return false;
    }
    input.addEventListener('input',reset);
    button.addEventListener('click',check);
    return {reset,requireChecked};
  }
  window.NyankoAuthFields={availability};
})();
