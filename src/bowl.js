{
const lab=__AUDIT__, rows=lab.trials, film=$("bFilm");
const kinds=[["inkling","Inkling","#00775B",""],["old","Earlier Versal","#9D5911","7 4"],["solo","Latest Versal","#66429E","2 3"]];
let clip=0, moment="40", trial=0, seek;
function seekFilm(){
 if(film.readyState>0 && seek!=null){
  const pos=seek;seek=null;film.currentTime=pos;
 }
}
function chooseClip(i,key,jump=true){
 clip=Number(i); moment=String(key);
 const r=rows[clip], step=moment==="first"?r.solo.first_close:+moment;
 activate("bClips",String(clip));activate("bMoments",moment);
 // Each clip contains 15 frames at rest, one per step 1–219 and 27 at the limit.
 if(jump){film.pause();seek=(261*clip+14+step+0.3)/20;seekFilm()}
 let body;
 if(step===40) {
  const height=k=>r[k].samples.find(s=>s.step===40).hand_above_bowl_cm.toFixed(2);
  body="Inkling’s hand is "+height("inkling")+" cm above the bowl center. Both Versal hands are "+height("solo")+" cm above it. Astra hasn’t received a review yet.";
 }else if(step===220){
  body="Inkling finished at step "+r.inkling.steps+". The final gap was "+r.solo.final_plate_cm.toFixed(2)+" cm for Versal alone and "+r.astra.final_plate_cm.toFixed(2)+" cm with Astra. Neither placed the bowl.";
 }else{
  body="Both Versal hands request a close now. Inkling asked at step "+r.inkling.first_close+" and placed the bowl at step "+r.inkling.steps+". A finger command takes time to become a grasp.";
 }
 $("bCaption").innerHTML="<b>Trial "+clip+" · Step "+step+"</b> &nbsp; "+body;
}
film.addEventListener("loadedmetadata",seekFilm);
film.addEventListener("play",()=>{activate("bMoments","");$("bCaption").textContent="The replay runs at 20 simulated steps per second. Each panel holds its last frame after the trial ends. Select a moment to pause and compare."});
film.addEventListener("timeupdate",()=>{
 if(!film.paused){clip=Math.min(2,Math.floor(film.currentTime*20/261));activate("bClips",String(clip))}
});
film.addEventListener("ended",()=>chooseClip(2,"220",false));
listen("bClips",v=>chooseClip(v,moment));
listen("bMoments",v=>chooseClip(clip,v));
$("bEndLink").onclick=()=>chooseClip(0,220);
$("bPair").onclick=()=>pair("ink","v9");
$("bScores").onclick=()=>seeTask(0);
chooseClip(0,40,false);

function plotBowl(){
 const r=rows[trial],sv=$("bChart"),n=Number($("bRange").value);
 const w=Math.max(255,Math.round(sv.clientWidth||605)),h=w>430?282:225;
 const x=t=>31+t*(w-50)/112, y=z=>14+(40-z)*(h-50)/40;
 const line=(a,b,c,d,col,extra="")=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+col+'" '+extra+'/>';
 const text=(xx,yy,what,anchor="middle")=>'<text x="'+xx+'" y="'+yy+'" text-anchor="'+anchor+'" fill="#4e675f" font-size="12">'+what+'</text>';
 let s="";
 for(let z=0;z<=40;z+=10)s+=line(x(0),y(z),x(112),y(z),"#d2ded8")+text(23,y(z)+4,z,"end");
 for(const t of [0,20,40,60,80,100])s+=text(x(t),h-13,t);
 s+=line(x(n),y(0),x(n),y(40),"#536b64",'stroke-width="1.5"');
 let legend="";
 for(const [k,title,c,dash] of kinds){
   const t=r[k], f=t.first_close, ys=t.height_cm_through_close;
   const pts=ys.map((z,i)=>x(i).toFixed(1)+","+y(z).toFixed(1)).join(" ");
   s+='<polyline points="'+pts+'" fill="none" stroke="'+c+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" stroke-dasharray="'+(dash||'none')+'"/>';
   s+='<circle cx="'+x(f)+'" cy="'+y(ys[f])+'" r="5" fill="'+c+'"/>';
   if(n<f)s+='<circle cx="'+x(n)+'" cy="'+y(ys[n])+'" r="4.4" stroke-width="2.5" stroke="'+c+'" fill="white"/>';
   const reading=ys[Math.min(n,f)].toFixed(2)+" cm";
   const label=n>f?"Height at close · step "+f:"First close at "+f+(n===f?" · now":"");
   legend+='<div style="--path:'+c+'"><b><i class="path'+k+'"></i>'+title+'</b><strong>'+reading+'</strong><span>'+label+'</span></div>';
 }
 sv.setAttribute("viewBox","0 0 "+w+" "+h);sv.innerHTML=s;
 $("bStep").textContent=n;$("bKey").innerHTML=legend;
}
function setTrial(v){trial=+v;activate("bTrials",String(trial));plotBowl()}
listen("bTrials",setTrial);setTrial("0");
$("bRange").addEventListener("input",plotBowl);
$("bReset").onclick=()=>{$("bRange").value="40";plotBowl()};
if(window.ResizeObserver)new ResizeObserver(plotBowl).observe($("bChart").parentElement);
const choices={
 48:["Keep the task. Hold once closed.","Wait for Versal to request a grasp in each scene. Until then the fingers can remain open."],
 88:["Keep waiting in all three scenes.","Versal has yet to request a close. The selected rule keeps the fingers closed after the first request."],
 128:["Two grips stay closed. One retries.","In trials 0 and 1, Astra keeps the original goal and commands closed fingers. In trial 2, it asks the hand to open, withdraw and try again."],
 168:["Carry in trials 0 and 1. Grasp again in trial 2.","Astra asks the first two arms to carry the bowl over the plate with the fingers closed. In trial 2 it asks for a new grasp and a hold once closed."],
 208:["Keep carrying in trials 0 and 1. Retry in trial 2.","Only 12 steps remain. In trial 0 the bowl will reach its greatest height just as the time limit expires."]
};
function reviewBowl(k){
 activate("bReviews",String(k));
 $("bDecision").innerHTML="<b>After step "+k+" · "+choices[k][0]+"</b><p>"+choices[k][1]+"</p>";
}
listen("bReviews",reviewBowl);reviewBowl("168");
$("bBars").innerHTML=[["solo","Latest Versal","#66429e"],["inkling","Inkling","#00775b"]].map(([k,title,c])=>{
 const vs=lab.profiles[k].mean_xyz_norm_by_slot_steps_9_32;
 return '<div class="bBarRow"><b>'+title+'</b>'+vs.map((v,i)=>'<div><span>'+v.toFixed(2)+'</span><i style="height:'+Math.round(v*52)+'px;background:'+c+'"></i><small>Move '+(i+1)+'</small></div>').join("")+'</div>';
}).join("");
const answers={
 hand:"Yes. Locate the fingers relative to the rim, then check whether both pads touched it. A close command can catch air.",
 clock:"The simulator waits for the computer. A faster GPU might shorten the wait while the hand follows exactly the same path. Inspect where the fingers are.",
 score:"Prediction error measures how well a model matches recorded examples. Look at whether the fingers actually reach and touch the bowl in this scene."
};
listen("bQuiz",k=>{activate("bQuiz",k);$("bAnswer").textContent=answers[k]});
}
