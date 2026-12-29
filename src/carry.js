'use strict';
const $=id=>document.getElementById(id), D=JSON.parse($('data').textContent);
const tracks=[0,1,2,3].map(i=>{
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
const meanings={
 untouched:'Extra check after verified release. No further contact between either finger and the object during the recorded trial. Very late contact after the trial ends is unknown.',
 arrived:'The hand reached the safe landing zone at least once while the local controller was carrying.',
 s12_clean:'Primary score. Lift, set down upright on blue, release and settle for half a second by 12 s. No drop, tilt above 45° or spilled bead at any point.',
 s20_clean:'Same clean-transfer test at the extended 20-second deadline. Includes all early successes.',
 controlled20:'Extra check for local controllers. Clean by 20 seconds, with deliberate lowering, opening and three samples of confirmed finger clearance. A lucky landing after losing grip does not pass.',
 s20_placed:'After a lift, the object is upright on the blue table and clear of the hand for ten settled ticks. Earlier spills or tipping are allowed.',
 s20_lifted:'Two fingers touched and the object base later rose more than 25 mm while at least one finger touched.',
 level_2s:'Both fingers held the object above 25 mm with less than 15° of tilt for two seconds after the lift check. Only local controllers run this check.',
 s20_lost:'Coffee beads lost by 20 seconds, out of 28 per cup. Lower is better. A cup that never moved can lose zero.'};
const laws=['4.fixed','5.fixed','4.adaptive','5.adaptive'];
let col='s20_clean',tick=240,running=false,timer,selected='',videoModel='',id='';
const crop=()=>selected==='A'?4:Number(selected[1]);
function paint(i){
  const v=tracks[i];
  if(v.readyState>=2)$('c'+i).getContext('2d').drawImage(v,8+272*crop(),96,256,256,0,0,256,256);
}
function position(v){
  if(v.readyState>=1)v.currentTime=20*scenes.indexOf($('scene').value)+Math.min(79,Math.round(tick/5))/4+.015;
}
const nice={align_z:'Aligning height',close:'Closing',test_lift:'Testing the lift',still:'Holding still',slip_brake:'Braking for slip',transport:'Carrying',release:'Opening fingers',withdraw:'Withdrawing',lower:'Lowering',follow:'Tracking the target',fine_align:'Centering',safe_stop:'Recovery stopped',confirm:'Checking contact',idle:'Waiting for motion',off:'VLA control',unseen:'Looking for target'};
const control=()=>crop()<2;
function clip(i){return D.clips[id+'.'+(control()?laws[i].slice(0,2)+'control':laws[i])]}
function draw(){
 $('seek').value=tick/20;
 $('time').textContent=(tick/20).toFixed(2)+' s';
 tracks.forEach((v,i)=>{
   if(i>=2&&control())return;
   position(v);paint(i);
   const data=clip(i),r=data.row;
   const [height,tilt,beads,stable,count,mode,force,gap,fingers,inzone,extra,open]=data.samples[Math.round(tick/5)];
   $('s'+i).textContent=!tick?'Start':tick>=r.s20_steps?'Trial ended':nice[mode]||mode.replaceAll('_',' ');
   const labels=[height+' mm high',tilt+'° tilt',fingers+'/2 fingers'];
   if(id.at(-2)==='C')labels.push(beads+' lost');
   if(force!=null)labels.push(force<0?'Opening':force+' N');
   if(gap!=null)labels.push(gap+' mm to goal');
   if(extra)labels.push('Open held');
   if(stable)labels.push(stable+' settled');
   $('f'+i).textContent=labels.join(innerWidth<701?'\n':' · ');
   $('r'+i).className=r.s20_clean&&(control()||r.controlled20)?'win':'';
   $('r'+i).textContent=r.s20_clean?(control()?'Clean':r.untouched?'Clean · no retouch':r.controlled20?'Clean · touched again':r.s20_stage)+' · '+r.clean_s.toFixed(2)+' s':r.s20_stage;
 });
 const choice=clip(Number($('law').value));
 const last=choice.decisions.filter(x=>x.used<tick).at(-1);
 $('decision').hidden=crop()<3;
 if(last){
   const cmd=last.command;
   $('decision').textContent='Astra at '+last.received_s.toFixed(2)+' s · '+(Array.isArray(cmd)?cmd.length+' timed hand poses ending with '+cmd.at(-1).at(-1)+' fingers.':'“'+cmd.instruction+'” · '+cmd.grip+' · '+Math.round(cmd.pace*100)+'% pace');
 }else $('decision').textContent='No Astra command applied yet.';
}
function stop(){clearInterval(timer);running=false;$('play').textContent='Play'}
function jump(k){stop();tick=k;draw()}
function change(){
 stop();
 if($('model').value==='A')$('model').value=videoModel||'P';
 selected=$('config').value==='4'?'A':$('model').value+$('config').value;
 $('model').disabled=selected==='A';
 id=selected+'-'+$('scene').value;
 $('role').textContent=selected==='A'?'Astra sends hand poses directly to the controller.':control()?'A single rerun. This setup has no grip controller.':'Same start images in both phases. Compare each grip across phases.';
 for(const i of [0,1])$('title'+i).textContent=control()?'Control':'Fixed grip';
 for(const i of [2,3])$('c'+i).closest('article').hidden=control();
 if(control())$('law').value='1';
 $('c2').closest('.panels').classList.toggle('two',control());
 $('law').closest('.bar').hidden=control();
 if(videoModel!==$('model').value){
   videoModel=$('model').value;
   tracks.forEach((v,i)=>{v.src=D.media[i][videoModel];v.load()});
 }
 if(selected==='A')$('model').value='A';
 const box=$('moments');box.replaceChildren();
 const names={descent_stall:'Slowed',patch_settled:'Grip stable',verified:'Lift check',slip_warning:'Slip',hold_passed:'Hold',lost_grip:'Lost grip',zone_entered:'In zone',place_requested:'Lower',release:'Open',clearance_verified:'Clear',retry_started:'Retry',window_used:'Grace'};
 const seen=new Set();
 for(const {event:ev,step:k} of clip(Number($('law').value)).events){
   if(!names[ev]||seen.has(ev))continue;
   seen.add(ev);
   const b=document.createElement('button');b.textContent=names[ev]+' · '+((k-1)/20).toFixed(2)+' s';
   b.onclick=()=>jump(Math.min(400,5*Math.ceil(k/5)));box.append(b);
 }
 if(!box.childElementCount)box.textContent='No local grip events in this run.';
 draw();score();
}
function score(){
 const subset=$('subset').value;
 const body=$('scores');body.replaceChildren();
 $('definition').textContent=meanings[col];
 function add(codes,name){
  const examples=scenes.filter(s=>s.startsWith(col==='s20_lost'?'C':subset));
  const ids=codes.flatMap(c=>examples.map(s=>c+'-'+s));
  const shared=['0','1'].includes(codes[0][1]), c=codes[0];
  const row=body.insertRow();
  if(name){
   row.className='summary';
   row.insertCell().textContent='All tracked';
   row.insertCell().textContent=name;
  }else{
   if(c===selected)row.className='selected';
   row.insertCell().textContent=policies[c[0]];
   const button=document.createElement('button');button.textContent=setups[c==='A'?4:Number(c[1])]+' ↗';
   button.onclick=()=>{
    if(c!=='A')$('model').value=c[0];
    $('config').value=c==='A'?'4':c[1];
    if(!examples.includes($('scene').value))$('scene').value=examples[0];
    change();$('replay').scrollIntoView();
   };row.insertCell().append(button);
  }
  const sums=[];
  for(const law of shared?['4.control','5.control']:laws){
    const n=ids.length;
    const val=shared&&['level_2s','controlled20','untouched','arrived'].includes(col)?null:ids.reduce((z,k)=>z+D.clips[k+'.'+law].row[col],0);
    sums.push(val);
    let cell=row.insertCell();
    if(shared&&law==='5.control'){const filler=row.insertCell();filler.colSpan=2;filler.textContent='No grip setting'}
    cell.textContent=val==null?'—':val+' / '+(col==='s20_lost'?28*n:n);
  }
  const d=shared?sums[1]-sums[0]:sums[1]+sums[3]-sums[0]-sums[2],cell=row.insertCell();
  cell.textContent=sums[0]==null?'—':d>0?'+'+d:String(d);
  if(d)cell.className=(d>0)!==(col==='s20_lost')?'up':'down';
 }
 add(order.filter(c=>c==='A'||'23'.includes(c[1])),'Local controller');
 order.forEach(c=>add([c]));
}
$('play').onclick=()=>{if(running)return stop();if(tick>=400)tick=0;running=true;$('play').textContent='Pause';draw();
 timer=setInterval(()=>{if(tracks.some((v,i)=>!(i>=2&&control())&&(v.seeking||v.readyState<2)))return;
 tick=Math.min(400,tick+5);draw();if(tick>=400)stop()},250)};
$('start').onclick=()=>jump(0);
$('seek').oninput=e=>jump(Math.round(+e.target.value*20));
for(const id of ['scene','model','config','law'])$(id).onchange=change;
$('subset').onchange=()=>{if(col==='s20_lost'&&$('subset').value!=='C')$('subset').value='C';score()};
document.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>{
 col=b.dataset.col;
 document.querySelectorAll('[data-col]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 if(col==='s20_lost')$('subset').value='C';
 score();
});
$('model').value=D.start[0]==='A'?'P':D.start[0];$('config').value=D.start[0]==='A'?'4':D.start[1];
$('scene').value=D.start.slice(-2);$('law').value=D.focus; tick=D.at;
change();
