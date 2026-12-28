(function(){
 const view=document.getElementById('moving');
 if (!view) return;
 const data=JSON.parse(document.getElementById('movingLog').textContent);
 const el=s=>view.querySelector(s), all=s=>[...view.querySelectorAll(s)];
 const cases=Object.keys(data.items), models=[...data.order];
 const select=el('#mCase'), slider=el('#mTime'), play=el('#mPlay');
 const sides=all('.mPane').map(panel=>({
   player:panel.querySelector('video'),select:panel.querySelector('select'),
   label:panel.querySelector('.mLabel'),lag:panel.querySelector('.mLag'),state:panel.querySelector('.mState'),message:panel.querySelector('.mDetail')
 }));
 let started=0, active=false, tick=0, raf=0;
 for(const k of cases) select.add(new Option(data.items[k],k));
 select.value='C2';
 for(const side of sides){
   for(const k of models) side.select.add(new Option(k+' · '+data.names[k],k));
   side.select.addEventListener('change',()=>reset(false));
   side.player.addEventListener('loadedmetadata',()=>position(side,true));
 }
 function position(side,force){
   const frame=Math.floor(Math.min(399,tick)/5);
   if(side.player.readyState && (force||side.frame!==frame)){
     side.player.currentTime=frame/4;
     side.frame=frame;
   }
 }
 function update(side){
   const k=side.select.value, info=data.results[k+'-'+select.value], t=Math.min(tick,info.steps);
   const stat=info.at[Math.max(0,t-1)], last=info.moves.filter(m=>m.t<t).pop();
   position(side,false);
   side.label.textContent= t>=info.steps?'Final frame':(!t?'Start':(stat[2]?'Close':'Open')+' · '+stat[0]+' mm gap');
   let state='Approach';
   const e=info.end;
   if(info.refusal) state='Object not detected';
   else if(t>=info.steps){
     if(e.clean)state='Clean transfer';
     else if(e.placed)state=e.lost?'Placed with a spill':'Placed after tipping';
     else if(e.dropped)state='Dropped';
     else if(e.lifted)state='Lifted without placement';
     else state=e.grasped?'Grasped without lifting':'No two-finger grasp';
   } else if(stat[4])state='Settling on blue table';
   else if(info.lift && t>=info.lift)state='Lift recorded';
   else if(info.grasp && t>=info.grasp)state='Both fingers touched';
   else if(info.first===null||t/20<info.first)state='Waiting for first motion';
   side.state.textContent=state+(select.value.startsWith('C')?' · '+(28-(t?stat[1]:0))+'/28 beads':'');
   let note='';
   if(last){
      const cmd=last.c, when=(last.t/20).toFixed(2)+' s';
      if(Array.isArray(cmd)){
         const close=cmd.find(x=>x[7]==='close');
         note='Astra sent '+cmd.length+' poses at '+when+'. '+(close?'First close target in mm ('+close.slice(1,4).map(v=>Math.round(v)).join(', ')+').':'This plan keeps the grip open.');
      } else note='Update '+stat[3]+' at '+when+' · '+cmd.grip.toLowerCase()+' · '+Math.round(cmd.pace*100)+'% motion scale. “'+cmd.instruction+'”';
   } else if(k==='B')note='Astra can choose hand positions and when to close. The table keeps moving.';
   else if(k==='A')note='The controller measured the object once. The rest of its approach follows a fixed schedule.';
   else if(k==='K')note=info.refusal||'The routine adjusts a learned path using the initial camera image.';
   else if('DFHJM'.includes(k))note=info.moves.length?'The VLA acts independently until Astra guidance arrives.':'No supervisor command reached this run. The VLA acted alone.';
   else note='The VLA receives two camera images and robot state. It chooses the arm and finger movements.';
   side.message.textContent=note;
   const seq=info.predictions.filter(x=>x[1]<t).pop();
   let lag='';
   if(seq){
      const age=t-seq[1]-1;
      if(age<(k==='C'||k==='D'?10:50)){
         lag='Arm sequence from '+(seq[0]/20).toFixed(2)+' s frame';
         if('DFHJM'.includes(k))lag+=seq[2]?' · update '+seq[2]:' · original goal';
      } else lag='Waiting for the next arm sequence';
   }
   side.lag.textContent=lag;

 }
 function show(n){
   tick=Math.max(0,Math.min(400,Math.round(n)));
   slider.value=tick;
   el('#mRead').textContent=(tick/20).toFixed(2)+' s';
   sides.forEach(update);
   if(!active)play.textContent=tick===400?'Replay':'Play';
 }
 function pause(){
   active=false;
   cancelAnimationFrame(raf);
   play.textContent=tick===400?'Replay':'Play';
 }
 function reset(restart){
    pause();
    if(restart) tick=0;
    const index=cases.indexOf(select.value);
    for(const side of sides) {
       const player=side.player, k=side.select.value;
       if(side.code!==k){
          side.code=k;
          side.frame=-1;
          player.src=document.getElementById('movingClip'+k).textContent.trim();
          player.load();
       }
       player.style.left=String(-100*(index%3))+'%';
       player.style.top=String(-100*Math.floor(index/3))+'%';
    }
    const pair=sides.map(s=>s.select.value).join('');
    all('[data-duo]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.duo===pair)));
    const end=data.results[pair[1]+'-'+select.value].end;
    el('[data-sec=close]').disabled=!end.first_close;
    show(tick);
 }
 function pair(s){
   for(const [i,p] of sides.entries())p.select.value=s[i];
   reset(true);
 }
 el('#mExample').hidden=!models.includes('F');
 el('#mExample').onclick=()=>{select.value='B0';pair('EF');show(140)};
 select.addEventListener('change',()=>reset(true));
 all('[data-duo]').forEach(btn=>{
    const keys=btn.dataset.duo;
    btn.hidden=![...keys].every(k=>models.includes(k));
    btn.onclick=()=>pair(keys);
 });
 slider.oninput=()=>{pause(); show(Number(slider.value))};
 all('[data-sec]').forEach(btn=>btn.onclick=()=>{
    pause();
    const step=data.results[sides[1].select.value+'-'+select.value].end.first_close;
    show(btn.dataset.sec==='close'?step:Number(btn.dataset.sec)*20);
 });
 function advance(t){
    if(!active)return;
    show(Math.floor((t-started)/50));
    if(tick>=400)pause();else raf=requestAnimationFrame(advance);
 }
 play.onclick=()=>{
   if(active){pause();return}
   if(tick===400)show(0);
   active=true;
   play.textContent='Pause';
   started=performance.now()-tick*50;
   raf=requestAnimationFrame(advance);
 };
 function score(n){
    el('#mDeadline').textContent=n;
    all('[data-end]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.end===n)));
    all('[data-early]').forEach(td=>td.textContent=n==='12'?td.dataset.early:td.dataset.late);
    el('.mTable thead th:nth-child(7)').textContent='Clean at '+(n==='12'?'20':'12')+' s';
    all('.mTable tbody tr').forEach(tr=>{
       const cell=tr.children[4];
       tr.children[6].textContent=n==='12'?cell.dataset.late:cell.dataset.early;
    });
 }
 all('[data-end]').forEach(btn=>btn.onclick=()=>score(btn.dataset.end));
 window.addEventListener('beforeprint',()=>{pause();score('12')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 pair('AB');
})();
