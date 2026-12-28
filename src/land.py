"""Build the Phase 4 chapter and a standalone matched camera viewer."""
import csv, json
from .paired import ROOT, HF
from .hold import read

LAND=ROOT/'data'/'land'
FORCE=ROOT/'data'/'force'
GROUPS=['Original timing','Corrected timing','Local + VLA','Local + VLA + Astra','Local + direct Astra']
def load():
    data=json.loads((LAND/'player.json').read_text())
    summary=json.loads((LAND/'interpretation.json').read_text())
    scores={(r['group'],r['arm']):r for r in data['board']}
    assert len(data['clips'])==120 and scores['tracked','fixed']['n']==42
    return data,summary,scores

def old_clips():
    source=json.loads((FORCE/'player.json').read_text())['clips']
    clips={}
    with (FORCE/'retention.csv').open() as fd:
        for r in csv.DictReader(fd):
            source[r['trial']]['row']['level_2s']=int(r['p3_level_2s'] or 0)
    for key,c in source.items():
        r=c['row'];r['controlled20']=0;r['s20_steps']=r['steps']
        r['s20_stage']='Placed after tip or loss' if r['s20_placed'] else 'Dropped' if r['s20_dropped'] else 'Tipped' if r['s20_tipped'] else 'Spilled' if r['s20_lost'] else 'Lift only' if r['s20_lifted'] else 'Contact only' if r['s20_grasped'] else 'No two-finger contact'
        samples=[[0,0,0,0,0,'start',None,None,0,0,0,0]]
        for tick in range(5,401,5):
            i=min(tick,r['steps'])-1
            a=c['values'][i]
            samples.append([a[9],a[3],a[2],a[10],a[6],c['modes'][i],None,None,a[4],0,0,1-a[1]])
        clips[key+'.phase3']=dict(row=r,samples=samples)
    assert len(clips)==78
    return clips

def standalone(embed=None):
    data,info,scores=load()
    clips=data['clips']
    for r in data['rows']:clips[r['trial']+'.'+r['arm']]['row']=r
    clips.update(old_clips())
    assert len(clips)==198
    def video(name):
        return embed(name,'video/mp4') if embed else 'media/'+name
    media=[{m:video(('land/'+m+'-'+law if law else 'force/'+m)+'.mp4') for m in 'PNX'} for law in ('','fixed','adaptive')]
    view=dict(clips=clips,media=media,start=info['start'],at=info['at'],focus=info['focus'])
    cards=''.join(f'<article><h3><small>Phase {3 if not i else 4}</small><span class="title" id="title{i}">{name}</span></h3><canvas id="c{i}" width="256" height="256" aria-label="{name} camera"></canvas><div><b id="s{i}"></b><span id="f{i}"></span><em id="r{i}"></em></div></article>' for i,name in enumerate(['Previous grip','Fixed grip','Adaptive grip']))
    stages=''
    for label,k in [('Verified a lift','proof'),('Passed the two-second hand check','hold_pass'),('Entered the landing zone','arrived'),('Started lowering','lowering'),('Commanded opening','opened'),('Verified finger clearance','clear'),('Placed, including spills or tips','s20_placed'),('Clean by 20 s','s20_clean'),('Clean with verified release','controlled20')]:
        vals=[scores['tracked',a][k] for a in ('phase3','fixed','adaptive')]
        stages+='<tr><td>'+label+'</td>'+''.join('<td>'+('—' if v is None else str(v)+' / 42')+'</td>' for v in vals)+'</tr>'
    theme=read('guide-base.html').split('<style>')[1].split('strong,b{')[0]
    page=read('land.html')
    for key,value in {'_STYLE_':read('force.css').replace('_THEME_',theme)+read('land.css'),'_JS_':read('land.js'),
        '_HF_':HF,'_CARDS_':cards,'_STAGES_':stages,'_DATA_':json.dumps(view,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'),
        **{'_'+k.upper()+'_':info[k] for k in ('lead','finding','memory','next','match','cost','live','withdrawal')}}.items():
        assert key in page,key
        page=page.replace(key,value)
    return page

def chapter(embed):
    data,info,scores=load()
    photo=embed('land/story.jpg','image/jpeg')
    body=''
    for j,label in enumerate(GROUPS):
        k='group'+str(j)
        p=scores[k,'phase3']
        phases=[p]+[scores[k,v] for v in (['control'] if j<2 else ['fixed','adaptive'])]
        def series(metric):
            return ' → '.join(str(q[metric]) for q in phases)
        vals=[label,p['n'],series('s20_lifted'),series('s20_placed'),series('s12_clean'),series('s20_clean')]
        body+='<tr>'+''.join(f'<td>{n}</td>' for n in vals)+'</tr>'
    return f"""<section id="land" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 9 of 9 &nbsp; · &nbsp; Phase 4</div>
<h2>Can the hand let go?</h2></div><p>{info['lead']}</p></div>
<p class="grOverview">A camera locates the blue table. Once the model requests travel, the controller steers the hand above a safe spot. It remembers an open request for up to 400 extra milliseconds. The robot still has to lower the object, let go and leave it upright for half a second.</p>
<figure><img src="{photo}" alt="Matched views from three recorded trials."/><figcaption>{info['caption']}</figcaption></figure>
<h3>Phase 3 → Phase 4 fixed grip → Phase 4 adaptive grip</h3>
<div class="grTable"><table><thead><tr><th>Setup</th><th>Starts</th><th>Lift</th><th>Placed</th><th>Clean 12 s</th><th>Clean 20 s</th></tr></thead><tbody>{body}</tbody></table></div>
<p class="grNote">Lift and placement use the 20-second deadline. Clean means no tip past 45°, drop or lost bead. The first two rows show Phase 3 → one shared Phase 4 rerun because they have no grip controller. Each VLA row pools π0.5-LIBERO, Versal-9B and Versal-16B.</p>
<div class="grNotes"><p><b>Grip force.</b> {info['match']}</p><p><b>Opening the hand.</b> {info['memory']}</p></div>
<p><b>During withdrawal.</b> {info['withdrawal']}</p><p>{info['next']}</p>
<p class="ref"><a href="{HF}/blob/main/land/README.md">Method and trial logs ↗</a> &nbsp; · &nbsp; <a href="{HF}/resolve/main/land/results/scoreboard.csv">All scores ↗</a></p>
<div class="readnext screenonly"><a href="land.html">Replay the three runs ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
