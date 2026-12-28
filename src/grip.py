"""Create a small guide chapter and a separate two-film comparison."""
import json,csv
from .paired import ROOT, HF

def read(name):
    return (ROOT/'src'/name).read_text(encoding='utf-8')

def results():
    d=ROOT/'data'/'grip'
    data=json.loads((d/'checks.json').read_text())
    by={g['controller']:g for g in data['by_group']}
    assert data['pairs']==78 and by['guarded']['n']==42 and by['unchanged']['n']==36
    return data,by

def lead(g):
    return (f"The new controller held an object level for a quarter-second in <b>{g['now20_stable_lift']}/42</b> attempts, "
        f"compared with {g['before20_stable_lift']}/42 before. Clean deliveries by 20 seconds went from "
        f"<b>{g['before20_clean']}/42 to {g['now20_clean']}/42</b>.")

def standalone(embed=None):
    data,by=results()
    g=by['guarded']
    d=dict(events=data['events'],groups=data['by_group'],hub=HF,video={})
    for tag,folder in [('old','tracking'),('new','grip')]:
        p=json.loads((ROOT/'data'/folder/'player.json').read_text())
        assert len(p['clips'])==78
        d.update(models=p['models'],scenes=p['scenes'])
        d[tag]=dict(clips={k:{'values':v['values'],'row':v['row']} for k,v in p['clips'].items()})
        d['video'][tag]={m:embed(folder+'/'+m+'.mp4','video/mp4') if embed else f'media/{folder}/{m}.mp4' for m in p['models']}
        d[tag]['decisions']={}
        with (ROOT/'data'/folder/'decisions.csv').open() as stream:
            for row in csv.DictReader(stream):
                d[tag]['decisions'].setdefault(row['trial'],[]).append(dict(
                     tick=int(row['control_tick']),used=float(row['applied_s']),seen=int(row['observed_tick']),
                     response=float(row['next_plan_s']) if row['next_plan_s'] else None,cmd=json.loads(row['command'])))
    for k,v in d['new']['clips'].items():
        assert d['old']['clips'][k]['row']['initial']==v['row']['initial']
    funnel=''
    for k,label in [('rescan','Searched again'),('reclosed','Tried closing again'),('repinched','Both fingers held'),('reverified','Passed a new lift test'),('clean_after_reclose','Delivered cleanly')]:
        v=g[k]
        funnel+=f'<div><span>{label}</span><i style="--n:{100*v/max(1,g["rescan"]):.3f}%"></i><b>{v}</b></div>'
    theme=read('guide-base.html').split('<style>')[1].split('strong,b{')[0]
    text=read('grip.html')
    result=(f"{g['verified']} passed the short grip check. {g['contact_loss']} triggered a grip failure during transport or lowering. "
            f"Across all 42, one-second level holds went from {g['before_one_second']} to {g['now_one_second']}. "
            f"The primary 12-second score went from {g['before12_clean']} to {g['now12_clean']} clean deliveries.")
    for key,value in {'_LEAD_':lead(g),'_STYLE_':read('grip.css').replace('_THEME_',theme),'_JS_':read('grip.js'),
        '_DATA_':json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'),'_HF_':HF,
        '_FUNNEL_':funnel,'_FINDING_':f"{g['gained20_clean']} clean deliveries gained, {g['lost20_clean']} lost",
        '_FINDTEXT_':result}.items():
        assert key in text
        text=text.replace(key,value)
    return text

def chapter(embed):
    _,by=results()
    g=by['guarded']
    rows=''
    for k,label in [('all_0','Original timing'),('all_1','Revised timing'),('all_2','VLA + tracker'),('all_3','VLA + tracker + Astra'),('A','Direct Astra + tracker')]:
        r=by[k]
        def diff(f):
            return str(r['before'+f])+' → '+str(r['now'+f])
        vals=[label,r['n'],diff('20_stable_lift'),diff('_one_second'),diff('12_clean'),diff('20_clean')]
        rows+='<tr>'+''.join(f'<td>{w}</td>' for w in vals)+'</tr>'
    photo=embed('grip/story.jpg','image/jpeg')
    return f"""<section id="grip" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 6 of 6 &nbsp; · &nbsp; Phase 1</div>
<h2>Can a second grip save a delivery?</h2></div><p>{lead(g)}</p></div>
<p class="grOverview"><b>The change.</b> After tracking centers the hand, both fingers must feel contact. The hand lifts straight up to check the hold before moving sideways. If the test fails or contact vanishes, the hand reopens, searches the source table and can try twice more. A VLA or direct Astra still chooses the route across the gap.</p>
<figure><img src="{photo}" alt="Three moments from direct Astra moving the plum bottle, showing a second retry, a passed lift test and contact loss."/><figcaption>Direct Astra · Wide plum bottle. The third grip passed at 14.05 seconds. Contact was lost 0.40 seconds later. Captured frames are shown to the nearest quarter-second.</figcaption></figure>
<h3>Previous → Phase 1 &nbsp; · &nbsp; Matched starts</h3>
<div class="grTable"><table><thead><tr><th>Setup</th><th>Runs</th><th>Level ¼ s</th><th>Level 1 s</th><th>Clean by 12 s</th><th>Clean by 20 s</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="grNote">Level means two fingers on the object, base above 25 mm and tilt under 15°. Each VLA row pools six starts each for π0.5, Versal-9B and Versal-16B. Direct Astra runs once per start. The first two rows repeated the unchanged controls. The last three received the new checks.</p>
<div class="grNotes"><p><b>Recovery.</b> Of 42 runs with the new checks, {g['reclosed']} tried another closure, {g['reverified']} passed a repeat test and {g['clean_after_reclose']} delivered cleanly after retrying.</p>
<p><b>Limits.</b> These rules use simulated contact readings. The three motion models kept their existing weights. One attempt per start and 28 beads per cup limit what we can say about real coffee.</p></div>
<p class="grNote"><b>Who built it?</b> We wrote the new rules on top of the project's existing tracker. Robotiq already offers an automatic finger adjustment. Earlier researchers also trained robots to regrasp using vision and touch. Here, our own simulation supplies contact heights. A fresh camera search finds the object after a miss.</p>
<p class="grNote"><b>What to test next.</b> Compare a stationary hold after the lift against a slow carry from the same start. If contact fails while the hand is still, changing the route alone is unlikely to help.</p>
<p class="ref"><a href="{HF}/blob/main/grip/README.md">Experiment notes and films</a> · <a href="{HF}/resolve/main/grip/results/matched.csv">Matched results</a> · <a href="https://arxiv.org/abs/1805.11085">Earlier regrasp research</a> · <a href="https://blog.robotiq.com/hubfs/support-files/2F-85_2F-140_UR_PDF_2026-03-17.pdf#page=64">Robotiq manual</a></p>
<div class="readnext screenonly"><a href="grip.html">Compare both recordings ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
