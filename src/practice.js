// A small, deterministic teaching environment. No LIBERO data or models are used.
function bowlPractice(budget, seedOffset=0) {
  // Each scene offers 3 choices. The environment knows which one advances.
  // The learner observes only the stage, its chosen action, reward and successor.
  const advance = [2,0,1,2,1];
  const count = 100;
  function random(seed) {
    let x = seed >>> 0;
    return () => {
      x = (Math.imul(1664525,x)+1013904223) >>> 0;
      return x / 4294967296;
    };
  }
  function group(mixed) {
    const learned = [0,0,0,0,0];
    let firstWin = 0, complete = 0;
    for(let run=0; run<count; run++) {
      const seed = (seedOffset+run+1)*2654435761;
      const rnd = random(seed), reset = random(seed ^ 0x50bbe76d);
      const q = advance.map(()=>[0,0,0]);
      const start = () => mixed && reset()<0.5 ? 1+Math.floor(reset()*4) : 0;
      let s=start(), found=false;
      for(let t=0;t<budget;t++) {
        const values=q[s], best=Math.max(...values);
        const eligible= rnd()<0.2 ? [0,1,2] : [0,1,2].filter(a=>values[a]===best);
        const a=eligible[Math.floor(rnd()*eligible.length)];
        const ok=a===advance[s], reward=Number(ok && s===4);
        const done=!ok || !!reward;
        const target=reward + (done ? 0 : 0.9*Math.max(...q[s+1]));
        q[s][a]+=0.5*(target-q[s][a]);
        found ||= !!reward;
        s=done ? start() : s+1;
      }
      if(found) firstWin++;
      // Frozen test from stage 0. Abstain on ties, so guesses never earn credit.
      let won=true;
      for(let i=0;i<5;i++) {
        const best=Math.max(...q[i]);
        const correct=q[i].filter(v=>v===best).length===1 && q[i][advance[i]]===best;
        learned[i]+=Number(correct);
        won=won && correct;
      }
      if(won) complete++;
    }
    return { learned, firstWin, complete };
  }
  return {full:group(false), mixed:group(true), budget, count, seedOffset};
}
if(typeof module!=="undefined" && module.exports) module.exports=bowlPractice;
