document.querySelectorAll('.pairedPlayer').forEach(box=>{
 const el=sel=>box.querySelector(sel);
 const player=el('video');
 const controls=[...box.querySelectorAll('button[data-time]')];
 const second=Number(controls[1].dataset.time);
 const {cases,events,labels}=JSON.parse(el('.reviewDesk').dataset.audit);
 const model=el('.auditModel'), row=el('.auditRow'), steps=el('.reviewSteps');
 const grips={FOLLOW:'The VLA controls the fingers.',OPEN:'Hold the fingers open.',CLOSE:'Hold the fingers closed.',LATCH:'Once closed, keep the fingers closed.'};
 let last='',seekId=0;
 const jump=(time,play)=>{
   const ticket=++seekId;
   const start=()=>{
     if(ticket!==seekId)return;
     player.currentTime=time;
     if(play) player.play().catch(()=>{}); else player.pause();
     mark();
   };
   if(player.readyState) start(); else {player.addEventListener('loadedmetadata',start,{once:true});player.load()}
 };
 function mark(){
   const part=Number(player.currentTime>=second);
   controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===part)));
   const step=Math.floor((player.currentTime-second*part)*20+.01);
   const i=part*3+Number(row.value), arm=model.value;
   const list=events.filter(e=>(e.arm||'astra')===arm && e.rows[i]);
   const shot=list.filter(e=>e.step<=step).pop()||list[0];
   const key=[i,arm,shot.step].join('-');
   if(last===key) return;
   const entry=shot.rows[i], pair=cases[arm];
   const outcome=([ok,n])=>(ok?'pass':'miss')+' in '+n+' steps';
   el('.auditScore').textContent=labels[part]+' · Start '+row.value+'    /    '+pair.label+' alone — '+outcome(pair.solo[i])+'    /    With Astra — '+outcome(pair.guided[i]);
   const notes=pair.observations[i];
   el('.auditMetric').textContent=(box.closest('#paired')?'Local replay · ':'')+'Solo — '+notes[0]+'. With Astra — '+notes[1]+'.'+(box.closest('#paired')&&i<3?' The drawer must open more than 14 cm.':'');
   if(!last.startsWith(i+'-'+arm+'-')){
     const buttons=list.map(e=>{
       const b=document.createElement('button');
       b.type='button';b.textContent='Step '+e.step;
       b.addEventListener('click',()=>jump(part*second+e.step/20,false));
       return b;
     });
     steps.replaceChildren(...buttons);
   }
   [...steps.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(list[k]===shot)));
   el('.auditWhen').textContent='After step '+shot.step+' · Through step '+entry.until;
   el('.auditWords').textContent='“'+entry.instruction+'”';
   const n=entry.grip_overrides??entry.overrides;
   el('.auditAct').textContent=grips[entry.grip]+' '+(entry.pace==='GENTLE'?'Scale movement commands to 55%.':'Use normal movement commands.')+' Grip values changed on '+n+' of '+(entry.until-shot.step)+' steps.';
   const link=el('.auditFrame');
   link.href=link.dataset.root+'review-'+(shot.number??shot.step)+'.png';
   link.textContent='Camera sheet · Row '+i+' ↗';
   last=key;
 }
 controls.forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.time),true)));
 [model,row].forEach(input=>input.addEventListener('change',mark));
 player.addEventListener('timeupdate',mark);
 player.addEventListener('seeked',mark);
 player.addEventListener('play',()=>document.querySelectorAll('video').forEach(v=>{if(v!==player)v.pause()}));
 mark();
});
