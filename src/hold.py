"""Create a small guide chapter and a separate two-film comparison."""
import json,csv
from .paired import ROOT, HF

def read(name):
    return (ROOT/'src'/name).read_text(encoding='utf-8')

def results():
    d=ROOT/'data'/'hold'
    data=json.loads((d/'checks.json').read_text())
    by={g['controller']:g for g in data['by_group']}
    assert data['pairs']==78 and by['guarded']['n']==42 and by['unchanged']['n']==36
    return data,by

def readout():
    return json.loads((ROOT/'data'/'hold'/'stability.json').read_text())

def lead(g):
    a=readout()['groups']['all']
    return (f"<b>{a['hold_pass']} of 42</b> trials passed the two-second hold. "
        f"Across these same starts, clean deliveries by 20 seconds went from "
        f"<b>{g['before20_clean']} to {g['now20_clean']}</b>. Compare the same starting scenes below.")

def standalone(embed=None):
    data,by=results()
    g=by['guarded']
    d=dict(events=data['events'],groups=data['by_group'],hub=HF,video={})
    for tag,folder in [('old','grip'),('new','hold')]:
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
    root=ROOT/'data'/'hold'
    d['profiles']=json.loads((root/'profiles.json').read_text())
    with (root/'warnings.csv').open() as stream:
        d['alerts']=list(csv.DictReader(stream))
    with (root/'stability.csv').open() as stream:
        d['episodes']=list(csv.DictReader(stream))
    st=readout()
    a=st['groups']['all']
    assert len(d['profiles'])==78
    funnel=''
    for k,label in [('p2_proof','Verified the lift'),('hold_pass','Held for 2 seconds'),('slow','Reached 20% limit'),('medium','Reached 50% limit'),('full','Reached 100% limit'),('p2_clean','Delivered cleanly')]:
        v=a[k]
        funnel+=f'<div><span>{label}</span><i style="--n:{100*v/42:.3f}%"></i><b>{v}</b></div>'
    rates=''
    for rate in st['speeds'][1:]:
        speed=rate['hand_median_mm_s']
        txt='—' if speed is None else f'{speed:.1f} mm/s'
        vals=[['','20%','50%','100%'][rate['stage']],rate['trials'],rate['ticks'],txt]
        rates+='<tr>'+''.join(f'<td>{v}</td>' for v in vals)+'</tr>'
    rows=''
    for k in ['N2','N3','P2','P3','X2','X3','A']:
        r=st['groups'][k]
        vals=['Astra' if k=='A' else d['models'][k[0]],'Direct + tracker' if k=='A' else 'Tracker' if k[1]=='2' else 'Tracker + Astra']
        for col in ['proof','level_2s','item_still_2s']:vals.append(str(r['p1_'+col])+' → '+str(r['p2_'+col]))
        vals.extend(r[q] for q in ('hold_pass','warned','full'))
        rows+='<tr>'+''.join(f'<td>{w}</td>' for w in vals)+'</tr>'
    theme=read('guide-base.html').split('<style>')[1].split('strong,b{')[0]
    text=read('hold.html')
    result=(f"{a['p2_proof']} trials passed the short lift test. {a['lost_before_pass']} lost a grip during the stationary hold. "
            f"By the primary deadline of 12 seconds clean deliveries went from {g['before12_clean']} to {g['now12_clean']}. "
            f"The three cups lost {g['before20_lost']} beads across all Phase 1 attempts here and {g['now20_lost']} in Phase 2. "
            f"The arm can also save beads by leaving a cup on its starting table.")
    leads=st['leads']
    alerts=(f"{len(d['alerts'])} warnings occurred in {a['warned']} trials. "
            f"{leads.get('before first gap',0)} came before a finger lost contact with the object. "
            f"{leads.get('at or after first gap',0)} came at or after the first gap. "
            f"In {leads.get('no gap observed',0)} cases we saw no gap before lowering or the end of the attempt. A warning can occur more than once per trial.")
    iso=("In a separate local check we replayed the first verified pickup in 34 earlier trials. Fourteen started close enough for comparison. "
        "Thirteen lost contact, height or level while holding still. The tall blue bottle survived all three follow-up tests. "
        "It traveled 260 mm under a faster command and 131 mm under the gradual one in 2.25 seconds. These scripted checks are excluded from the scores.")
    with (root/'summary.csv').open() as stream:
        latency={r['controller']:r['prediction_ms'] for r in csv.DictReader(stream)}
    rows_ms=''
    for k in 'PNX':
        if not latency.get(k+'3'):continue
        cells=[d['models'][k],10 if k=='P' else 50]+[f'{float(latency[k+t]):,.1f} ms' for t in '0123']
        rows_ms+='<tr>'+''.join(f'<td>{v}</td>' for v in cells)+'</tr>'
    first=st['first_failures']['2']
    total=sum(first.values())
    tied=sum(v for k,v in first.items() if '+' in k)
    first_line=f"Across {total} verified grips including retries, the first issue was tilt in {first.get('tilt',0)}, contact loss in {first.get('finger',0)} and low height in {first.get('height',0)}. In {tied}, multiple limits failed together."
    for key,value in {'_LATENCY_':rows_ms,'_FIRST_':first_line,'_LEAD_':lead(g),'_STYLE_':read('hold.css').replace('_THEME_',theme),'_JS_':read('hold.js'),
        '_DATA_':json.dumps(d,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'),'_HF_':HF,
        '_FUNNEL_':funnel,'_FINDING_':f"{a['p2_level_2s']} stayed level for two seconds",
        '_FINDTEXT_':result,'_RATES_':rates,'_HOLDROWS_':rows,'_WARNING_':f"Early warning in {a['early']} trials",
        '_ALERTTEXT_':alerts,'_DIAGNOSTIC_':iso}.items():
        assert key in text
        text=text.replace(key,value)
    return text

def chapter(embed):
    _,by=results()
    g=by['guarded']
    st=readout()
    a=st['groups']['all']
    rows=''
    for k,label in [('all_0','Original timing'),('all_1','Revised timing'),('all_2','VLA + tracker'),('all_3','VLA + tracker + Astra'),('A','Direct Astra + tracker')]:
        r=by[k]
        h=st['groups'].get(k[-1])
        def diff(f):
            return str(r['before'+f])+' → '+str(r['now'+f])
        vals=[label,r['n'],diff('20_stable_lift'),h['hold_pass'] if h else '—',h['full'] if h else '—',diff('12_clean'),diff('20_clean')]
        rows+='<tr>'+''.join(f'<td>{w}</td>' for w in vals)+'</tr>'
    photo=embed('hold/story.jpg','image/jpeg')
    return f"""<section id="hold" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 7 of 7 &nbsp; · &nbsp; Phase 2</div>
<h2>Did it slip before moving?</h2></div><p>{lead(g)}</p></div>
<p class="grOverview">After the short lift, the hand tries to stay within 5 mm of one spot for two seconds. A shift in the contact point, a change in finger spacing or missing contact can trigger a brake. After a pass, the controller raises the sideways command limit from 20% to 50% and then 100%. The planner keeps choosing the route while simulation time advances.</p>
<figure><img src="{photo}" alt="The tall blue bottle holds still, reaches the destination edge, then tips back onto the starting table."/><figcaption>Direct Astra · Tall blue bottle. All three speed stages worked on this grip. The hand opened about 10 cm short of the requested location and began withdrawing with one finger still touching. The bottle tipped.</figcaption></figure>
<h3>Phase 1 → Phase 2 &nbsp; · &nbsp; Same six starts per setup</h3>
<div class="grTable"><table><thead><tr><th>Setup</th><th>Runs</th><th>Level ¼ s</th><th>Held 2 s</th><th>Top limit</th><th>Clean 12 s</th><th>Clean 20 s</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="grNote">Arrows show paired counts. Held 2 s and Top limit are Phase 2 controller checks. Dashes mark unchanged controls. Each VLA row pools six starts each for π0.5, Versal-9B and Versal-16B. Direct Astra runs once per start. Level requires two fingers, a lift above 25 mm and tilt below 15°.</p>
<div class="grNotes"><p><b>When the grip broke.</b> {a['p2_proof']} of 42 passed the short lift. {a['lost_before_pass']} trials lost a grip while holding still. Only one grip reached the travel test.</p>
<p><b>Did the warning help?</b> In {a['early']} of {a['warned']} trials with alerts, at least one arrived before contact broke. The brake keeps the fingers closed. It cannot add more grip force.</p></div>
<p class="grNote"><b>One exception.</b> The wide ivory cup later stayed level for 3.90 s with Versal‑16B and Astra. Contact had already broken once. The finger spacing shifted from 76 to about 7 mm, so the brake stayed active.</p>
<p class="grNote"><b>What to try next.</b> Check where the fingers sit and how they resist slip. Before opening, check that the item is well inside the landing area. Before withdrawing, confirm both fingers are clear.</p>
<p class="grNote">One attempt per start, live decisions, simulated touch, and 28 beads per cup limit what we can infer. These tests measure combined controller performance in simulation.</p>
<p class="ref"><a href="{HF}/blob/main/hold/README.md">Experiment notes</a> · <a href="{HF}/resolve/main/hold/results/retention.csv">Hold test</a> · <a href="{HF}/resolve/main/hold/results/warnings.csv">Warning log</a> · <a href="{HF}/resolve/main/hold/results/matched.csv">78 paired trials</a></p>
<div class="readnext screenonly"><a href="hold.html">Compare the two recordings ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
