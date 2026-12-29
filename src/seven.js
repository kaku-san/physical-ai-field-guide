const $=id=>document.getElementById(id);
const DATA=JSON.parse($('data').textContent);
const {records,names,clips,labels,models}=DATA;
const metrics={
 clean12:'The original 12-second deadline. The object must stay upright, still and free on the blue table for half a second without tipping, dropping or losing any beads.',
 clean20:'The same clean-transfer rule with eight extra seconds. If the object slips out of the hand and settles upright, it can still pass. Switch to Strict to check deliberate releases.',
 strict:'Clean by 20 seconds, deliberately lowered and released, with three finger-clear readings and no later contact during recording. Only setups with local control record these checks.',
 lift:'Lift at least 25 mm with finger contact after both fingers have touched the object. A successful lift can still end in a drop.'
};
let metric='clean20';
function shown(r) {
 return (!$('model').value || r.c.length===1 || r.c[0]===$('model').value)
 && (!$('kind').value || r.s[0]===$('kind').value)
 && (!$('rule').value || r.law==='control'||r.law===$('rule').value)
}
const valid=(r,k)=>r[k]!==null;
const tally=(array,k=metric)=>array.reduce((a,r)=>a+Number(r[k]||0),0);
function cell(arr,na) {
 if(!arr.length) return '<td aria-label="'+na+'">—</td>';
 let good=tally(arr), pct=Math.round(100*good/arr.length);
 return '<td><span class="cell" title="'+pct+'%"><i style="--w:'+pct+'%"></i><b>'+good+' / '+arr.length+'</b></span></td>';
}
function paint(){
 $('def').textContent=metrics[metric];
 const v=records.filter(r=>shown(r)&&valid(r,metric));
 const part=(data,p)=>data.filter(r=>r.block===p);
 $('ranking').innerHTML=labels.map((name,i)=>{
  const a=v.filter(r=>r.group===i);
  return '<tr><th scope="row">'+name+'</th>'+['old','same','seven-original','new','seven-other'].map(block=>cell(part(a,block),block==='old'&&i>4?'New setup':'No release verification')).join('')+'</tr>';
 }).join('');
 const block=$('block').value;
 const rest=records.filter(r=>valid(r,metric)&&r.c.length>1&&(!$('kind').value||$('kind').value===r.s[0])&&(!$('rule').value||r.law==='control'||r.law===$('rule').value)&&(block==='both'?r.phase===7:block==='six'?r.phase===6:r.block===block));
 $('modelrule').textContent=({clean12:'Clean by 12 seconds',clean20:'Clean by 20 seconds',strict:'Verified release with no further touch',lift:'Successful lift'})[metric]+' · '+$('kind').selectedOptions[0].text+' · '+$('rule').selectedOptions[0].text;
 $('modelscores').innerHTML=[0,1,2,3,6,7].map(g=>'<tr><th scope="row">'+labels[g]+'</th>'+['P','N','X'].map(m=>cell(rest.filter(r=>r.c===m+g),'Not measured')).join('')+'</tr>').join('');
 const match=v.filter(r=>r.group<5);

 const ratio=arr=>arr.length?tally(arr)+' / '+arr.length:'—';
 const first=['old','same','seven-original'].map(k=>ratio(part(match,k)));
 const earlier=v.filter(r=>r.group<7);
 const six=earlier.filter(r=>r.phase===6), seven=earlier.filter(r=>r.phase===7);
 $('pairs').innerHTML='<b>Same five setups on the original six scenes</b> &nbsp; Phase 5 &nbsp;'+first[0]+' &nbsp; → &nbsp; Phase 6 &nbsp;'+first[1]+' &nbsp; → &nbsp; Phase 7 &nbsp;'+first[2]+'<br><b>All seven repeated setups across both scene sets</b> &nbsp; Phase 6 &nbsp;'+ratio(six)+' &nbsp; → &nbsp; Phase 7 &nbsp;'+ratio(seven);
 document.querySelectorAll('#metric button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===metric))
}
document.querySelectorAll('#metric button').forEach(b=>b.onclick=()=>{metric=b.dataset.k;paint()});
for(let id of ['model','kind','rule','block'])$(id).onchange=paint;
$('reset').onclick=()=>{for(let id of ['model','kind','rule','block'])$(id).selectedIndex=0;metric='clean20';paint()};
const opts=(s,items)=>s.replaceChildren(...items.map(([v,t])=>new Option(t,v)));
const modelOf=c=>models[c[0]]||'No VLA';
const groups=c=>c==='A'?4:c==='L'?5:Number(c[1]);
const code=(g,m)=>g===4?'A':g===5?'L':m+g;
const seen=s=>Number(s[1])<3;
const idx=(phase,s,c,law)=>[phase,s,c,law].join('_');
const byId=Object.fromEntries(records.map(r=>[idx(r.phase,r.s,r.c,r.law),r]));
const v=$('movie');
opts($('scene'),Object.keys(names).filter(s=>s in clips).map(s=>[s,(seen(s)?'Original · ':'Retest · ')+names[s]]));
let tiles=[],selected=0,current='',last=-1;
function controls(){
 const view=$('view').value,scene=$('scene').value;
 const kind=$('view').value;
 const old=$('which').value;
 opts($('which'),labels.map((name,i)=>[String(i),name]).filter(([g])=>kind==='models'?!['4','5'].includes(g):kind==='duel'?Number(g)<5:['2','3','4','5','7'].includes(g)));
 if([...$('which').options].some(o=>o.value===old))$('which').value=old;
 else if([...$('which').options].some(o=>o.value==='3'))$('which').value='3';
 $('mc').hidden=kind==='seven'||kind==='duel';
 $('mv').hidden=kind==='models'||(kind==='grip'&&['4','5'].includes($('which').value));
 $('mg').hidden=kind==='grip'||(kind==='models'&&!['2','3','4','5','7'].includes($('which').value));
}
function render(){
 controls();
 const s=$('scene').value,kind=$('view').value,law=$('force').value,m=$('policy').value,g=Number($('which').value);
 const asks=kind==='seven'?labels.map((_,j)=>[7,j,m,law]):kind==='models'?['P','N','X'].map(j=>[7,g,j,law]):kind==='grip'?['fixed','adaptive'].map(j=>[7,g,m,j]):[3,7].map(j=>[7,j,m,law]);
 tiles=[];pause();last=-1;
 for(let [phase,group,model,f] of asks){
  const c=code(group,model);
  if(![2,3,4,5,7].includes(group))f='control';
  const film=clips[s].rows.find(r=>r.phase===phase&&r.c===c&&r.law===f);
  const score=byId[idx(phase,s,c,f)];
  if(!score||!film)continue;
  let title=kind==='seven'?labels[group]:kind==='models'?models[model]:kind==='duel'?labels[group]:f==='fixed'?'Fixed grip':'Adaptive grip';
  let detail=(kind==='seven'||kind==='duel'?modelOf(c):labels[group]);
  let b=document.createElement('button');b.className='tile';
  b.innerHTML='<span class="label">'+title+'<small>'+detail+'</small></span><canvas width="224" height="224" aria-label="Recorded view of '+title+'"></canvas><span class="row"><span class="mode"></span><b class="'+(score.clean20?'win':'fail')+'">'+(score.strict?'Strict pass':score.clean20?'Clean':score.lift?'Lift only':'No lift')+'</b></span>';
  let at=tiles.length;
  b.onclick=()=>{selected=at;inspect();draw(true)};
  tiles.push({film,score,b,ctx:b.querySelector('canvas').getContext('2d')})
 }
 $('tiles').replaceChildren(...tiles.map(t=>t.b));
 $('tiles').className=tiles.length===3?'three':tiles.length===2?'two':'';
 selected=kind==='seven'?Math.min(3,tiles.length-1):0;
 if(current!==s){
  current=s;
  $('alert').textContent='Loading the recorded camera views…';
  v.src=$('video-'+s).textContent.trim();v.load();
 }else draw(true);
 inspect();
}
function seek(n){
 n=Math.max(0,Math.min(n,79));$('time').value=n;v.currentTime=n/4+.005;
}
function pause(){v.pause();$('play').textContent='Play'}
function stamp(t){return (t/20).toFixed(2)+' s'}
function play(){
 if(v.paused){
  if(v.currentTime>=19.74)v.currentTime=0;
  v.play().then(()=>{$('play').textContent='Pause';drawLoop()}).catch(()=>{$('alert').textContent='Please use the timeline to select a frame.'})
 }else pause()
}
function drawLoop(){draw();if(!v.paused)requestAnimationFrame(drawLoop)}
const modes={off:'Model control',outside:'Approach',idle:'Waiting',follow:'Following',lower:'Lowering',release:'Opening',withdraw:'Withdrawing',transport:'Carrying',still:'Holding',slip_brake:'Braking',confirm:'Checking grip',align_z:'Aligning',test_lift:'Test lift',safe_stop:'Stopped',rescan:'Rescanning',center:'Centering',fine_align:'Aligning'};
function draw(force=false){
 if(!current||v.readyState<2||v.seeking)return;
 const n=Math.min(79,Math.floor(v.currentTime*4+.00001));if(n===last&&!force)return;last=n;
 $('time').value=n;$('sec').textContent=(n/4).toFixed(2)+' s';
 const cols=clips[current].cols;
 for(let t of tiles){
  const j=t.film.tile;
  t.ctx.drawImage(v,224*(j%cols),224*Math.floor(j/cols),224,224,0,0,224,224);
  let state=t.film.frames[n];
  t.b.querySelector('.mode').textContent=!state?'Finished':modes[state[0]]||state[0].replaceAll('_',' ');
 }
 if(!$('moment')||!tiles[selected])return;
 let f=tiles[selected].film,frame=f.frames[Math.min(n,f.frames.length-1)];
 $('moment').textContent=(n>=f.frames.length?'Last frame · ':'')+frame[1]+' fingers touching · '+frame[2]+' mm above table · '+frame[3]+'° tilt · '+frame[4]+' beads lost · '+frame[5]+' Astra commands';
}
function inspect(){
 tiles.forEach((t,i)=>t.b.setAttribute('aria-pressed',i===selected));
 const t=tiles[selected];if(!t){$('inspect').textContent='No recorded trial for this selection.';return}
 const f=t.film,r=t.score;
 const own=r.group===3||r.group===4||r.group===6;
 let why=r.strict?'The hand deliberately opened and never touched the object again before recording ended.':r.clean20&&r.verified?'There was finger contact again after the release.':r.clean20&&r.strict!==null?'The object finished cleanly without a verified release.':r.clean20?'The object finished cleanly. This setup has no local release monitor.':!r.lift?'The object never cleared the pickup threshold.':r.spill?'The cup lost at least one bead.':r.tipped?'The object exceeded the tilt limit.':r.dropped?'The object fell below the table.':'The object did not settle cleanly inside the target area before the deadline.';
 if(r.group===7) why+=' The fixed instruction was '+(f.script<f.steps?'activated at ':'scheduled after this trial ended at ')+stamp(f.script)+(f.paired===null?' using the fallback time.':' to match the paired live decision.');
 if(r.group===3&&f.commands.length) why+=' This was the live supervision condition.';
 if(r.lost_grip)why+=' The local controller recorded a lost grip.';
 let deltas=f.commands.map(e=>[e[0],'Astra · '+e[2].toLowerCase().replaceAll('_',' ')]);
 let events=f.events.map(e=>[e[0],e[1].replaceAll('_',' ')]).concat(deltas).sort((a,b)=>a[0]-b[0]);
 if(r.clean20&&r.clearance!=null){
  why+=' The base was '+(Math.abs(r.clearance)<4?'at table level':Math.round(r.clearance)+' mm above the table')+' on the first reading after the last finger contact. Peak tilt was '+r.tilt.toFixed(1)+'°.';
  events.push([Math.round(r.cleartime*20),'last contact ended']);events.sort((a,b)=>a[0]-b[0]);
 }
 let first=f.commands[0];
 let astra=own?(first?' First Astra command at '+stamp(first[0])+', using a frame from '+stamp(first[1])+'.':' No Astra command arrived during this attempt.'):'';
 $('inspect').innerHTML='<div class="line"><strong>'+labels[r.group]+' · '+modelOf(r.c)+'</strong><span>Phase '+r.phase+' · '+(r.law==='control'?'standard gripper':r.law+' grip')+'</span></div><p id="moment"></p><p>'+why+astra+'</p><div id="events"></div>';
 events.forEach(e=>{let b=document.createElement('button');b.textContent=stamp(e[0])+' · '+e[1];b.onclick=()=>{pause();seek(Math.ceil(e[0]/5))};$('events').append(b)});
}
v.onloadedmetadata=()=>seek(Number($('time').value));
v.onloadeddata=()=>{$('alert').textContent='';draw(true)};
v.onseeked=()=>draw(true);
v.onended=()=>{pause();draw(true)};
v.onerror=()=>{$('alert').textContent='The local video could not be decoded in this browser. Try the downloaded HTML in Chrome or Safari.'};
$('time').oninput=()=>{pause();seek(Number($('time').value))};
$('play').onclick=play;
for(let k of ['scene','view','policy','force','which'])$(k).onchange=render;

$('speeds').innerHTML=DATA.speed.map(row=>'<tr><th>'+row.title+'</th>'+['median_ms','p95_ms','median_apply_ms'].map(k=>'<td>'+Number(row[k]).toFixed(1)+' ms</td>').join('')+'<td>'+row.queries+'</td></tr>').join('');
$('stage').innerHTML=DATA.stage.map(o=>'<tr><th>'+o.title+'</th>'+['n','lift','hold','arrived','clean20','strict'].map(k=>'<td>'+o[k]+'</td>').join('')+'</tr>').join('');
function pairedScore(strict){
$('pairLabel').textContent=strict?'Strict releases':'Clean by 20 seconds';
$('pairStrict').setAttribute('aria-pressed',strict);
$('pair20').setAttribute('aria-pressed',!strict);
$('versus').innerHTML=(strict?DATA.strict:DATA.pairs).map(o=>'<tr><th>'+o.title+'</th>'+['n','left','right','only_left','only_right'].map(k=>'<td>'+o[k]+'</td>').join('')+'</tr>').join('');
}
$('pair20').onclick=()=>pairedScore(false);
$('pairStrict').onclick=()=>pairedScore(true);
pairedScore(false);
DATA.swaps.forEach(o=>{
 const button=document.createElement('button');
 button.textContent=o.scene+' · '+o.grip+' · '+o.winner+' →';
 button.onclick=()=>{example(o);$('viewer').scrollIntoView()};
 $('swaps').append(button)
});
$('roles').innerHTML=labels.map((name,i)=>'<dt>'+name+'</dt><dd>'+DATA.roles[i]+'</dd>').join('');
function example(item){
 $('scene').value=item.scene;$('view').value=item.view;$('policy').value=item.policy;$('force').value=item.grip;$('time').value=item.tick;render();
 if(v.readyState>=1)seek(item.tick);
}
$('eg-close').onclick=()=>example(DATA.examples.bottle);
$('eg-cup').onclick=()=>example(DATA.examples.cup);
$('eg-weight').onclick=()=>example(DATA.examples.load);
paint();example(DATA.examples.start);
