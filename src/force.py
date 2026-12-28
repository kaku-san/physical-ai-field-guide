"""Build the three-phase replay and learning chapter from the measured results."""
import csv,json
from .paired import ROOT,HF
from .hold import read
P=ROOT/'data'/'force'
GROUPS=[('all_0','Original timing'),('all_1','Corrected timing'),('all_2','VLA + controller'),('all_3','VLA + controller + Astra'),('A','Direct Astra + controller')]

def rows(name):
    with (P/(name+'.csv')).open() as f:
        return list(csv.DictReader(f))

def facts():
    data={r['group']:r for r in rows('three')}
    assert data['guarded']['n']=='42' and data['all']['n']=='78'
    return data,json.loads((P/'interpretation.json').read_text())

def triple(row,metric):
    return ' → '.join(row['p'+str(i)+'_'+metric] or '–' for i in (1,2,3))

def lead(g):
    return (f"With local grip control, <b>{g['p3_level_2s']} of 42</b> trials kept the object level for two seconds after the lift check, "
            f"compared with {g['p2_level_2s']} in Phase 2. Clean deliveries by 20 seconds went from <b>{g['p2_20_clean']} to {g['p3_20_clean']}</b>.")

def standalone(embed=None):
    groups,f=facts()
    g=groups['guarded']
    data=dict(clips=[],media=[],trials={},logs={},events={},decisions={})
    for b in ('grip','hold','force'):
        p=json.loads((ROOT/'data'/b/'player.json').read_text())
        assert len(p['clips'])==78
        data['clips'].append({k:[[v[9],v[3],v[4],v[2],mode] for v,mode in zip(q['values'],q['modes'])] for k,q in p['clips'].items()})
        data['media'].append({m:embed(f'{b}/{m}.mp4','video/mp4') if embed else f'media/{b}/{m}.mp4' for m in 'PNX'})
    for r in rows('triples'):
        data['trials'][r['trial']]={k:(float(v) if v else None) for k,v in r.items() if k.startswith('p')}
    for r in rows('events'):
        data['events'].setdefault(r['trial'],[]).append([r['event'],int(r['step'])-1])
    for r in rows('decisions'):
        cmd=json.loads(r['command'])
        if isinstance(cmd,list):
            desc=f"Direct Astra sent {len(cmd)} timed hand poses. The last request was to {cmd[-1][-1]} the fingers."
        else:
            desc=f"“{cmd['instruction']}” · {cmd['grip'].lower()} · {cmd['pace']*100:.0f}% pace"
        data['decisions'].setdefault(r['trial'],[]).append([int(r['control_tick']),float(r['applied_s']),desc])
    for r in rows('effort'):
        data['logs'].setdefault(r['trial'],[]).append([round(float(r[k]),2) if r[k] else None for k in
            ('target_N','left_normal_before_N','right_normal_before_N','width_before_mm')])
    cards=''.join(f'<article><h3><small>0{i+1}</small>{title}</h3><canvas id="c{i}" width="256" height="256" aria-label="Phase {i+1} simulation"></canvas><div><b id="s{i}"></b><span id="f{i}"></span></div></article>' for i,title in enumerate(['Grip and retry','Hold and brake','Adaptive grip']))
    counts=[('Verified the short lift',g['p3_proof']),('Passed the controller hold',g['p3_hold_pass']),
            ('Requested lateral travel',g['p3_slow']),('Started lowering',f['lower']),
            ('Commanded opening',g['p3_open']),('Confirmed fingers clear',g['p3_clear']),('Clean transfer by 20 s',g['p3_20_clean'])]
    funnel=''.join(f'<div class="count"><span>{label}</span><b>{value} / 42</b></div>' for label,value in counts)
    theme=read('guide-base.html').split('<style>')[1].split('strong,b{')[0]
    source=read('force.html')
    for key,value in {'_STYLE_':read('force.css').replace('_THEME_',theme),'_JS_':read('force.js'),'_HF_':HF,
        '_LEAD_':lead(g),'_CARDS_':cards,'_DATA_':json.dumps(data,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'),
        '_FUNNEL_':funnel,'_ISO_':f['isolated'],'_NEXT_':f['next'],'_LIVE_':f['live'],'_COST_':f['cost']}.items():
        assert key in source
        source=source.replace(key,value)
    return source

def chapter(embed):
    groups,f=facts()
    g=groups['guarded']
    photo=embed('force/story.jpg','image/jpeg')
    body=''
    for code,label in GROUPS:
        r=groups[code]
        vals=[label,r['n'],triple(r,'one_second'),triple(r,'level_2s') if code not in ('all_0','all_1') else '–',
                triple(r,'12_clean'),triple(r,'20_clean')]
        body+='<tr>'+''.join(f'<td>{n}</td>' for n in vals)+'</tr>'
    return f"""<section id="force" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 8 of 8 &nbsp; · &nbsp; Phase 3</div>
<h2>Can a lighter grip help?</h2></div><p>{lead(g)}</p></div>
<p class="grOverview">Think of picking up a cup. First center the fingers on its sides. Increase the squeeze a little if the cup slips. When you put it down, wait until both fingers have cleared it. We gave the local controller those three jobs. The models still had to request the trip across the gap.</p>
<figure><img src="{photo}" alt="Three moments in the live jade cup test with direct Astra."/><figcaption>{f['caption']}</figcaption></figure>
<h3>Phase 1 → Phase 2 → Phase 3 &nbsp; · &nbsp; Same starts each time</h3>
<div class="grTable"><table><thead><tr><th>Setup</th><th>Runs</th><th>Level 1 s</th><th>Level 2 s</th><th>Clean 12 s</th><th>Clean 20 s</th></tr></thead><tbody>{body}</tbody></table></div>
<p class="grNote">Level means both fingers touch, base above 25 mm and tilt below 15°. One second can occur anywhere. Two seconds starts at lift verification, which the first two rows lack. Each VLA row pools π0.5-LIBERO and Versal-9B and 16B. Direct Astra runs once per scene. A cup carries 28 beads.</p>
<div class="grNotes"><p><b>Opening the fingers.</b> {f['release']}</p><p><b>Testing force alone.</b> {f['isolated']}</p></div>
<p>{f['next']}</p>
<p class="ref"><a href="{HF}/blob/main/force/README.md">Method and trial logs ↗</a> &nbsp; · &nbsp; <a href="{HF}/resolve/main/force/results/three.csv">All three phases ↗</a></p>
<div class="readnext screenonly"><a href="force.html">Compare all three recordings ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
