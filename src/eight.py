"""Generate the guide and synchronized Phase 8 replays from verified records."""
from .paired import ROOT,HF
import csv,json,statistics
from html import escape
from pathlib import Path
DIR=ROOT/'data'/'eight'
TITLES=dict(B0='Amber bottle',B1='Blue bottle',B2='Plum bottle',B3='Cobalt bottle · 350 g',B4='Cobalt bottle · 150 g',B5='Cobalt bottle · 550 g',B6='Green bottle',B7='Violet bottle',B8='Bronze bottle',C0='Coral cup',C1='Jade cup',C2='Ivory cup',C3='Ocean cup',C4='Cherry cup',C5='Honey cup',C6='Lilac cup',C7='Teal cup',C8='Rose cup')
MODELS={'P':'π0.5-LIBERO','N':'Versal-9B','X':'Versal-16B'}
def data(k):return json.loads((DIR/(k+'.json')).read_text())
def rows(k):
    with (DIR/(k+'.csv')).open() as f:return list(csv.DictReader(f))
def calculate():
    info=data('story')
    shots=data('player')['scenes']
    ds={r['run_id']:r for r in rows('diagnostics')}
    matrix=[dict(r,**{k:v for k,v in ds[r['run_id']].items() if k not in r}) for r in rows('matrix')]
    fits=[]
    for k,n in MODELS.items():
        v=data('fits')[k]
        before=v['velocity_mse_before'];after=v['selected']['validation_mse']
        lat=statistics.median([float(r['median_ms']) for r in matrix if r['condition']==k+'T2'])
        fits.append([n,format(v['trainable'],','),f'{before:.4f}',f'{after:.4f}',f'{100*(1-after/before):.1f}%',f'{lat:.0f} ms'])
    order=sorted(shots,key=lambda s:(int(s[1:])<6,s[0],int(s[1:])))
    assert len(order)*13==len(matrix) and info['first'] in shots
    return dict(list=order,first=info['first'],model=info['model'],player=shots,titles=TITLES,rows=matrix,fits=fits,hf=HF)
def standalone(embed):
    doc=calculate()
    def src(s):return (ROOT/'src'/('eight.'+s)).read_text()
    style=(ROOT/'src/guide-base.html').read_text().split('<style>')[1].split('strong,b{')[0]+src('css').split('_THEME_')[1]
    sources=''.join('<script type="text/plain" id="video-'+s+'">'+embed('eight/'+s+'.mp4','video/mp4')+'</script>' for s in doc['list'])
    page=src('html')
    fields={k:escape(v)for k,v in data('story').items()if k in ('lead','learning','example','timing','astra','cost','takeaway')}
    fields.update(style=style,js=src('js'),hf=HF,data=json.dumps(doc,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'),sources=sources)
    for n,v in fields.items():
        sym='_'+n.upper()+'_'
        assert sym in page,sym
        page=page.replace(sym,v)
    return page

def chapter(embed):
    info=data('story')
    scores={(r['subset'],r['condition']):r for r in rows('summary')if r['item']=='both'}
    def value(c,q='strict',s='new'):
        v=scores[s,c]
        return v[q]+'/'+v['n']
    body=repeat=''
    for k,n in MODELS.items():
        cells=[n]+[value(k+cfg)for cfg in ['B2','B3','T2','T3']]
        body+='<tr>'+''.join('<td>'+item+'</td>'for item in cells)+'</tr>'
        cells=[n]+[value(k+cfg,'strict','repeat') for cfg in ['B2','B3','T2','T3']]
        repeat+='<tr>'+''.join('<td>'+item+'</td>'for item in cells)+'</tr>'
    return f"""<section id="eight" class="piece">
<div class="chap"><div><div class="eyebrow">Benchmark lab &nbsp; / &nbsp; 13 of 13 &nbsp; · &nbsp; Phase 8</div>
<h2>Can a robot learn from its best runs?</h2></div><p>{escape(info['lead'])}</p></div>
<p class="grOverview">We kept the local controller and the grip setting fixed. We used 17 successful Phase 7 demonstrations to adjust the final movement layer of each model. Three more examples helped us choose how much to change it. We tested the original 12 scenes and added six that none of the models had practiced in this experiment.</p>
<h3>Verified releases on the six new starts</h3>
<div class="grTable"><table><thead><tr><th>Motion model</th><th>Base</th><th>Base + Astra</th><th>Tuned</th><th>Tuned + Astra</th></tr></thead><tbody>{body}</tbody></table></div>
<p class="grNote">Local only earned {value('L')} verified releases and {value('L','clean20')} clean landings. A verified release also requires the hand to clear the object without touching it again during the recording. All setups used the same local tracking and release checks.</p>
<h3>Verified releases on the 12 repeat starts</h3>
<div class="grTable"><table><thead><tr><th>Motion model</th><th>Base</th><th>Base + Astra</th><th>Tuned</th><th>Tuned + Astra</th></tr></thead><tbody>{repeat}</tbody></table></div>
<p class="grNote">Local only verified {value('L','strict','repeat')}. We used archived Phase 7 runs for the two base columns here. The new scenes above used fresh runs for every setup. Each setup ran once per scene.</p>
<h3>What changed after training?</h3><p>{escape(info['learning'])}</p>
<h3>Did Astra change the motion?</h3><p>{escape(info['astra'])}</p>
<h3>Watch the lilac cup</h3><p>{escape(info['example'].split(' On the bronze')[0])}</p>
<p>{escape(info['takeaway'])}</p>
<p class="ref"><a href="{HF}/blob/main/eight/README.md">Read the experiment ↗</a> &nbsp; · &nbsp; <a href="{HF}/resolve/main/eight/results/pairs.csv">Matched results ↗</a></p>
<div class="readnext screenonly"><a href="eight.html">Explore all 18 scenes ↗</a><a href="#teams">How the models work ↓</a></div>
</section>"""
