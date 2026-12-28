'use strict';
(()=>{
const $=s=>document.getElementById(s);
const d=JSON.parse($('study').textContent),master=$('clock'),videos=[$('oldFilm'),$('newFilm')],ids=['old','new'];
const cases=Object.keys(d.scenes), labels=['Original timing','Revised timing','VLA + tracker','VLA + tracker + Astra','Direct Astra + tracker'];
const events={close_requested:'Closed the fingers',two_pads:'Began test lift',verified:'Grip check passed',no_pinch:'No secure pinch',probe_failed:'Test lift failed',lost_grip:'Hold failed in transit',lost_lowering:'Hold failed setting down',retry_limit:'Retry limit reached',rescan:'Reopened and searched',target_found:'Located the object',no_target:'No target found',place_requested:'Started lowering',release:'Opened over the table'};
let model='P',stage=4,scene='B2',tick=281,deadline=20,run=null,frameNo=-1;
const key=()=> (stage===4?'A':model+stage)+'-'+scene;
const current=which=>d[which].clips[key()];
const secs=x=>(x/20).toFixed(2)+' s';
const eventTime=e=>e.step-1;
function options(el,values){for(const [v,t] of values)el.add(new Option(t,v))}
options($('case'),cases.map(k=>[k,k+' · '+d.scenes[k]]));
options($('variant'),labels.map((s,i)=>[String(i),s]));
$('models').innerHTML=['N','P','X','A'].map(k=>'<button data-model="'+k+'">'+(k==='A'?'Direct Astra':d.models[k])+'</button>').join('');
function freeze(){
 if(run!==null)clearInterval(run);
 run=null;$('play').textContent='Play';
}
function mark(){
 const k=key();
 document.querySelectorAll('[data-model]').forEach(x=>x.setAttribute('aria-pressed',String((stage===4?'A':model)===x.dataset.model)));
 document.querySelectorAll('tr[data-code]').forEach(x=>x.classList.toggle('selected',x.dataset.code===k.split('-')[0]));
 $('variant').value=String(stage);$('case').value=scene;
 $('ref').textContent=k;
 $('film').href=d.hub+'/blob/main/grip/results/'+model+'.mp4';
 $('film').textContent='Watch all five · '+d.models[model]+' ↗';
 $('context').textContent=stage===4?'Direct Astra uses the same recorded runs in every model view. Astra chose waypoints and grip requests. The local controller handled alignment and, in Phase 1, grip checks and retries.':
 (stage<2?'This is an unchanged control. There are no grip checks, retries or Astra commands on either side. Each video comes from a fresh run.':
 'Both sides used '+d.models[model]+(stage===3?' with live Astra supervision.':' without Astra.')+' Only Phase 1 adds grip verification, recovery and guarded transport. The clocks kept running during planning.');
}
function result(row){
 return row.s20_clean?'Clean delivery':row.s20_placed?'Unclean placement':row.s20_dropped?'Dropped':row.s20_stable_lift?'Level lift only':row.s20_lifted?'Lift only':row.s20_grasped?'Contact only':'No pickup';
}
function commands(){
 $('plans').hidden=stage<3;
 for(const id of ids){
  const el=$(id+'Plans');el.replaceChildren();
  const data=d[id].decisions[key()]||[];
  if(!data.length){el.textContent='No applied command recorded.';continue}
  for(const a of data){
   const btn=document.createElement('button');
   btn.textContent='Jump to input · '+a.used.toFixed(2)+' s';
   btn.onclick=()=>{freeze();move(a.tick);$('replay').scrollIntoView()};
   el.append(btn);
   const details=document.createElement('small');
   details.textContent='   Frame at '+secs(a.seen)+(a.response?' · New plan at '+a.response.toFixed(2)+' s':'');
   el.append(details);
   const c=a.cmd;
   if(Array.isArray(c)){
    const block=document.createElement('pre');
    block.textContent=' seconds   x mm   y mm   z mm    fingers\n'+c.map(r=>
     (r[0]/20).toFixed(2).padStart(8)+'  '+r.slice(1,4).map(n=>String(Math.round(n)).padStart(5)).join('  ')+'    '+r[7]).join('\n');
    el.append(block);
   }else{
    const txt=document.createElement('p');
    txt.textContent=c.instruction+' · '+c.grip.toLowerCase()+' · '+c.pace+'× pace';
    el.append(txt);
   }
  }
  if(stage===4)el.append('Positions are targets. Durations are per segment. The CSV also includes wrist angles.');
 }
}
function listEvents(){
 const now=current('new').row,prev=current('old').row;
 const q=d.events[key()]||[];
 let items=q.filter(e=>events[e.event]&&e.event!=='target_found').map(e=>[eventTime(e),e.event==='close_requested'?(e.attempt===1?'Started closing':'Retry '+(e.attempt-1)+' · closed again'):events[e.event]]);
 if(!items.length){
  for(const [a,b] of [['first_executed_close','First close request sent'],['first_grasp','Two fingers touched'],['first_lift','Object lifted'],['first_stable','Level for 0.25 s']])if(now[a])items.push([now[a],b]);
 }
 items.unshift([0,'Starting view']);
 items.push([now.steps,'End · '+result(now).toLowerCase()]);
 const n=q.filter(e=>e.event==='retry_started').length;
 const verified=q.filter(e=>e.event==='verified').length;
 const prevTime=(prev.max_stable_steps/20).toFixed(2),nowTime=(now.max_stable_steps/20).toFixed(2);
 let reason='Longest level hold went from '+prevTime+' s to '+nowTime+' s. ';
 if(stage>1)reason+=(n?n+' repeat '+(n>1?'closures':'closure')+'. ':'No repeat closure. ')+verified+' grip '+(verified===1?'check passed.':'checks passed.');
 else reason+='This row measures repeatability.';
 if(key()==='A-B2')reason='The first two grip tests failed. On the third try the bottle passed, then slipped 0.40 s later. The hand moved 2.63 mm sideways. The bottle moved 24.82 mm.';
 if(key()==='A-B1')reason='The bottle passed at 6.95 s. Astra’s plan took it to the blue table. The hand opened at 12.20 s, just after the first deadline.';
 if(key()==='A-C2')reason='Last time this cup arrived cleanly. Here it passed the test twice and slipped both times. A final attempt ran out of time.';
 $('explain').textContent=reason;
 $('jumps').innerHTML=items.map(([x,y])=>'<button data-time="'+x+'"><span>'+secs(x)+'</span>'+y+'</button>').join('');
 $('jumps').scrollTop=0;
}
function paint(i){
 const v=videos[i],c=$(ids[i]+'Image');
 if(v.seeking||v.readyState<2||Math.abs(v.currentTime-frameNo/4)>.04)return;
 c.getContext('2d').drawImage(v,8+272*stage,96,256,256,0,0,256,256);
 c.dataset.frame=String(frameNo);
}
function move(newTick,force=false){
 tick=Math.max(0,Math.min(400,Math.round(newTick)));master.value=tick;
 $('time').textContent=secs(tick)+' / 20 s';
 master.setAttribute('aria-valuetext',secs(tick));
 const f=80*cases.indexOf(scene)+Math.min(79,Math.floor(tick/5));
 const seek=force||f!==frameNo;frameNo=f;
 ids.forEach((id,i)=>{
   const v=videos[i],clip=current(id),r=clip.row;
   const j=Math.min(tick,r.steps)-1;
   const a=j>=0?clip.values[j]:[0,0,0,0,0,0,0,0,0,0];
   const final=tick>=r.steps;
   const height=j<0?'—':a[9]+' mm';
   $(id+'Result').textContent='Final · '+result(r);
   $(id+'Result').className=r.s20_clean?'ok':'';
   $(id+'Data').innerHTML='Base <b>'+height+'</b> · Tilt <b>'+a[3]+'°</b><span> · Fingers <b>'+a[4]+'/2</b></span><br>Level streak <b>'+secs(a[5])+'</b>'+(scene[0]==='C'?' · Lost <b>'+a[2]+'/28</b>':'')+'<span> · '+(final?'Ended':(stage>=3?'Astra inputs <b>'+a[6]+'</b>':(a[1]?'Closing':'Open')))+'</span>';
   if(seek&&v.readyState>=1){if(Math.abs(v.currentTime-f/4)>.01)v.currentTime=f/4;else paint(i)}
 });
 const btns=Array.from($('jumps').children);
 const last=btns.filter(b=>Number(b.dataset.time)<=tick).at(-1);
 for(const b of btns)b.classList.toggle('on',b===last);
 if(last&&last!==$('jumps').lastActive){
  const box=$('jumps'),y=last.getBoundingClientRect().top-box.getBoundingClientRect().top;
  if(y<0||y+last.offsetHeight>box.clientHeight)box.scrollTop+=y-box.clientHeight/2+last.offsetHeight/2;
  box.lastActive=last;
 }
 if(tick>=400)freeze();
}
function load(reset=true){
 freeze();mark();listEvents();commands();
 $('messages').hidden=true;
 videos.forEach((v,i)=>{
   if(v.dataset.model===model)return;
   v.dataset.model=model;
   const canvas=$(ids[i]+'Image');canvas.getContext('2d').clearRect(0,0,256,256);canvas.dataset.frame='';
   v.onloadedmetadata=()=>{v.currentTime=frameNo/4};
   v.onloadeddata=v.onseeked=()=>paint(i);
   v.onerror=()=>{$('messages').textContent='Video unavailable. Open the offline copy or use the five-camera film link below. All scores remain available.';$('messages').hidden=false};
   v.src=d.video[ids[i]][model];v.load();
 });
 move(reset?0:tick,true);
}
function start(){
 if(tick>=400)move(0);
 if(run!==null)clearInterval(run);
 $('play').textContent='Pause';
 run=setInterval(()=>move(tick+1),50/Number($('rate').value));
}
function pairs(){
 const fld='s'+deadline+'_'+$('outcome').value;
 const names=['Original timing','Revised timing','Tracker','Tracker + Astra','Direct + tracker'];
 $('pairDeadline').textContent='By '+deadline+' seconds';
 $('pairs').querySelector('tbody').innerHTML=d.groups.filter(r=>r.controller==='A'||/^[PNX][0-3]$/.test(r.controller)).map(r=>{
  const id=r.controller,n=id==='A'?4:Number(id[1]),m=n===4?'Astra':d.models[id[0]];
  const choices=cases.map(k=>{
   const target=id+'-'+k;
   const a=d.old.clips[target].row[fld],b=d.new.clips[target].row[fld];
   const word=a?(b?'Both':'Lost'):(b?'Gained':'Neither');
   const label=m+', '+names[n]+', '+d.scenes[k]+', '+word;
   return '<td><button data-row="'+id+'" data-scene="'+k+'" aria-label="'+label+'" class="'+word.toLowerCase()+'">'+word+'</button></td>';
  }).join('');
  return '<tr class="'+([0,4].includes(n)?'split':'')+'"><td>'+m+'</td><td>'+names[n]+'</td>'+choices+'</tr>';
 }).join('');
}
$('outcome').onchange=pairs;
$('pairs').onclick=e=>{
 const id=e.target.dataset.row;if(!id)return;
 scene=e.target.dataset.scene;
 if(id==='A')stage=4;else{model=id[0];stage=+id[1]}
 const r=current('new').row,a=current('old').row;
 const field={stable_lift:'first_stable',lifted:'first_lift',placed:'steps',clean:'steps'}[$('outcome').value];
 tick=Math.min(deadline*20,r[field]||a[field]||120);
 load(false);$('replay').scrollIntoView();
};
function board(){
 const names=['Original timing','Revised timing','Tracker','Tracker + Astra','Direct + tracker'];
 const rows=d.groups.filter(r=>r.controller==='A'||/^[PNX][0-3]$/.test(r.controller));
 $('board').querySelector('tbody').innerHTML=rows.map(r=>{
   const id=r.controller,n=id==='A'?4:Number(id[1]),m=n===4?'Astra':d.models[id[0]];
   const pair=f=>{
     const a=r['before'+deadline+'_'+f], b=r['now'+deadline+'_'+f];
     const cls=a===b?'':(b>a)!==(f==='lost')?'up':'down';
     return '<td>'+a+' <span>→</span> <b class="'+cls+'">'+b+'</b></td>';
   };
   return '<tr data-code="'+id+'" class="'+([0,4].includes(n)?'split':'')+'"><td>'+m+'</td><td><button data-setup="'+id+'" aria-label="Replay '+m+' '+names[n]+'">'+names[n]+'</button></td>'+['grasped','lifted','stable_lift','placed','clean','lost'].map(pair).join('')+'</tr>';
 }).join('');
 document.querySelectorAll('[data-sec]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.sec===deadline)));
 pairs();mark();
}
$('models').onclick=e=>{const k=e.target.dataset.model;if(k){if(k==='A')stage=4;else{if(stage===4)stage=3;model=k}load(false)}};
$('case').onchange=e=>{scene=e.target.value;load()};
$('variant').onchange=e=>{stage=+e.target.value;load(false)};
$('jumps').onclick=e=>{const b=e.target.closest('button');if(b){freeze();move(+b.dataset.time)}};
$('play').onclick=()=>run===null?start():freeze();
$('restart').onclick=()=>{freeze();move(0)};
$('rate').onchange=()=>{if(run!==null)start()};
master.oninput=()=>{freeze();move(+master.value)};
$('deadlines').onclick=e=>{if(e.target.dataset.sec){deadline=+e.target.dataset.sec;board()}};
$('board').onclick=e=>{const id=e.target.dataset.setup;if(!id)return;if(id==='A')stage=4;else{model=id[0];stage=+id[1]}load();$('replay').scrollIntoView()};
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{stage=4;scene=b.dataset.jump.split('-')[1];tick={B1:209,B2:281,C2:337}[scene];load(false);$('replay').scrollIntoView()});
board();load(false);
})();
