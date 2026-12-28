'use strict';
const $=id=>document.getElementById(id), D=JSON.parse($('data').textContent);
const tracks=[0,1,2].map(i=>{
  const v=document.createElement('video');
  v.muted=true;v.playsInline=true;v.preload="auto";
  v.addEventListener('loadedmetadata',()=>position(v));
  v.addEventListener('seeked',()=>paint(i));
  v.addEventListener('loadeddata',()=>paint(i));
  v.addEventListener('error',()=>{$('s'+i).textContent='Recording unavailable'});
  return v;
});
const scenes=['B0','B1','B2','C0','C1','C2'], order=['P','N','X'].flatMap(m=>[0,1,2,3].map(n=>m+n)).concat('A');
const policies={P:'π0.5-LIBERO',N:'Versal-9B',X:'Versal-16B',A:'Direct Astra'};
const setups=['Original timing','Timing fix','Local controller','Controller + Astra','Local controller'];
const meanings={'12_clean':'Clean transfer by 12 seconds. The object must settle upright for 10 ticks after release, without a drop, tip or bead loss.',
'20_clean':'Clean transfer by 20 seconds. This includes anything completed by the primary 12-second deadline.',
'20_stable_lift':'At least five consecutive ticks with two-finger contact, base height above 25 mm and tilt under 15°.',
'one_second':'The same independent level-lift check for 20 consecutive ticks, anywhere in the trial.',
'level_2s':'Both fingers stayed on the object and its base stayed above 25 mm with tilt below 15° throughout the two seconds after a verified lift. This also applies to Phase 1, which allowed immediate travel.',
'20_lost':'Total coffee beads lost across the selected cups by 20 seconds. Lower is better. A cup left untouched can also lose zero beads.'};
let col='level_2s', tick=240, running=false, timer, selected='A', videoModel='', id='A-C1';
const crop=()=>selected==='A'?4:Number(selected[1]);
function paint(i){
  const v=tracks[i];
  if(v.readyState>=2)$('c'+i).getContext('2d').drawImage(v,8+272*crop(),96,256,256,0,0,256,256);
}
function position(v){
  if(v.readyState>=1)v.currentTime=20*scenes.indexOf($('scene').value)+Math.min(79,Math.round(tick/5))/4+.015;
}
const nice={align_z:'Aligning height',close:'Closing',test_lift:'Testing the lift',still:'Holding still',slip_brake:'Braking for slip',transport:'Carrying',release:'Opening fingers',withdraw:'Withdrawing',lower:'Lowering',follow:'Tracking the target',fine_align:'Centering',safe_stop:'Recovery stopped',confirm:'Checking contact',idle:'Waiting for motion',off:'VLA control',unseen:'Looking for target'};
function draw(){
 $('seek').value=Math.min(19.75,tick/20);
 $('time').textContent=(tick/20).toFixed(2)+' s';
 tracks.forEach((v,i)=>{
   position(v);paint(i);
   const clip=D.clips[i][id], j=Math.min(clip.length-1,Math.max(0,tick-1)), [height,tilt,fingers,beads,mode]=clip[j];
   $('s'+i).textContent=tick===0?'Start':tick>=clip.length?'Trial ended':nice[mode]||mode.replaceAll('_',' ');
   $('f'+i).textContent='Base '+height+' mm · '+tilt+'° · '+fingers+'/2 fingers'+($('scene').value[0]==='C'?' · '+beads+' lost':'');
 });
 const r=D.logs[id], c=D.clips[2][id], j=Math.max(0,Math.min(tick,c.length-1)), f=r?.[j];
 const show=x=>x==null?'—':x.toFixed(1);
 $('effort').textContent=f&&f[0]!=null?show(f[0])+' N':'—';
 $('touch').textContent=f?show(f[1])+' / '+show(f[2])+' N':'—';
 $('width').textContent=f?show(f[3])+' mm':'—';
 const last=(D.decisions[id]||[]).filter(x=>x[0]<=tick).at(-1);
 $('decision').hidden=crop()<3;
 $('decision').textContent=last?'Astra input at '+last[1].toFixed(2)+' s · '+last[2]:'No Astra command applied yet.';
 const fin=D.trials[id];
 $('state').textContent=tick>=c.length?'Trial ended':nice[c[j][4]]||c[j][4].replaceAll('_',' ');
 $('result').textContent=(fin.p3_20_clean?'Clean transfer':fin.p3_20_placed?'Placed with losses':'No placement')+' by 20 s · '+(fin.p3_longest_s).toFixed(2)+' s longest level lift';
}
function stop(){clearInterval(timer);running=false;$('play').textContent='Play'}
function jump(k){stop();tick=k;draw()}
function change(){
 stop();
 if($('model').value==='A')$('model').value=videoModel||'P';
 selected=$('config').value==='4'?'A':$('model').value+$('config').value;
 $('model').disabled=selected==='A';
 id=selected+'-'+$('scene').value;
 $('role').textContent=selected==='A'?'One shared direct Astra run per start. No VLA in this setup.':crop()<2?'Unchanged control. No adaptive effort log.':'The local controller changed across phases.';
 if(videoModel!==$('model').value){
  videoModel=$('model').value;
  tracks.forEach((v,i)=>{v.src=D.media[i][videoModel];v.load()});
 }
 if(selected==='A')$('model').value='A';
 const box=$('moments');box.replaceChildren();
 const names={close_requested:'Close',verified:'Verified lift',slip_warning:'Slip alert',hold_passed:'Hold passed',lost_grip:'Lost grip',place_requested:'Set down',release:'Open',clearance_verified:'Fingers clear',retry_started:'Retry',open_blocked:'Open blocked'};
 const seen=new Set();
 for(const [ev,k] of D.events[id]||[]){
   if(!names[ev]||seen.has(ev))continue;
   seen.add(ev);
   const b=document.createElement('button'); b.textContent=names[ev]+' · '+(k/20).toFixed(2)+' s';
   b.onclick=()=>jump(k);box.append(b);
 }
 if(!box.childElementCount)box.textContent='No local grip events in this run.';
 draw();score();
}
function score(){
 const subset=$('subset').value;
 const body=$('scores');body.replaceChildren();
 $('definition').textContent=meanings[col];
 for(const c of order){
  const part=scenes.filter(s=>s.startsWith(subset)&&(col!=='20_lost'||s[0]==='C')).map(s=>D.trials[c+'-'+s]);
  const row=body.insertRow(); if(c===selected)row.className='selected';
  row.insertCell().textContent=policies[c[0]];
  const b=document.createElement('button'); b.textContent=setups[c==='A'?4:Number(c[1])]+' ↗';
  b.onclick=()=>{if(c!=='A')$('model').value=c[0];$('config').value=c==='A'?'4':c[1];
   if(subset&&!$('scene').value.startsWith(subset))$('scene').value=subset+'0';
   if(col==='20_lost'&&subset!=='B'&&$('scene').value[0]!=='C')$('scene').value='C0';
   change();$('replay').scrollIntoView()};
  row.insertCell().append(b);
  const sums=[];
  for(const phase of [1,2,3]){
   const k='p'+phase+'_'+col, n=part.length, ok=n&&part.every(r=>r[k]!=null);
   const num=ok?part.reduce((z,r)=>z+r[k],0):null; sums.push(num);
   row.insertCell().textContent=ok?num+' / '+(col==='20_lost'?28*n:n):'—';
  }
  const d=sums[2]-sums[1], cell=row.insertCell();
  cell.textContent=sums[2]==null?'—':d>0?'+'+d:String(d);
  if(d)cell.className=(d>0)!==(col==='20_lost')?'up':'down';
 }
}
$('play').onclick=()=>{if(running)return stop();if(tick>=395)tick=0;running=true;$('play').textContent='Pause';draw();
 timer=setInterval(()=>{if(tracks.some(v=>v.seeking||v.readyState<2))return;
 tick=Math.min(395,tick+5);draw();if(tick>=395)stop()},250)};
$('start').onclick=()=>jump(0);
$('seek').oninput=e=>jump(Math.round(+e.target.value*20));
['model','config','scene'].forEach(k=>$(k).onchange=change);
$('subset').onchange=score;
document.querySelectorAll('#metrics button').forEach(b=>b.onclick=()=>{
 col=b.dataset.col;
 document.querySelectorAll('#metrics button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 if(col==='20_lost'&&$('subset').value==='B') $('subset').value='C';
 score();
});
change();
$('ivory').onclick=()=>{$('model').value='X';$('config').value='2';$('scene').value='C2';change();jump(360);$('replay').scrollIntoView()};
