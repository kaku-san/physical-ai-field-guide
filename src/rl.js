{
__PRACTICE__
const actions=["Reach","Grip","Lift","Carry","Place"];
const gameCell=(x,index)=>'<div class="rCell" style="--tone:'+x+'"><span>'+actions[index]+'</span><b>'+Number(x.toFixed(3))+'</b></div>';
function creditRow(n) {
 const v=[0,0,0,0,0];
 for(let pass=0;pass<n;pass++){
   for(let i=0;i<5;i++)v[i]+=.5*((i===4?1:.9*v[i+1])-v[i]);
 }
 return '<div class="rCells">'+v.map(gameCell).join('')+'</div>';
}
function credit(k) {
 activate("rBack",k);
 $("rValues").innerHTML=creditRow(+k);
 $("rValueText").textContent={
 "0":"The learner has no estimate yet. Each move starts at zero.",
 "1":"Only placing has seen a reward. Its estimate rises to 0.5.",
 "2":"Carrying now leads to a known opportunity to place. Its estimate reaches 0.225.",
 "5":"The value of the final placement has reached the first choice. Every move now has a positive estimate."
 }[k];
}
listen("rBack",credit);credit("2");
$("rValuePrint").innerHTML=[1,2,5].map(n=>'<div class="rPass"><b>Pass '+n+'</b>'+creditRow(n)+'</div>').join("");
let seed=0, budget=100;
function practiceView() {
 const {full,mixed}=bowlPractice(budget,seed);
 activate("rBudget",String(budget));
 $("rCount").innerHTML="<b>"+budget.toLocaleString("en-US")+" decisions</b> per learner · 100 learners per group";
 const plot=(title,r,c)=>'<div class="rBar" style="--f:'+c+'"><b>'+title+'</b><div><i style="width:'+r.complete+'%"></i></div><strong>'+r.complete+' / 100</strong></div>';
 let detail="Neither group has practiced. A tie earns no credit in the final test.";
 if(budget)detail="During practice, "+full.firstWin+" in group A and "+mixed.firstWin+" in group B placed at least once. The bars count only learners that could then do the entire job from the beginning.";
 $("rResults").innerHTML=plot("A · Full starts",full,"var(--blue)")+plot("B · Mixed starts",mixed,"var(--teal)")+'<p class="note">'+detail+'</p>';
 $("rSeeds").textContent="Random seeds "+(seed+1)+"–"+(seed+100);
}
listen("rBudget",k=>{budget=Number(k);practiceView()});
$("rReRoll").onclick=()=>{seed+=100;practiceView()};
$("rRestart").onclick=()=>{seed=0;budget=100;practiceView()};
practiceView();
$("rPracticePrint").innerHTML='<table class="st"><thead><tr><th>Decisions each</th><th>Full starts</th><th>Mixed starts</th></tr></thead><tbody>'+[25,100,250,1000].map(n=>{
 const r=bowlPractice(n);
 return '<tr><th>'+n+'</th><td>'+r.full.complete+' / 100</td><td>'+r.mixed.complete+' / 100</td></tr>';
}).join("")+'</tbody></table><p class="fine">Toy results from seeds 1–100. Each count is the number of learners that passed the full test.</p>';
function pads(k) {
 activate('rPads',k);
 $('newton').dataset.pad=k;
 $("rPadNote").textContent={
  "both":"All seven contact records are projected onto this view. Two points can project to nearly the same pixel.",
  "1":"Three circles mark pad 1. Two overlap near the top of the rim.",
  "2":"Four diamonds mark pad 2. Some contacts are hidden by the rim in the ordinary camera image.",
  "none":"The unmarked view hides part of the grasp. Switch pads to see what the simulator recorded."
 }[k];
}
listen("rPads",pads);pads("both");
function compareViews(value) {
 const pct=Number(value);
 $("rSplit").value=String(pct);
 $("rWipe").style.setProperty("--cut",pct+"%");
 $("rSplitNum").textContent=pct+"% MuJoCo · "+(100-pct)+"% Blender";
 $("rSplit").setAttribute("aria-valuetext",$("rSplitNum").textContent);
 activate("rViews",String(pct));
}
listen("rViews",compareViews);$("rSplit").oninput=e=>compareViews(e.target.value);compareViews(43);
}
