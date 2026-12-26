// Auto-pull on open. Never replaces notes that have not been pushed.
(function(){
  const CFG='rbiHubV3Cfg',FILE='rbi-hub-v3-data.json';
  const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}};
  const local=()=>JSON.stringify([read('rbiNotesV4',[]),read('rbiNotes',[])]);
  window.syncSnapshot=local;
  function say(t){
    let e=document.getElementById('sync-msg');
    if(!e){e=document.createElement('div');e.id='sync-msg';e.setAttribute('role','status');
      e.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;z-index:99;padding:9px 12px;border-radius:10px;background:#1e3a8a;color:#fff;font-size:13px;text-align:center';
      document.body.append(e);}
    e.textContent=t;clearTimeout(e.t);e.t=setTimeout(()=>e.remove(),6000);
  }
  const typing=()=>[...document.querySelectorAll('textarea,#heading,#head')].some(x=>x.value.trim());
  let busy=false;
  async function autoPull(){
    const c=read(CFG,{});
    if(busy||!c.token||!c.gistId)return;
    busy=true;
    try{
      const r=await fetch('https://api.github.com/gists/'+encodeURIComponent(c.gistId),{cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github+json'}});
      if(!r.ok)throw new Error('HTTP '+r.status);
      const p=JSON.parse((await r.json()).files[FILE].content);
      if(!Array.isArray(p.rbi)||!Array.isArray(p.newspaper))throw new Error('bad data');
      const remote=JSON.stringify([p.rbi,p.newspaper]),mine=local(),now=read(CFG,{});
      const done=()=>{now.snap=remote;now.lastSync=new Date().toISOString();localStorage.setItem(CFG,JSON.stringify(now))};
      if(remote===mine){done();return}
      if(remote===now.snap){say('You have notes to push.');return}
      if(mine!==now.snap&&mine!=='[[],[]]'){say('Not pulled: this device has unpushed notes.');return}
      if(typing()){say('New notes available. Save your note, then reopen.');return}
      localStorage.setItem('rbiNotesV4',JSON.stringify(p.rbi));
      localStorage.setItem('rbiNotes',JSON.stringify(p.newspaper));
      done();location.reload();
    }catch(e){say('Auto-pull failed: '+e.message)}
    finally{busy=false}
  }
  window.addEventListener('load',autoPull);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)autoPull()});
})();
