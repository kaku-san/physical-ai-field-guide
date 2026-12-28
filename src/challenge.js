(()=>{
  const root=document.querySelector('#challenge');
  const rows=JSON.parse(root.querySelector('#fourLog').textContent);
  const video=root.querySelector('video'), menu=root.querySelector('select');
  const pane=root.querySelector('#fourRead');
  const buttons=[...root.querySelectorAll('[data-move]')];
  let ticket=0;
  function show(index){
    const r=rows[Number(menu.value)];
    const start=Number(menu.value)>=3?13.5:0;
    const seek=[0,(r.close_step-1)/20,7.1,(r.open_step-1)/20,12.3][index];
    const token=++ticket;
    const sync=()=>{
      if(token!==ticket)return;
      video.pause();
      video.currentTime=start+Math.floor(10*seek+.00001)/10+.01;
    };
    if(video.readyState)sync();else{video.addEventListener('loadedmetadata',sync,{once:true});video.load();}
    for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(i===index));
    const stats=[['Grip target',r.target_z_mm+' mm high'],['Hand before close',r.hand_z_before_mm+' mm high'],['First close','Step '+r.close_step],['Release','Step '+r.open_step],['Peak lift',r.lift_cm+' cm']];
    pane.replaceChildren();
    const line=document.createElement('p');
    line.textContent='Row '+r.case+' · '+['top','middle','bottom'][Number(menu.value)%3]+' row. The hand aimed for ('+r.target_x_mm+', '+r.target_y_mm+', '+r.target_z_mm+') mm.';
    pane.append(line);
    const dl=document.createElement('dl');
    for(const [k,v] of stats){
      const term=document.createElement('dt'),val=document.createElement('dd');
      term.textContent=k;val.textContent=v;dl.append(term,val);
    }
    pane.append(dl);
    const note=document.createElement('p');note.textContent='The fixed routine chose '+r.fixedZ+' mm and closed on step 69. It '+(r.fixedPass?'also completed this transfer.':'missed this transfer.');
    pane.append(note);
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
  menu.addEventListener('change',()=>show(1));
  show(2);
})();
