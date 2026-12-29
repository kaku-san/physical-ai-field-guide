"""Phase 7. The interface is populated from the audited CSV exports."""
from .paired import ROOT,HF
import csv,json
from pathlib import Path
from html import escape
DIR=ROOT/'data'/'seven'
SOURCE=ROOT/'src'
def rows(file):return list(csv.DictReader((DIR/(file+'.csv')).read_text().splitlines()))
def data(file):return json.loads((DIR/(file+'.json')).read_text())
def text(file):return (SOURCE/('seven.'+file)).read_text()
def calculate():
    report=data('story')
    models={'P':'π0.5-LIBERO','N':'Versal-9B','X':'Versal-16B'}
    labels=['VLA · original timing','VLA · corrected timing','VLA + local','VLA + local + Astra','Direct Astra + local','Local controller alone','VLA + Astra · minimal']
    roles=[
        'The motion model starts each prediction at its first command. Robot software converts its output to joint motion.',
        'The motion model skips earlier commands when the hand has already moved. There is no local grasp or release logic.',
        'The motion model requests movement. Local software can center the fingers, close, check contact, retry, weigh, carry, lower and release.',
        'The same controller also accepts a live instruction, pace and grip choice from GPT-6.3 Astra. Astra can authorize a conditional pick and release. The controller chooses the precise moment.',
        'Astra sends a sequence of timed hand positions and gripper requests using the camera track and hand feedback. Local software still corrects motion and protects the grip.',
        'A small program approaches the observed object and requests pickup and delivery. It uses the same tracking and grip checks without a learned model. The goal and object positions come from the cameras.',
        'Astra can change the VLA instruction, speed and finger command. The motion model drives the arm. Sensor readings are available, but local software does not correct the movement, retry or perform the release.'
    ]
    names={'B0':'Short amber bottle','B1':'Tall blue bottle','B2':'Wide plum bottle','C0':'Coral cup','C1':'Jade cup','C2':'Ivory cup',
       'B4':'Cobalt bottle · 150 g','B3':'Cobalt bottle · 350 g','B5':'Cobalt bottle · 550 g','C3':'Ocean cup','C4':'Cherry cup','C5':'Honey cup'}

    labels.append('VLA + local + script')
    roles.append('A fixed instruction requests pickup and release at the same decision time as the live comparison, with normal pace. Local software still controls the hand. A flagged fallback is used if Astra never replied.')
    scores=[]
    def add(phase,r,prefix=''):
        c=r['setup']
        g={'A':4,'L':5}.get(c,int(c[-1]) if len(c)==2 else -1)
        block='old' if phase==5 else ('same' if r['split']=='familiar' else 'new') if phase==6 else ('seven-original' if r['split']=='familiar' else 'seven-other')
        item=dict(phase=phase,c=c,group=g,s=r['scene'],law=r['grip'],block=block)
        for field in ['clean12','clean20','lift','strict','verified','spill','tipped','dropped','lost_grip']:
            raw=r.get(prefix+field,'')
            item[field]=int(raw) if raw!='' else None
        scores.append(item)
    for r in rows('pairs'):add(5,r,'p5_')
    with (ROOT/'data'/'adapt'/'trials.csv').open() as f:
        for r in csv.DictReader(f):add(6,r)
    for r in rows('trials'):add(7,r)
    assert len(scores)==792
    names_by_model=dict(zip(['pi05','versal9b','versal16b'],models.values()))
    speeds=[dict(r,title=names_by_model[r['model']]) for r in rows('timing')]
    pairs=[dict(r,title=r['subset'].capitalize()) for r in rows('instruction_breakdown') if r['metric']=='clean20']
    pairs+=[dict(r,title=names_by_model[r['subset']]) for r in rows('changes') if r['metric']=='clean20' and r['comparison']=='live_script' and r['field']=='model']
    strict=[dict(r,title=r['subset'].capitalize()) for r in rows('instruction_breakdown') if r['metric']=='strict']
    strict+=[dict(r,title=names_by_model[r['subset']]) for r in rows('changes') if r['metric']=='strict' and r['comparison']=='live_script' and r['field']=='model']
    swaps=[dict(scene=r['scene'],policy='N',grip=r['grip'],tick=59,view='duel',winner=('Astra' if r['live_strict']=='1' else 'Script')) for r in rows('instructions') if r['model']=='versal9b' and r['live_strict']!=r['script_strict']]
    stage=[dict(r,title=r['value'].capitalize()+'s') for r in rows('diagnosis') if r['dimension']=='kind']
    stage+=[dict(r,title=labels[int(r['value'])]) for r in rows('diagnosis') if r['dimension']=='group']
    return dict(roles=roles,names=names,labels=labels,models=models,records=scores,clips=data('player'),speed=speeds,pairs=pairs,strict=strict,swaps=swaps,stage=stage,examples=report['examples'])
def standalone(embed):
    info=data('story');payload=calculate()
    css=(SOURCE/'guide-base.html').read_text().split('<style>')[1].split('strong,b{')[0]
    src=''.join('<script type="text/plain" id="video-'+s+'">'+embed('seven/'+s+'.mp4','video/mp4')+'</script>' for s in payload['clips'])
    page=text('html')
    for key,val in {'_STYLE_':text('css').replace('_THEME_',css),'_JS_':text('js'),'_HF_':HF,
                    '_DATA_':json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'),
                    **{'_'+k.upper()+'_':escape(info[k]) for k in ['lead','mass','script','planner','network','next','local']}}.items():
        assert key in page
        page=page.replace(key,val)
    return page.replace('_SOURCES_',src)

def chapter(embed):
    report=data('story');labels=calculate()['labels']
    cells={(r['phase'],r['subset'],r['dimension'],r['value']):r for r in rows('summary')}
    def ratio(phase,part,i):
        r=cells.get((str(phase),part,'group',str(i)))
        return r['clean20']+'/'+r['n'] if r else '—'
    table=''
    for i,name in enumerate(labels):
        parts=[name]+[ratio(p,split,i) for p,split in [(5,'common120'),(6,'familiar'),(7,'familiar'),(6,'unseen'),(7,'unseen')]]
        table+='<tr>'+''.join('<td>'+s+'</td>'for s in parts)+'</tr>'
    compare=''
    comparison=calculate()
    for r in comparison['pairs']:
        if r['title'] in ('Both applied','Unmatched'):continue
        label='All pairs' if r['title']=='Assigned' else r['title']
        compare+='<tr><td>'+escape(label)+'</td>'+''.join('<td>'+r[k]+'</td>' for k in ('n','left','right','only_left','only_right'))+'</tr>'
    return f"""<section id="seven" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 12 of 12 &nbsp; · &nbsp; Phase 7</div>
<h2>Does a live planner help?</h2></div><p>{escape(report['lead'])}</p></div>
<p class="grOverview">Imagine a short “close” command while the fingers are still above the moving cup. The new controller can remember it for 0.8 seconds. It also measures load during the hold, limits grip depth and watches for two signs of slipping.</p>
<h3>How many transfers finished cleanly by 20 seconds?</h3>
<div class="grTable"><table><thead><tr><th>Controller</th><th>5 · original</th><th>6 · original</th><th>7 · original</th><th>6 · held out</th><th>7 · retest</th></tr></thead><tbody>{table}</tbody></table></div>
<p class="grNote">A clean transfer ends upright on the blue table with no recorded drop, excessive tip or spilled beads. An object that slips free can still pass. The final two columns repeat the six scenes held out in Phase 6. Each VLA row pools π0.5, Versal-9B and Versal-16B. We tuned on the original six scenes.</p>
<h3>What happens if a fixed instruction replaces Astra?</h3>
<p>{escape(report['script'])}</p>
<div class="grTable"><table><thead><tr><th>Comparison</th><th>Pairs</th><th>Astra</th><th>Script</th><th>Astra only</th><th>Script only</th></tr></thead><tbody>{compare}</tbody></table></div>
<p class="grNote">The script requested pickup and release at normal speed on the same step as the first live decision. Rows overlap. The last two columns count pairs in which one side succeeded and the other failed.</p>
<h3>Could Astra tell the hand how to carry a heavier bottle?</h3>
<p>In these 72 pairs, Astra chose the same pickup-and-place command as the script. It varied the speed. None of its decisions used a frame containing a weight estimate. The local controller handled the load during the hold. To test how Astra responds to weight, give it another decision after the lift.</p>
<p class="grNote">{escape(report['mass'])}</p>
<p>{escape(report['next'])}</p>
<p class="ref"><a href="{HF}/blob/main/seven/README.md">Method and results ↗</a> &nbsp; · &nbsp; <a href="{HF}/resolve/main/seven/results/instructions.csv">72 instruction pairs ↗</a></p>
<div class="readnext screenonly"><a href="seven.html">Replay all eight configurations ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
