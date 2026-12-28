(()=>{
'use strict';
const root=document.getElementById('tracking');
if(!root)return;
const el=id=>root.querySelector('#tr'+id), log=JSON.parse(el('Log').textContent);
const vid=el('Video'), select=el('Case'), range=el('Pos'), play=el('Play'), rate=el('Rate');
const labels=['Original timing','Timing fix','Timing + tracker','Tracker + Astra','Direct Astra + tracker'];
const scenes=Object.keys(log.scenes);
let model='P', scene='C1', tick=0, loaded='', columns=[], playing=false, timer, ready=false, codeList;
const add=(tag,cls,t)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(t!=null)x.textContent=t;return x};
for(const [id,label] of Object.entries(log.scenes))select.add(new Option(label,id));
select.value=scene;
function settings(group,attr,x){
 el(group).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===String(x)));
}
function scores(cut){
 settings('Limits','limit',cut);
 root.dataset.cut=String(cut);
 for(const td of root.querySelectorAll('[data-sec12]'))td.textContent=td.dataset['sec'+cut];
 el('Key').textContent='Each count is out of six attempts. The first five measures use '+cut+' seconds. Clean deliveries are shown at both deadlines. The direct Astra row is shared. On a small screen, scroll sideways for more columns.';
}
for(const b of el('Limits').querySelectorAll('button'))b.onclick=()=>scores(b.dataset.limit);
scores('12');
let previousCut;
window.addEventListener('beforeprint',()=>{previousCut=root.dataset.cut;scores('20')});
window.addEventListener('afterprint',()=>scores(previousCut||'12'));
const base=()=>scenes.indexOf(scene)*20;
function eventTime(row){
 if(row.first_executed_close!=null)return ['First close',row.first_executed_close];
 if(row.first_requested_close!=null)return ['Blocked close',row.first_requested_close];
 if(row.entered_120mm!=null)return ['First approach',row.entered_120mm];
 return ['Inspect end',row.steps];
}
function detail(i){
 const box=el('Detail'), c=columns[i],r=c.clip.row;
 box.replaceChildren();
 const msg=add('div',null);
 msg.append(add('b',null,labels[i]+' · '));
 let body='';
 if(r.first_executed_close!=null){
  body='The first close command reached the gripper at step '+r.first_executed_close+' ('+(r.first_executed_close/20).toFixed(2)+' s). The horizontal gap after that step was '+r.first_close_gap_mm.toFixed(1)+' mm.';
  if(r.first_requested_close&&r.first_requested_close<r.first_executed_close)body+=' The first request came '+((r.first_executed_close-r.first_requested_close)/20).toFixed(2)+' s earlier.';
 }else if(r.first_requested_close)body='The controller held off on closing. The first request came at '+(r.first_requested_close/20).toFixed(2)+' s.';
 else body='The fingers never received a close request.';
 if(r.controller.endsWith('3')&&!r.decisions)body+=' The trial ended without an applied Astra instruction.';
 if(r.controller.endsWith('3')&&r.decisions&&r.first_grasp!=null&&r.first_agent_s>r.first_grasp/20)body+=' Both fingers had already touched the object before Astra’s first command arrived.';
 if(r.airborne_loss_step)body+=' At '+(r.airborne_loss_step/20).toFixed(2)+' s the object was still above the table when contact was lost despite a close command.';
 if(c.key==='P2-C1')body+=' Two-finger contact returned at 12.90 s. This cup reached the goal on a recovery.';
 msg.append(document.createTextNode(body));
 box.append(msg);
 const lines=add('div','trLines');
 for(const [label,cls,check] of [
  ['Close requested','asked',v=>v[11]],['Close sent','sent',v=>v[1]],['Both touching','touch',v=>v[4]===2],['Tilt over 45°','tilt',v=>v[12]]
 ]){
   const line=add('div','trLine');
   const axis=add('div','trAxis '+cls);
   axis.setAttribute('aria-hidden','true');
   const values=c.clip.values;
   let first=-1;
   for(let t=0;t<=values.length;t++){
     if(t<values.length&&check(values[t])){if(first===-1)first=t}
     else if(first>=0){
      const strip=add('i');strip.style.left=first/4+'%';strip.style.width=(t-first)/4+'%';axis.append(strip);first=-1;
     }
   }
   if(values.length<400){
    const over=add('span');over.style.left=values.length/4+'%';axis.append(over);
   }
   for(const cmd of log.decisions[c.key]||[]){
     const mark=add('span','trSignal');mark.style.left=Math.min(100,5*cmd.start)+'%';axis.append(mark);
   }
   axis.append(add('b'));line.append(add('div',null,label),axis);lines.append(line);
 }
 box.append(lines);
 const hasAgent=(log.decisions[c.key]||[]).length;
 box.append(add('div','trAxisNote','0 to 20 seconds. The dark line follows the replay.'+(hasAgent?' Purple marks show when Astra’s commands took effect.':'')));
 const jump=(word,t)=>{const b=add('button',null,word+' · '+(t/20).toFixed(2)+' s');b.type='button';b.onclick=()=>seek(t);box.append(b)};
 if(r.first_agent_s!=null)jump('Astra',Math.ceil(r.first_agent_s*20));
 for(const [label,key] of [['Request','first_requested_close'],['Close','first_executed_close'],['Contact','first_grasp'],['Lift','first_lift'],['Level','first_stable'],['Lost contact','airborne_loss_step']])if(r[key])jump(label,r[key]);
 if(c.key==='P2-C1')jump('Contact again',258);
 jump('End',r.steps);
 for(const cmd of log.decisions[c.key]||[]){
  const txt=add('p',null);
  txt.append(add('b',null,cmd.start.toFixed(2)+' s   '));
  txt.append(document.createTextNode(cmd.words));
  box.append(txt);
 }
}
function rebuild(){
 settings('Models','m',model);el('Detail').replaceChildren();
 el('Cols').replaceChildren();
 codeList=[model+'0',model+'1',model+'2',model+'3','A'];
 columns=codeList.map((key,i)=>{
  key+='-'+scene;
  const clip=log.clips[key],row=clip.row,card=add('div','trCard');
  const canvas=add('canvas');canvas.width=canvas.height=256;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',labels[i]+' · '+log.scenes[scene]);
  const res=add('div','trResult'), metrics=add('div','trReading'),btn=add('button');
  const [label,t]=eventTime(row);
  btn.textContent=label+' '+(t/20).toFixed(2)+' s ↗';btn.type='button';
  btn.onclick=()=>{detail(i);seek(t)};
  card.append(add('small',null,(i===4?'A   /   No VLA':'0'+(i+1)+'   /   '+log.models[model])),add('h4',null,labels[i]),canvas,res,metrics,btn);
  el('Cols').append(card);
  return {clip,key,canvas,res,metrics};
 });
 const agent=columns[3].clip.row;
 const hint=agent.decisions?'Astra’s first instruction reached setup 4 at '+log.decisions[columns[3].key][0].start.toFixed(2)+' s.':'Setup 4 ran without an applied Astra command. The clock kept moving.';
 const note=model==='P'&&scene==='C1'?'Both tracked hands lose the cup at 4.10 s. Only setup 3 grasps it again, at 12.90 s. ':hint+' ';
 el('Note').textContent=note+'Choose a time below a camera to inspect commands and events.'+(innerWidth<=990?' Swipe to see all five.':'');
}
const modeWords={idle:'Waiting for plan',off:'VLA in control',outside:'Approaching',center:'Centering',align_z:'Setting grip height',follow:'Following object',close:'Closing fingers',settle:'Steadying grip',handoff:'Returning control',steady:'Steadying wrist',released:'After release',unseen:'Target obscured',override_open:'Opening on request'};
function update(n){
 tick=Math.min(400,Math.max(0,Math.round(n)));
 el('Detail').style.setProperty('--elapsed',tick/4+'%');
 el('Time').textContent=(tick/20).toFixed(2)+' s';
 range.value=tick;range.setAttribute('aria-valuetext',(tick/20).toFixed(2)+' seconds');
 for(const c of columns){
  const {row,values,modes}=c.clip;
  const i=Math.max(0,Math.min(tick,values.length)-1);
  const [gap,closed,lost,tilt,contacts,held,decisions,edited,sample,z,settled,requested]=values[i];
  const over=tick>=row.steps;
  let stage=modeWords[modes[i]]||'Following plan';
  if(!tick)stage='Starting view';
  else if(over)stage=row.s20_clean?'Clean delivery':row.s20_dropped?'Dropped':row.s20_placed?'Placed with loss or tilt':row.s20_stable_lift?'Level lift only':row.s20_lifted?'Lift only':row.s20_grasped?'Contact only':'No grasp';
  else if(settled>0)stage='Settling '+settled+' / 10';
  else if(held>=5)stage='Holding level';
  else if(contacts===2&&z>25)stage='Lifting';
  else if(modes[i]==='off'&&sample<0)stage='Waiting for plan';
  const status=tick===0?'Ready':over?'Ended · '+(row.steps/20).toFixed(2)+' s':(closed?'Close':requested?'Close delayed':'Open')+(edited?' · adjusted':'');
  c.res.innerHTML='<em>'+status+'</em><b class="'+(over&&row.s20_clean?'trGood':'')+'">'+stage+'</b>';
  c.metrics.innerHTML='Gap <b>'+gap+' mm</b> · '+tilt+'°<br>Fingers <b>'+(tick?contacts:0)+'/2</b> · '+(scene[0]==='C'?'Lost '+lost:'Base '+z+' mm')+'<br>'+(row.controller.endsWith('3')||row.controller==='A'?'Astra plans <b>'+(tick?decisions:0)+'</b>':'No Astra');
 }
}
let lastDraw=-1;
function paint(force=false){
 if(vid.readyState<2||vid.seeking||vid.videoWidth!==1360)return;
 const frame=Math.floor((vid.currentTime+.00001)*4);
 if(!force&&frame===lastDraw)return;
 if(vid.currentTime<base()-.001||vid.currentTime>=base()+20)return;
 lastDraw=frame;
 columns.forEach((c,j)=>c.canvas.getContext('2d').drawImage(vid,8+272*j,96,256,256,0,0,256,256));
}
function halt(){
 playing=false;play.textContent='Play';vid.pause();cancelAnimationFrame(timer);
}
function position(){
 if(!ready)return;
 const time=base()+Math.min(19.75,tick/20);
 if(Math.abs(time-vid.currentTime)>.0001)vid.currentTime=time;
 else paint(true);
}
function seek(t){
 halt();update(t);position();
}
function run(){
 if(!playing)return;
 const s=vid.currentTime-base();
 if(s>=19.998||vid.ended){seek(400);return}
 if(!vid.seeking&&s>=0){
  const t=Math.floor(s*20+1e-5);if(t!==tick)update(t); paint();
 }
 timer=requestAnimationFrame(run);
}
function load(){
 if(loaded===model)return;
 halt();loaded=model;ready=false;play.disabled=true;lastDraw=-1;
 vid.src=el('Movie'+model).textContent.trim();
 vid.load();
}
vid.addEventListener('loadedmetadata',()=>{ready=true;play.disabled=false;position()});
for(const event of ['seeked','loadeddata','canplay'])vid.addEventListener(event,()=>paint(true));
vid.addEventListener('error',()=>{el('Note').textContent='The camera file could not open. The scores and scrubber still show the measured movement.'});
function change(){
 halt();rebuild();update(0);lastDraw=-1;load();position();
}
for(const b of el('Models').querySelectorAll('button'))b.onclick=()=>{model=b.dataset.m;change()};
select.onchange=()=>{scene=select.value;change()};
range.oninput=()=>seek(Number(range.value));
el('Rewind').onclick=()=>seek(0);
rate.onchange=()=>vid.playbackRate=Number(rate.value);
play.onclick=async()=>{
 if(playing){halt();return}
 if(!ready){load();return}
 if(tick>=399)seek(0);
 vid.muted=true;vid.playbackRate=Number(rate.value);playing=true;play.textContent='Pause';
 try{await vid.play();run()}catch(err){halt()}
};
rebuild();update(0);play.disabled=true;
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){load();observer.disconnect()}},{rootMargin:'600px'});
 observer.observe(root);
}else load();
})();
