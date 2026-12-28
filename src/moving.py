"""Offline comparison of native MuJoCo camera frames from the moving tabletop."""
from html import escape
from pathlib import Path
import json
from .paired import HF,ROOT

def build(embed):
    data=json.loads((ROOT/'data/moving/player.json').read_text())
    roster=[s["code"] for s in data["summary"]]
    assert all(s["attempts"]==6 for s in data['summary'])
    assert all(k+'-'+c in data['results'] for c in data['items'] for k in roster)
    tables=[]
    for row in data["summary"]:
        k=row['code']
        def value(name):
            a,b=[row[t+'s_'+name] for t in ['12','20']]
            return f'<td data-early="{a}" data-late="{b}">{a}</td>'
        delay=row['first_agent_decision_median_s']
        timing=f'{delay:.2f} s' if delay is not None else '—'
        tables.append(f'<tr data-code="{k}"><th scope="row"><b>{k}</b> {escape(data["names"][k])}</th>'+''.join(value(x) for x in ['grasped','lifted','placed','clean','lost'])+
                      f'<td>{row["20s_clean"]}</td><td>{timing}</td></tr>')
    data['order']=''.join(roster)
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    media=''.join(f'<script type="application/octet-stream" id="movingClip{k}">{embed("moving/"+k+".mp4","video/mp4")}</script>' for k in roster)
    return (ROOT/'src/moving.html').read_text().replace('_HF_',HF).replace('_MOVIE_DATA_',raw).replace('_MOVIE_SOURCES_',media).replace('_NEW_TABLE_',''.join(tables)).replace('_NUM_SCENES_',str(6*len(roster)))

def replays():
    """Small local player for a checkout with media/moving next to replays.html."""
    template=(ROOT/'src/guide-base.html').read_text()
    css=template.split('<style>',1)[1].split('</style>',1)[0]
    css+=''.join((ROOT/'src'/f).read_text() for f in ('bowl.css','paired.css','moving.css'))
    section=build(lambda name,mime:'media/'+name)
    section=section.replace('href="#challenge"','href="index.html#challenge"').replace('href="#tracking"','href="index.html#tracking"')
    section=section.replace('Benchmark lab &nbsp; / &nbsp; 4 of 5','Robot manipulation benchmark')
    script=(ROOT/'src/moving.js').read_text()
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            '<title>Moving tabletop · Robot manipulation benchmark</title><style>'+css+
            '#moving{margin:0;padding:28px 0 55px;border:0}.printonly{display:none}</style></head>'
            '<body><main>'+section+'</main><script>'+script+'</script></body></html>')
