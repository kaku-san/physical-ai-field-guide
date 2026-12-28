"""Generate self-contained matched-trial lessons from the verified score export."""
import json
from pathlib import Path
from html import escape

ROOT=Path(__file__).resolve().parent.parent
HF='https://huggingface.co/kakusanjain/robot-manipulation-bench'
def tab(headers,rows):
    head=''.join('<th>'+escape(k)+'</th>' for k in headers)
    body=''.join('<tr>'+''.join('<td>'+escape(str(v))+'</td>' for v in r)+'</tr>' for r in rows)
    return f'<table class="st bNums"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>'

def player(which,labels,embed,data):
    events=data['reviews'][which]
    arms={'astra':('tuned','Tuned Versal')} if which=='cafe' else {'versal_astra':('versal','Versal'),'pi05_astra':('pi05','π0.5')}
    result='clean' if which=='cafe' else 'success'
    counts={(r['arm'],r['row']):[r[result],r['steps']] for r in data[which]}
    cases={a:dict(label=label, solo=[counts[orig,i] for i in range(6)], guided=[counts[a,i] for i in range(6)])
           for a,(orig,label) in arms.items()}
    for a in cases:
        assert any(e.get('arm','astra')==a and e['step']==0 and len(e['rows'])==6 for e in events)
    def describe(key,i):
        if which=='libero':
            where='drawer' if i<3 else 'bottle'
            r,=[row for row in data[where] if row['arm']==key and row['row']==i]
            if i<3:
                return f"opened {r['max_open_cm']:.2f} cm at most, finished at {r['final_open_cm']:.2f} cm"
            contact="both fingers touched" if r['both_fingers'] else "no simultaneous contact"
            return f"{contact}, peak rise {100*r['max_height_gain_m']:.1f} cm"
        r,=[row for row in data['cafe'] if row['arm']==key and row['row']==i]
        status=next((text for metric,text in [('clean','clean transfer'),('placed','placed with a fault'),('lifted','lifted'),('grasped','both fingers touched')] if r[metric]),'no two-finger grasp')
        if not r['grasped']:
            gap,=[v for v in data['approach'] if v['arm']==key and v['row']==i]
            return f"{status}, closest to the example grip was {gap['min_tcp_to_demo_grip_cm']:.1f} cm at step {gap['nearest_step']} in replay"
        return f"{status}, peak rise {r['peak_lift_cm']:.1f} cm"+(f", {r['lost']} beads lost" if i>=3 and r['lifted'] else '')
    for a,(orig,_) in arms.items():
        cases[a]['observations']=[[describe(key,i) for key in (orig,a)] for i in range(6)]
    raw=escape(json.dumps(dict(cases=cases,events=events,labels=labels),ensure_ascii=False,separators=(',',':')),quote=True)
    model_select=''.join(f'<option value="{key}">{name} + Astra</option>' for key,(_,name) in arms.items())
    show_model=' hidden' if len(arms)==1 else ''
    folder='libero-results' if which=='libero' else 'series'
    url=embed(which+'-trials.mp4','video/mp4')
    poster=embed(which+'-trials.jpg','image/jpeg')
    second=16.3 if which=='libero' else 13.3
    return f'''<div class="screenonly pairedPlayer">
    <div class="bBar"><span class="label">Watch all three starts</span>
    <div class="choice" role="group" aria-label="Play a task">
    <button type="button" data-time="0">{labels[0]}</button>
    <button type="button" data-time="{second}">{labels[1]}</button></div></div>
    <video aria-label="{which} paired trials" width="{1774 if which=='libero' else 1440}" height="1190" preload="none" playsinline controls poster="{poster}" src="{url}"></video>
    <p class="fine">Each row uses one starting position. The columns share a clock. Playback skips the pauses for planning and inference.</p>
    <div class="reviewDesk" data-audit="{raw}">
      <div class="bBar"><h3>What did Astra tell the robot?</h3>
      <div class="reviewOpts"><label{show_model}>Model <select class="auditModel">{model_select}</select></label>
      <label>Start <select class="auditRow"><option>0</option><option>1</option><option>2</option></select></label></div></div>
      <p class="auditScore"></p><p class="auditMetric"></p>
      <div class="reviewSteps" role="group" aria-label="Jump to the reviewed camera step"></div>
      <div class="reviewDetail"><span class="auditWhen label"></span><p class="auditWords"></p><p class="auditAct"></p></div>
      <p class="fine">Select a step to pause the replay at that review. <a class="auditFrame" data-root="{HF}/blob/main/{folder}/" target="_blank" rel="noopener">Open the original camera sheet ↗</a></p>
    </div></div>
    <figure class="printonly"><img class="bFull" src="{poster}" alt="{which} trials, one starting scene across all columns"></figure>'''

def wins(a,b):
    assert a.keys()==b.keys() and len(a)==6
    return (sum(b[k] and not a[k] for k in a),sum(a[k] and not b[k] for k in a))

def change_text(a,b):
    better,worse=wins(a,b)
    return f"{better} gain{'s' if better!=1 else ''}, {worse} loss{'es' if worse!=1 else ''}"

def overview():
    grid=json.loads((ROOT/'data/coverage.json').read_text())
    head=''.join('<th scope="col">'+escape(x)+'</th>' for x in ['Controller','Mode',*grid['columns']])
    body=[]
    for label,mode,*scores in grid['lines']:
        assert len(scores)==len(grid['columns'])
        cells=[]
        for score in scores:
            color={'—':'empty','0/3':'miss','3/3':'pass'}.get(score,'partial')
            value='<span aria-label="Untested">—</span>' if score=='—' else escape(score)
            cells.append(f'<td class="{color}">{value}</td>')
        body.append(f'<tr><th scope="row">{escape(label)}<small class="mobileMode">{escape(mode)}</small></th><td>{escape(mode)}</td>{"".join(cells)}</tr>')
    return f'<div class="gridScroll" tabindex="0" role="region" aria-label="Results by model and task"><table class="coverage"><thead><tr>{head}</tr></thead><tbody>{"".join(body)}</tbody></table></div>'

def build(embed):
    data=json.loads((ROOT/'data/paired.json').read_text())
    lib=data['libero']
    cafe=data['cafe']
    assert len(lib)==len(cafe)==24
    groups={'versal':'Versal-9B','versal_astra':'Versal + Astra','pi05':'π0.5-LIBERO','pi05_astra':'π0.5 + Astra'}
    cgroups={'base':'Stock Versal-9B','tuned':'Tuned Versal-9B','astra':'Tuned + Astra','skill':'Café routine'}
    def collect(rows,keys,measure):
        d={k:{r['row']:r[measure] for r in rows if r['arm']==k} for k in keys}
        assert all(set(v)==set(range(6)) for v in d.values())
        return d
    l=collect(lib,groups,'success')
    c=collect(cafe,cgroups,'clean')
    def sums(d):
        return [f"{sum(d[i] for i in sel)} / {len(sel)}" for sel in [range(3),range(3,6),range(6)]]
    ink,=[r for r in json.loads((ROOT/'data/coverage.json').read_text())['lines'] if r[0]=='Inkling C1']
    assert ink[3:5]==['3/3','3/3']
    comparison=tab(['Policy','Drawer','Bottle','Total','Comparison'],[
        [name,*sums(l[k]),change_text(l[k[:-6]],l[k]) if k.endswith('_astra') else 'Solo baseline'] for k,name in groups.items()]+[['Inkling C1 · replay','3 / 3','3 / 3','6 / 6','Recorded actions']])
    learned=[]
    for k,label in cgroups.items():
        rows=[r for r in cafe if r['arm']==k]
        learned.append([label,*sums(c[k]),f"{sum(r['grasped'] for r in rows)} / 6",f"{sum(r['lifted'] for r in rows)} / 6"])
    results=tab(['Policy','Bottle','Cup','Clean','Grasps','Lifts'],learned)
    template=(ROOT/'src/paired.html').read_text()
    for key,value in {'_COVERAGE_':overview(),'_LIB_TABLE_':comparison,'_CAFE_TABLE_':results,'_HF_':HF,
           '_LIB_TAKE_':escape(data['libero_note']),'_CAFE_TAKE_':escape(data['cafe_note']),
           '_CAFE_DELTA_':change_text(c['tuned'],c['astra']),
           '_LIB_PLAYER_':player('libero',('Drawer','Bottle'),embed,data),
           '_CAFE_PLAYER_':player('cafe',('Bottle','Cup'),embed,data)}.items():
        template=template.replace(key,value)
    return template


def challenge(embed):
    import csv
    d = ROOT / 'data' / 'challenge'
    with (d/'summary.csv').open(encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    with (d/'grips.csv').open(encoding='utf-8') as f:
        controls = list(csv.DictReader(f))
    assert [x['mode'] for x in rows]==list('ABCD')
    assert [int(x['clean']) for x in rows]==[4,6,1,0]
    labels = ['A · Fixed geometry','B · Astra direct','C · π0.5 solo','D · π0.5 + Astra']
    table = tab(['Controller','Grasps','Lifts','Bottles','Cups','Clean','Beads lost'],[
        [k,x['grasp']+'/6',x['lift']+'/6',x['bottles']+'/3',x['cups']+'/3',x['clean']+'/6',x['beads_lost_all']+'/84']
        for k,x in zip(labels,rows)])
    agent = [dict(b,fixedZ=a['target_z_mm'],fixedPass=a['clean']=='True')
             for a,b in zip(controls[:6],controls[6:]) if a['case']==b['case'] and a['mode']=='A' and b['mode']=='B']
    assert len(agent)==6
    items = ['Short amber bottle','Tall blue bottle','Wide plum bottle','Coral cup','Jade cup','Ivory cup']
    menu = ''.join(f'<option value="{i}">{x["case"]} · {items[i]}</option>' for i,x in enumerate(agent))
    return ((ROOT/'src'/'challenge.html').read_text()
            .replace('_FOUR_MENU_', menu).replace('_FOUR_TABLE_',table)
            .replace('_FOUR_DATA_',json.dumps(agent)).replace('_HF_',HF)
            .replace('_FOUR_STILL_',embed('challenge.jpg','image/jpeg'))
            .replace('_FOUR_FILM_',embed('challenge.mp4','video/mp4')))
