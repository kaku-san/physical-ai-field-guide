'use strict';
(()=>{
const $=s=>document.getElementById(s);
const d=JSON.parse($('study').textContent),master=$('clock'),videos=[$('oldFilm'),$('newFilm')],ids=['old','new'];
const cases=Object.keys(d.scenes), labels=['Original timing','Revised timing','VLA + tracker','VLA + tracker + Astra','Direct Astra + tracker'];
const events={hold_passed:'Two-second hold passed',speed_stage:'Speed limit changed',slip_warning:'Slip warning',signal_clear:'Signals clear',close_requested:'Closed the fingers',two_pads:'Began test lift',verified:'Grip check passed',no_pinch:'No secure pinch',probe_failed:'Test lift failed',lost_grip:'Lost the grip',lost_lowering:'Hold failed setting down',retry_limit:'Retry limit reached',rescan:'Reopened and searched',target_found:'Located the object',no_target:'No target found',place_requested:'Started lowering',release:'Opened over the table'};
let model='P',stage=4,scene='B1',tick=186,deadline=12,run=null,frameNo=-1;
const key=()=> (stage===4?'A':model+stage)+'-'+scene;
const current=which=>d[which].clips[key()];
const secs=x=>(x/20).toFixed(2)+' s';
const eventTime=e=>e.step-1;
function options(el,values){for(const [v,t] of values)el.add(new Option(t,v))}
options($('case'),cases.map(k=>[k,k+' · '+d.scenes[k]]));
options($('variant'),labels.map((s,i)=>[String(i),s]));
$('models').innerHTML=['N','P','X','A'].map(k=>'<button data-model="'+k+'">'+(k==='A'?'Direct Astra':d.models[k])+'</button>').join('');
let axis='speed';
const shown=which=>axis==='speed'?d.profiles[key()][which]:current(which).values.map(a=>a[axis==='tilt'?3:9]);
function draw(){
 const sets=ids.map(shown),max=Math.max(50,Math.ceil(Math.max(...sets.flat())/50)*50),min=axis==='speed'?0:Math.min(0,Math.floor(Math.min(...sets.flat())/50)*50);
 const y=v=>95-(v-min)/(max-min)*90;
 const line=(p,q,r,t,stroke,wide=1)=>'<line x1="'+p+'" x2="'+q+'" y1="'+r+'" y2="'+t+'" stroke="'+stroke+'" stroke-width="'+wide+'" vector-effect="non-scaling-stroke"/>';
 const svg=$('lines');
 svg.setAttribute('viewBox','0 0 800 100');svg.setAttribute('preserveAspectRatio','none');
 let src=line(0,800,y(0),y(0),'#b2c8c1');
 if(axis==='tilt')src+=line(0,800,y(15),y(15),'#788989',1.2);
 const ev=d.events[key()]||[];
 for(const a of ev)if(a.event==='slip_warning')src+=line(eventTime(a)*2,eventTime(a)*2,0,100,'#bb600b',1.8);
 for(let k=0;k<sets.length;k++){
   const vals=sets[k].map((v,i)=>(i+1)*2+','+y(v).toFixed(2)).join(' ');
   src+='<polyline points="'+vals+'" stroke="'+(k?'#006d56':'#467cac')+'" fill="none" '+(k?'':'stroke-dasharray="4 3" ')+'stroke-width="1.8" vector-effect="non-scaling-stroke"/>';
 }
 svg.innerHTML=src;
 $('range').textContent=(axis==='tilt'?'Level below 15° · ':'')+min+' to '+max+(axis==='speed'?' mm/s':axis==='tilt'?'°':' mm');
 svg.setAttribute('aria-label',(axis==='speed'?'Hand speed in mm per second':axis==='tilt'?'Tilt in degrees':'Object height in mm')+' from '+min+' to '+max+' over 20 seconds. Dashed blue is Phase 1. Solid green is Phase 2.');
}
function cursor(){
 $('needle').style.left='calc('+tick/4+'% - 1px)';
 const unit=axis==='speed'?' mm/s':axis==='tilt'?'°':' mm';
 const read=which=>{
    const i=tick-1;
    if(i<0||i>=current(which).row.steps)return '—';
    const v=axis==='speed'?d.profiles[key()][which][i]:current(which).values[i][axis==='tilt'?3:9];
    return v+unit;
 };
 $('traceKey').innerHTML='<i>① '+read('old')+'</i><strong>② '+read('new')+'</strong>';
 const rec=d.profiles[key()],i=tick-1;
 const labels={slip_brake:'Brake active',still:'Holding position',test_lift:'Testing the grip',lower:'Lowering',release:'Releasing',withdraw:'Backing away',off:'Timing control'};
 const msg=rec.modes[i]==='transport'?'Move limit '+rec.cap[i]+'%':labels[rec.modes[i]];
 $('readingNow').textContent=msg?'Phase 2 · '+msg:(i>=rec.modes.length?'Phase 2 ended':'Select the chart to seek');
}
$('chart').onclick=e=>{const r=$('chart').getBoundingClientRect();freeze();move((e.clientX-r.left)/r.width*400)};
document.querySelectorAll('[data-axis]').forEach(b=>b.onclick=()=>{axis=b.dataset.axis;document.querySelectorAll('[data-axis]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw();cursor()});
function freeze(){
 if(run!==null)clearInterval(run);
 run=null;$('play').textContent='Play';$('widePlay').textContent='Play both';
}
function mark(){
 const k=key();
 document.querySelectorAll('[data-model]').forEach(x=>x.setAttribute('aria-pressed',String((stage===4?'A':model)===x.dataset.model)));
 document.querySelectorAll('tr[data-code]').forEach(x=>x.classList.toggle('selected',x.dataset.code===k.split('-')[0]));
 $('variant').value=String(stage);$('case').value=scene;
 $('ref').textContent=k;
 $('wideTitle').textContent=d.models[model]+' · '+d.scenes[scene]+'. Both rows follow the same clock. The rightmost view repeats direct Astra. On a phone, scroll each row sideways.';
 $('film').href=d.hub+'/blob/main/hold/results/'+model+'.mp4';
 $('film').textContent='Watch all five · '+d.models[model]+' ↗';
 $('context').textContent=stage===4?'Direct Astra uses the same recorded runs in every model view. Astra chose waypoints and grip requests. Both phases checked the grip. Phase 2 added a stationary hold, speed limits and slip detection.':
 (stage<2?'This is an unchanged control. There are no grip checks, retries or Astra commands on either side. Each video comes from a fresh run.':
 'Both sides used '+d.models[model]+(stage===3?' with live Astra supervision.':' without Astra.')+' Both phases verify the lift. Phase 2 adds a stationary hold, speed limits and slip detection. The clocks kept running during planning.');
}
function result(row){
 return row.s20_clean?'Clean delivery':row.s20_placed?'Unclean placement':row.s20_dropped?'Dropped':row.s20_tipped?'Tipped':row.s20_stable_lift?'Level lift only':row.s20_lifted?'Lift only':row.s20_grasped?'Contact only':'No pickup';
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
 let items=q.filter(e=>events[e.event]&&e.event!=='target_found').map(e=>[eventTime(e),e.event==='close_requested'?(e.attempt===1?'Started closing':'Retry '+(e.attempt-1)+' · closed again'):
 e.event==='speed_stage'?'Limit '+Math.round(100*e.cap/.48)+'%':
 e.event==='slip_warning'?'Brake · '+({contact:'lost contact',width:'finger gap',patch:'contact shifted'})[e.cause]:events[e.event]]);
 if(!items.length){
  for(const [a,b] of [['first_executed_close','First close request sent'],['first_grasp','Two fingers touched'],['first_lift','Object lifted'],['first_stable','Level for 0.25 s']])if(now[a])items.push([now[a],b]);
 }
 for(const e of d.episodes.filter(r=>r.trial===key()&&r.phase==='2')){
   const start=Number(e.proof_s);
   if(e.first_failure_s!==''){
     const name=e.first_failure.split('+').map(k=>({finger:'Finger lost contact',tilt:'Tilt hit 15°',height:'Height fell to 25 mm'})[k]).join(' + ');
     items.push([Math.round((start+Number(e.first_failure_s))*20),name]);
   }
   if(e.gap_seen==='1'&&!e.first_failure.includes('finger'))items.push([Math.round((start+Number(e.until_first_gap_s))*20),'Finger lost contact']);
 }
 items.sort((a,b)=>a[0]-b[0]);
 items.unshift([0,'Starting view']);
 items.push([now.steps,'End · '+result(now).toLowerCase()]);
 const n=q.filter(e=>e.event==='retry_started').length;
 const verified=q.filter(e=>e.event==='verified').length;
 const prevTime=(prev.max_stable_steps/20).toFixed(2),nowTime=(now.max_stable_steps/20).toFixed(2);
 let reason='Longest level hold went from '+prevTime+' s to '+nowTime+' s. ';
 if(stage>1)reason+=(n?n+' repeat '+(n>1?'closures':'closure')+'. ':'No repeat closure. ')+verified+' grip '+(verified===1?'check passed.':'checks passed.');
 else reason+='This row measures repeatability.';
 const alerts=d.alerts.filter(x=>x.trial===key());
 const first=alerts[0];
 if(first){
  const ms=first.lead_to_first_gap_ms;
  reason+=ms===''?' A warning occurred without a recorded contact gap.':Number(ms)>0?' First alert came '+Number(ms)+' ms before two-finger contact broke.':' First alert came at or after contact loss.';
 }
 if(key()==='A-B1'){
  reason='The arm reached every speed setting. It opened about 10 cm short of its target, then withdrew with one finger still touching.';
  items.push([231,'Plan asks to open'],[286,'Hand withdraws'],[303,'Bottle tips past 45°']);
  items.sort((a,b)=>a[0]-b[0]);
 }
 if(key()==='X3-C2')reason='The fingers lost contact, then the opening narrowed from 76 to about 7 mm. The cup later stayed level for 3.90 s. The brake stayed active, so the arm never began its carry.';
 if(key()==='A-C0')reason='The fingers spread. The warning came 300 ms before two-finger contact broke. No sideways carry had started.';
 $('explain').textContent=reason;
 $('jumps').innerHTML=items.map(([x,y])=>'<button data-time="'+x+'"><span>'+secs(x)+'</span>'+y+'</button>').join('');
 $('jumps').scrollTop=0;
}
function paint(i){
 const v=videos[i],c=$(ids[i]+'Image');
 if(v.seeking||v.readyState<2||Math.abs(v.currentTime-frameNo/4)>.04)return;
 c.getContext('2d').drawImage(v,8+272*stage,96,256,256,0,0,256,256);
 c.dataset.frame=String(frameNo);
 if($('wide').open){
   const panel=$(ids[i]+'Wide');panel.getContext('2d').drawImage(v,0,0,1360,432);
   panel.dataset.frame=String(frameNo);
 }
}
function move(newTick,force=false){
 tick=Math.max(0,Math.min(400,Math.round(newTick)));master.value=tick;
 $('time').textContent=secs(tick)+' / 20 s';
 $('wideSec').textContent=secs(tick);$('wideTime').value=tick;
 cursor();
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
 freeze();mark();listEvents();commands();draw();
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
 $('play').textContent='Pause';$('widePlay').textContent='Pause both';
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
$('wide').ontoggle=()=>{if($('wide').open){paint(0);paint(1)}};
$('widePlay').onclick=()=>run===null?start():freeze();
$('wideTime').oninput=()=>{freeze();move(+$('wideTime').value)};
master.oninput=()=>{freeze();move(+master.value)};
$('deadlines').onclick=e=>{if(e.target.dataset.sec){deadline=+e.target.dataset.sec;board()}};
$('board').onclick=e=>{const id=e.target.dataset.setup;if(!id)return;if(id==='A')stage=4;else{model=id[0];stage=+id[1]}load();$('replay').scrollIntoView()};
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{const [group,obj]=b.dataset.jump.split('-');stage=group==='A'?4:+group[1];if(stage!==4)model=group[0];scene=obj;tick={B1:189,B2:133,C0:125,C2:249}[scene];load(false);$('replay').scrollIntoView()});
board();load(false);
})();
