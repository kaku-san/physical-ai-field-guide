"""Paired comparison of the two recorded experiments."""
import csv,json
from .paired import ROOT,HF
from .hold import read

CARRY=ROOT/'data'/'carry'
LAND=ROOT/'data'/'land'
GROUPS=['Original timing','Timing fix','Local controller','Local + Astra','Direct Astra + local']
LABELS=['VLA · original timing','VLA · corrected timing','VLA + local','VLA + local + Astra','Direct Astra + local']

def load():
    info=json.loads((CARRY/'interpretation.json').read_text())
    scores={r['group']:r for r in csv.DictReader((CARRY/'by_setup.csv').read_text().splitlines())}
    assert scores['all']['n']=='120' and scores['tracked']['n']=='84'
    return info,scores

def standalone(embed=None):
    info,scores=load()
    clips={}
    def video(name):
        return embed(name,'video/mp4') if embed else 'media/'+name
    for phase,folder in [(4,LAND),(5,CARRY)]:
        data=json.loads((folder/'player.json').read_text())
        outcomes={(r['trial'],r['law']):r for r in csv.DictReader((folder/'diagnosis.csv').read_text().splitlines())}
        for row in data['rows']:
            key=row['trial']+'.'+row['arm']
            r=outcomes[row['trial'],row['arm']]
            row['untouched']=int(r['verified_clean_without_recontact'] or 0)
            item=data['clips'][key]
            item['row']=row
            clips[row['trial']+'.'+str(phase)+'.'+row['arm']]=item
    assert len(clips)==240
    media=[{m:video(folder+'/'+m+'-'+law+'.mp4') for m in 'PNX'} for law in ('fixed','adaptive') for folder in ('land','carry')]
    view=dict(clips=clips,media=media,start=info['start'],at=info['at'],focus=info['focus'])
    cards=''
    for i,name in enumerate(['Fixed grip','Fixed grip','Adaptive grip','Adaptive grip']):
        label=f'Phase {4+i%2}'
        cards+=f'<article><h3><small>{label}</small><span class="title" id="title{i}">{name}</span></h3><canvas id="c{i}" width="256" height="256" aria-label="{label} {name} camera"></canvas><div><b id="s{i}"></b><span id="f{i}"></span><em id="r{i}"></em></div></article>'
    stages=''
    for label,k in [('Lifted','s20_lifted'),('Passed the two-second hand check','hold_pass'),('Entered the landing zone','arrived'),('Started lowering','lowering'),('Commanded opening','opened'),('Verified finger clearance','clear'),('Placed, including spills or tips','s20_placed'),('Clean by 12 s','s12_clean'),('Clean by 20 s','s20_clean'),('Clean with verified release','controlled20'),('Verified with no later touch','untouched')]:
        vals=[scores[law]['p'+str(phase)+'_'+k] for law in ('fixed','adaptive') for phase in (4,5)]
        stages+='<tr><td>'+label+'</td>'+''.join('<td>'+v+' / 42</td>' for v in vals)+'</tr>'
    theme=read('guide-base.html').split('<style>')[1].split('strong,b{')[0]
    page=read('carry.html')
    for key,value in {'_STYLE_':read('force.css').replace('_THEME_',theme)+read('carry.css'),'_JS_':read('carry.js'),
        '_PAIR_':video('carry/coral-cup.mp4'),'_HF_':HF,'_CARDS_':cards,'_STAGES_':stages,'_DATA_':json.dumps(view,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'),
        **{'_'+k.upper()+'_':info[k] for k in ('lead','finding','next','match','cost','live')}}.items():
        assert key in page,key
        page=page.replace(key,value)
    return page

def chapter(embed):
    info,scores=load()
    photo=embed('carry/story.jpg','image/jpeg')
    body=''
    for j,(k,label) in enumerate(zip(GROUPS,LABELS)):
        q=scores[k]
        def series(metric):
            return ' → '.join(q['p'+a+'_'+metric] for a in '45')
        vals=[label,q['n'],series('s12_clean'),series('s20_clean'),series('controlled20') if j>1 else '—',series('untouched') if j>1 else '—']
        body+='<tr>'+''.join(f'<td>{n}</td>' for n in vals)+'</tr>'
    return f"""<section id="carry" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 10 of 10 &nbsp; · &nbsp; Phase 5</div>
<h2>Can the hand leave cleanly?</h2></div><p>{info['lead']}</p></div>
<p class="grOverview">We tried 240 scripted transfers locally. The selected controller grips lower, eases into motion, checks for a stable grip after braking and keeps its fingers spread as it leaves. We then reran the models with the same six moving starts. No weights changed.</p>
<figure><img src="{photo}" alt="Camera frames from matched Phase 4 and Phase 5 attempts."/><figcaption>{info['caption']}</figcaption></figure>
<h3>Phase 4 → Phase 5 · Same starts and deadlines</h3>
<div class="grTable"><table><thead><tr><th>Setup</th><th>Runs each</th><th>Clean 12 s</th><th>Clean 20 s</th><th>Verified</th><th>No retouch</th></tr></thead><tbody>{body}</tbody></table></div>
<p class="grNote">Clean means upright on blue with no tip, drop or bead loss. Verified adds deliberate lowering, opening and finger clearance. No retouch adds zero later contact until the trial ends. Both checks use 20 seconds and require the local controller. Rows pool both grip settings where applicable.</p>
<div class="grNotes"><p><b>Object differences.</b> {info['finding']}</p><p><b>Grip choice.</b> {info['match']}</p></div>
<p>{info['next']}</p>
<p class="ref"><a href="{HF}/blob/main/carry/README.md">Test design ↗</a> &nbsp; · &nbsp; <a href="{HF}/resolve/main/carry/results/phase45.csv">Matched scores ↗</a></p>
<div class="readnext screenonly"><a href="carry.html">Replay both phases ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
