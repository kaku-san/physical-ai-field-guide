"""Build the five-camera viewer and the printed comparison from audited results."""
import csv,json
from html import escape
from .paired import HF,ROOT

def chapter(embed):
    d=ROOT/'data/tracking'
    records=json.loads((d/'player.json').read_text())
    audit=json.loads((d/'audit.json').read_text())
    lesson=json.loads((d/'findings.json').read_text())
    assert audit['trials']==78
    rows=[]
    assert len(records['summary'])==13
    for r in records['summary']:
        k=r['controller']
        assert r['n']==6
        assert all(k+'-'+s in records['clips'] for s in records['scenes'])
        label=records['models'][k[0]] if k!='A' else 'Shared'
        col='A' if k=='A' else str(int(k[-1])+1)
        name=r['condition'].replace('Timing + tracking','Timing + tracker').replace('Tracking + Astra','Tracker + Astra').replace('Direct Astra + tracking','Direct Astra + tracker')
        tds=''.join(f'<td data-sec12="{r["s12_"+key]}" data-sec20="{r["s20_"+key]}">{r["s12_"+key]}</td>' for key in ('grasped','lifted','stable_lift','placed','lost'))
        klass='trBreak' if col in ['1','A'] else ''
        if col in ['4','A']:klass+=' trAgent'
        rows.append(f'<tr data-run="{k}" class="{klass.strip()}"><th scope="row"><span>{escape(label)}</span><small>{col}</small>{escape(name)}</th>'
                   +tds+f'<td>{r["s12_clean"]}/6</td><td>{r["s20_clean"]}/6</td></tr>')
    records['decisions']={}
    with (d/'decisions.csv').open() as f:
        for row in csv.DictReader(f):
            cmd=json.loads(row['command'])
            if isinstance(cmd,list):
                words=f'Astra sent {len(cmd)} timed hand targets. The last target was {cmd[-1][1:4]} mm.'
            else:
                words=f'{cmd["instruction"]} · {cmd["grip"].lower()} · pace {float(cmd["pace"]):.2f}×'
            records['decisions'].setdefault(row['trial'],[]).append(dict(start=float(row['applied_s']),words=words))
    assert sum(map(len,records['decisions'].values()))==audit['decisions']
    raw=json.dumps(records,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    media=''.join(f'<script type="application/octet-stream" id="trMovie{k}">{embed("tracking/"+k+".mp4","video/mp4")}</script>' for k in records['models'])
    return ((ROOT/'src/tracking.html').read_text().replace('_HF_',HF).replace('_TRACK_DATA_',raw)
        .replace('_TRACK_SOURCES_',media).replace('_TRACK_ROWS_',''.join(rows))
        .replace('_TRACK_FINDING_',escape(lesson['summary'])).replace('_TRACK_COVERAGE_',escape(lesson['coverage'])))

def standalone():
    css=(ROOT/'src/guide-base.html').read_text().split('<style>',1)[1].split('</style>',1)[0]
    css+=(ROOT/'src/tracking.css').read_text()
    section=chapter(lambda name,mime:'media/'+name)
    section=section.replace('href="#moving"','href="index.html#moving"').replace('href="#teams"','href="index.html#teams"')
    section=section.replace('Benchmark lab &nbsp; / &nbsp; 5 of 5','Robot manipulation benchmark')
    script=(ROOT/'src/tracking.js').read_text()
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
          '<meta name="viewport" content="width=device-width, initial-scale=1">'
          '<title>Tracking moving objects · Robot manipulation benchmark</title><style>'+css+
          '#tracking{margin:0;padding:26px 0 44px;border:0}.printonly{display:none}</style></head>'
          '<body><main>'+section+'</main><script>'+script+'</script></body></html>')
