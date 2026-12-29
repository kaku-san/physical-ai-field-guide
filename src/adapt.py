"""Phase 6. The interface is populated from the audited CSV exports."""
from .paired import ROOT,HF
import csv,json
from pathlib import Path
from html import escape
DIR=ROOT/'data'/'adapt'
SOURCE=ROOT/'src'
def rows(file):return list(csv.DictReader((DIR/(file+'.csv')).read_text().splitlines()))
def data(file):return json.loads((DIR/(file+'.json')).read_text())
def text(file):return (SOURCE/('adapt.'+file)).read_text()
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
    scores=[]
    touchdown={(int(r['phase']),r['setup'],r['scene'],r['grip']):r for r in rows('touchdown')}
    def add(phase,r,source):
        c=r['setup'];g={'A':4,'L':5}.get(c,int(c[-1]) if len(c)==2 else -1)
        row=dict(phase=phase,c=c,group=g,s=r['scene'],law=r['grip'],block='old' if phase==5 else ('same' if r['split']=='familiar' else 'new'))
        for field in ['clean12','clean20','lift','strict','verified']:
            a=r[source+field]
            row[field]=int(a) if a!='' else None
        row['spill']=int(r.get('spill',0));row['tipped']=int(r.get('tipped',0));row['dropped']=int(r.get('dropped',0))
        t=touchdown[phase,c,r['scene'],r['grip']]
        row['tilt']=float(t['peak_tilt_deg'])
        row['clearance']=float(t['first_clear_mm']) if t['first_clear_mm']!='' else None
        row['cleartime']=float(t['first_clear_s']) if t['first_clear_s']!='' else None
        scores.append(row)
    with (ROOT/'data/carry/trials.csv').open() as f:
        previous={(r['controller'],r['scene'],r['arm']):r for r in csv.DictReader(f)}
    for r in rows('pairs'):
        p=previous[r['setup'],r['scene'],r['grip']]
        add(5,dict(r,tipped=p['s20_tipped'],spill=p['s20_lost'],dropped=p['s20_dropped']),'p5_')
    for r in rows('trials'):add(6,r,'')
    speeds=[dict(r,title=models[next(p for p,s in [('P','pi05'),('N','versal9b'),('X','versal16b')] if s==r['model'])])for r in rows('speed')]
    contrast=rows('supervision')
    comparisons=[]
    for m,name in zip(['pi05','versal9b','versal16b'],models.values()):
        for assist in (True,False):
            a=[r for r in contrast if (r['grip']!='control')==assist and r['model']==m]
            if not a:continue
            pairs=[(int(r['solo_clean']),int(r['astra_clean'])) for r in a]
            comparisons.append(dict(label=name+(' · local' if assist else ' · minimal'),n=len(a),
                solo=sum(i for i,j in pairs),astra=sum(j for i,j in pairs),plus=pairs.count((0,1)),minus=pairs.count((1,0))))
    return dict(roles=roles,names=names,labels=labels,models=models,records=scores,
                clips=data('player'),speed=speeds,pairs=comparisons,mass=rows('payload'),start=report['start'],at=report['at'])
def standalone(embed):
    info=data('story');payload=calculate()
    css=(SOURCE/'guide-base.html').read_text().split('<style>')[1].split('strong,b{')[0]
    src=''.join('<script type="text/plain" id="video-'+s+'">'+embed('adapt/'+s+'.mp4','video/mp4')+'</script>' for s in payload['clips'])
    page=text('html')
    for key,val in {'_STYLE_':text('css').replace('_THEME_',css),'_JS_':text('js'),'_HF_':HF,
                    '_DATA_':json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'),
                    **{'_'+k.upper()+'_':escape(info[k]) for k in ['lead','mass','speed','planner','network','next']}}.items():
        assert key in page
        page=page.replace(key,val)
    return page.replace('_SOURCES_',src)

def chapter(embed):
    report=data('story');labels=calculate()['labels']
    cells={(r['subset'],r['filter']):r for r in rows('summary')}
    def score(kind,i,k):
        r=cells.get((kind,'group='+str(i)))
        if not r or r[k]=='':return '—'
        return r[k]+'/'+r['n']
    trs=''
    for i,name in enumerate(labels):
        parts=[name,score('phase5',i,'clean20'),score('familiar',i,'clean20'),score('unseen',i,'clean20'),score('both',i,'strict')]
        trs+='<tr>'+''.join(f'<td>{s}</td>' for s in parts)+'</tr>'
    bymodel=''
    for m,title in [('P','π0.5-LIBERO'),('N','Versal-9B'),('X','Versal-16B')]:
        vals=[cells.get(('both','setup='+m+j)) for j in '01236']
        bymodel+='<tr><td>'+title+'</td>'+''.join('<td>'+(r['clean20']+'/'+r['n'] if r else '—')+'</td>'for r in vals)+'</tr>'
    return f"""<section id="adapt" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 11 of 11 &nbsp; · &nbsp; Phase 6</div>
<h2>Can the hand adapt to the load?</h2></div><p>{escape(report['lead'])}</p></div>
<p class="grOverview">The hand predicts where to intercept a moving item and estimates grip height from its shape. While holding still it weighs the item from wrist force. That estimate can change how fast it accelerates. The controller can do this before Astra replies.</p>
<figure><img src="{embed('adapt/weight.jpg','image/jpeg')}" alt="The same gripper carrying three cobalt bottles at the same moment."/><figcaption>{escape(report['caption'])}</figcaption></figure>
<h3>Which part did the work?</h3>
<div class="grTable"><table><thead><tr><th>Controller</th><th>5 · original</th><th>6 · original</th><th>6 · unseen</th><th>6 · strict, both</th></tr></thead><tbody>{trs}</tbody></table></div>
<p class="grNote">The first three score columns count clean transfers by 20 seconds. Strict adds a verified release and no later contact on the recording. Only local controllers log those checks. VLA rows pool π0.5 and both Versal models. Each exact setup ran once.</p>
<h3>How often did each model finish cleanly by 20 seconds?</h3>
<div class="grTable"><table><thead><tr><th>All 12 scenes</th><th>Original</th><th>Corrected</th><th>+ local</th><th>+ local + Astra</th><th>+ Astra only</th></tr></thead><tbody>{bymodel}</tbody></table></div>
<p class="grNote">Original and corrected refer to prediction timing. The final column lets Astra advise the motion model without local grip or carry assistance. The two local columns test both grip settings.</p>
<div class="grNotes"><p><b>The role of Astra.</b> {escape(report['brief'])}</p><p><b>The hidden load.</b> {escape(report['brief_mass'])}</p></div>
<p class="grNote">The first six scenes were used for local development. The six new ones were held back. Cups use beads as a spill proxy. The clock ran while the agents responded.</p>
<p class="ref"><a href="{HF}/blob/main/adapt/README.md">Methods and measured timing ↗</a> &nbsp; · &nbsp; <a href="{HF}/resolve/main/adapt/results/trials.csv">All 300 trials ↗</a></p>
<div class="readnext screenonly"><a href="adapt.html">Explore all seven configurations ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
