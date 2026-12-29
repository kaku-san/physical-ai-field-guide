'use strict';
const $=id=>document.getElementById(id);
const data=JSON.parse($('payload').textContent);
const by=new Map(data.rows.map(r=>[r.scene+r.condition,r]));
const rec=(s,k)=>by.get(s+k);
const names={P:'π0.5-LIBERO',N:'Versal-9B',X:'Versal-16B'};
const columns=['B2','B3','T2','T3'],titles=['Local only','Base','Base + Astra','Tuned','Tuned + Astra'];
const metric={
 strict:['Verified releases','A clean landing with a confirmed release and no later finger contact during the recording.'],
 clean20:['Clean landings','Settled upright on the blue table by 20 seconds without tipping over, dropping or losing any beads.'],
 lift:['Lifts','After both fingers made contact, the object rose more than 25 mm off the table with a finger still touching it.'],
 hold:['Steady holds','The controller confirmed a stable hold after lifting. A later slip can still spoil the transfer.'],
 arrived:['Arrivals','The controller logged entry into the destination area. Releasing the object is a separate step.'],
 clean12:['Early landings','The object met the clean landing test by the 12-second checkpoint.']
};
const modes={off:'Model control',outside:'Approach',idle:'Waiting',follow:'Following',lower:'Lowering',release:'Opening',withdraw:'Withdrawing',transport:'Carrying',still:'Holding',slip_brake:'Braking',confirm:'Checking grip',align_z:'Aligning',test_lift:'Test lift',safe_stop:'Stopped',rescan:'Rescanning',center:'Centering',fine_align:'Aligning'};
let subset='new',model=data.model,focus='T3',scene=data.first,scenes=[],tiles=[],last=-1,raf;
const video=$('film');
function pool(){
 const kind=$('kind').value;
 return data.list.filter(s=>(subset==='all'||rec(s,'L').subset===subset)&&(kind==='both'||kind===rec(s,'L').kind));
}
function updateList(){
 scenes=pool();
 if(!scenes.includes(scene))scene=scenes[0];
 $('scene').replaceChildren(...scenes.map(s=>new Option(s+' · '+data.titles[s],s)));
 $('scene').value=scene;
 for(let b of $('sets').children)b.setAttribute('aria-pressed',b.dataset.v===subset);
 board();load();
}
function ratio(k){
 const q=$('measure').value,n=scenes.filter(s=>+rec(s,k)[q]).length;
 return n+'/'+scenes.length;
}
function difference(left,right,title){
 const field=$('measure').value;
 let wins=0,losses=0,draws=0;
 for (const s of scenes){
  const m=rec(s,right)[field]-rec(s,left)[field];
  if(m>0)wins++;else if(m<0)losses++;else draws++;
 }
 return '<div><strong>'+title+'</strong>'+wins+' gained · '+losses+' lost · '+draws+' unchanged</div>';
}
function board(){
 const q=$('measure').value;
 $('scoreTitle').textContent=metric[q][0];
 $('scoredef').textContent=metric[q][1];
 $('local').textContent='Local only    '+ratio('L');
 $('origin').textContent=subset==='new'?'All trials shown here ran fresh. The new scenes use different shapes, positions, colors and masses with the same moving table.':'The 12 repeat scenes use archived Phase 7 base trials. Their local and tuned trials ran in Phase 8. Some repeats supplied training or validation examples.';
 const tbody=$('board').tBodies[0];tbody.replaceChildren();
 for(let [m,n] of Object.entries(names)){
   const tr=tbody.insertRow();
   const head=document.createElement('th');head.scope='row';head.textContent=n;tr.appendChild(head);
   for (let [j,c] of columns.entries()){
     const k=m+c, td=tr.insertCell(),btn=document.createElement('button');
     btn.className=(m===model&&focus===c)?'pick':'';
     btn.setAttribute('aria-label',n+' '+titles[j+1]+' '+ratio(k)+'. Show this comparison');
     btn.innerHTML='<b>'+ratio(k)+'</b><span class="marks" aria-hidden="true">'+scenes.map(s=>'<span title="'+s+' · '+(+rec(s,k)[q]?'pass':'miss')+'" class="'+(+rec(s,k)[q]?'passed ':'')+(s===scene?'selected':'')+'"></span>').join('')+'</span>';
     btn.onclick=e=>{
       model=m;focus=c;$('family').value=m;
       const mark=[...btn.querySelectorAll('.marks span')].indexOf(e.target);
       if(mark>=0)scene=scenes[mark];
       $('scene').value=scene;board();load();$('replay').scrollIntoView({block:'start'});
     };td.appendChild(btn);
   }
 }
 const v=focus[0],g=focus[1];
 $('pair').innerHTML=difference(model+'B'+g,model+'T'+g,names[model]+' · Tuning '+(g==='3'?'with':'without')+' Astra')+
  difference(model+v+'2',model+v+'3','Adding Astra · '+(v==='T'?'tuned':'base')+' '+names[model]);
}
function pause(){video.pause();cancelAnimationFrame(raf);$('play').textContent='Play'}
function load(){
 pause();last=-1;$('play').disabled=true;$('error').textContent='';
 $('sceneinfo').textContent=scene+' · '+data.titles[scene].split(' · ')[0]+' · '+rec(scene,'L').true_g+' g including contents · '+(rec(scene,'L').subset==='new'?'New scene':'Repeat scene')+'. The mass was hidden from the robot.';
 $('rawfilm').href=data.hf+'/resolve/main/eight/results/'+scene+'.mp4';
 $('views').replaceChildren();$('timeline').tBodies[0].replaceChildren();tiles=[];
 for(const [j,k]of ['L',...columns.map(c=>model+c)].entries()){
  const r=rec(scene,k),b=document.createElement('button'),film=data.player[scene][k];
  const good=+r.strict?'good':'warn';
  b.innerHTML='<span class="label">'+titles[j]+'<small>'+r.run_id+'</small></span><canvas width="224" height="224" aria-label="Simulation camera for '+titles[j]+'"></canvas><span class="end '+good+'">'+r.outcome+'<small></small></span>';
  const row=$('timeline').tBodies[0].insertRow();
  const fmt=x=>x!==''&&x!==null?Number(x).toFixed(2)+' s':'—';
  for(const item of [titles[j],fmt(r.lift_s),fmt(r.opened_s),fmt(r.cleared_s),Number(r.peak_tilt_deg).toFixed(1)+'°',fmt(r.first_decision_s),r.outcome])row.insertCell().textContent=item;
  b.onclick=()=>{focus=j?columns[j-1]:focus;board();select(j)};
  $('views').appendChild(b);
  tiles.push({r,b,film,row,ctx:b.querySelector('canvas').getContext('2d')});
 }
 select(columns.indexOf(focus)+1);
 if(video.dataset.scene!==scene){
   video.dataset.scene=scene;video.src=$('video-'+scene).textContent.trim();video.load();
 }else{video.currentTime=0;draw(true);$('play').disabled=video.readyState<2}
}
let selected=0;
function select(j){
 selected=j;
 tiles.forEach((t,i)=>{t.b.setAttribute('aria-pressed',j===i);t.row.classList.toggle('focus',j===i)});
 const r=tiles[j].r,commands=tiles[j].film.decisions;
 let how=commands.length?'Astra sent '+commands.map(([tick,grip,pace])=>grip.replaceAll('_',' ').toLowerCase()+' at '+Math.round(pace*100)+'% requested speed ('+(tick/20).toFixed(2)+' s)').join(', then ')+'.':(+r.astra?'No live command arrived in time.':j?'No supervisor was assigned.':'The controller used camera tracking and its programmed approach.');
 $('readout').textContent=titles[j]+' · '+r.run_id+'. '+how+' '+(j?'Local control adjusted the arm request on '+Math.round(+r.controller_motion_pct)+'% of ticks. ':'')+(r.kind==='cup'?'Lost '+r.spilled_beads+' of 28 beads. ':'')+(r.touch_again_s?'The hand touched the object again at '+r.touch_again_s+' s.':'');
 draw(true);
}
function draw(force=false){
 if(video.readyState<2||video.seeking||!tiles.length)return;
 const n=Math.min(79,Math.floor(video.currentTime*4+.0001));if(n===last&&!force)return;last=n;
 $('scrub').value=n;$('now').textContent=(n/4).toFixed(2)+' s';
 for(const t of tiles){
   t.ctx.drawImage(video,t.film.x,t.film.y,224,224,0,0,224,224);
   const state=t.film.states[n];
   t.b.querySelector('.end small').textContent=state?(modes[state[0]]||state[0].replaceAll('_',' ')):'Last frame';
 }
 const f=tiles[selected].film,z=f.states[Math.min(n,f.frames-1)];
 $('telemetry').textContent=titles[selected]+'   ·   '+(n>=f.frames?'Last frame   ·   ':'')+z[1]+' fingers touching   ·   '+z[2]+' mm relative to table   ·   '+z[3]+'° tilt   ·   '+z[4]+' beads lost   ·   '+z[5]+' Astra commands';
}
function animate(){draw();if(!video.paused)raf=requestAnimationFrame(animate)}
video.onloadeddata=()=>{$('play').disabled=false;video.playbackRate=+$('rate').value;draw(true)};
video.oncanplay=()=>{$('play').disabled=false;draw(true)};
video.onended=pause;video.onseeked=()=>draw(true);
video.onerror=()=>{$('error').textContent='Video unavailable here. Use the link below to watch the combined clip.'};
$('play').onclick=()=>{
 if(!video.paused){pause();return}
 if(video.ended||video.currentTime>=19.75)video.currentTime=0;
 video.play().then(()=>{$('play').textContent='Pause';animate()}).catch(()=>{$('error').textContent='Use the timeline to select a frame.'});
};
$('rate').onchange=()=>video.playbackRate=+$('rate').value;
$('scrub').oninput=()=>{pause();video.currentTime=+$('scrub').value/4};
$('measure').onchange=board;$('kind').onchange=updateList;
for(const b of $('sets').children)b.onclick=()=>{subset=b.dataset.v;updateList()};
$('family').onchange=()=>{model=$('family').value;board();load()};
$('scene').onchange=()=>{scene=$('scene').value;board();load()};
for(const fit of data.fits){
 const row=$('fits').tBodies[0].insertRow();
 for(const cell of fit)row.insertCell().textContent=cell;
}
$('family').value=model;updateList();
