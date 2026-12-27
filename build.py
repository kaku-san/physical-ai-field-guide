"""Rebuild the offline guide with Python 3. No network or third-party dependencies."""
import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"
LAB = "https://github.com/kaku-san/versal-sim-lab/blob/4547c9c7775d27e2e5056f3fef09f4ae0b7df533"


def read(name):
    return (SOURCE / name).read_text(encoding="utf-8")


def embed(name, mime):
    return "data:" + mime + ";base64," + base64.b64encode((ROOT / "media" / name).read_bytes()).decode("ascii")


def build():
    guide = read("guide-base.html")

    def change(old, new):
        nonlocal guide
        if guide.count(old) != 1:
            raise ValueError(f"Expected one insertion point for {old[:60]}")
        guide = guide.replace(old, new)

    def before(token, content):
        change(token, content + token)

    change("26 December 2026</div>\n<h1>", "27 December 2026</div>\n<h1>")
    change("Research snapshot · 26 Dec 2026", "Research · 26 Dec 2026 &nbsp; / &nbsp; Bowl lab · 27 Dec 2026")
    change("Measurements are the research teams’ reports, reviewed on 26 December 2026. I did not rerun physical trials.", 'The <a href="#bowl">bowl lab</a> uses our simulation results and Kratik’s recorded actions. Other measurements come from the teams’ reports, reviewed on 26 December 2026. We ran no physical trials.')
    before('<a href="#teams">Planning</a>', '<a href="#bowl">Bowl lab</a>')
    change('<a class="cta" href="#inkling">Explore Kratik’s experiment ↓</a>', '<a class="cta" href="#bowl">Open the bowl lab ↓</a><a href="#inkling">Kratik’s experiment</a>')
    change("then see how Kratik Lodha taught a general AI model to move a virtual arm by writing numbers.", "then compare Kratik’s Inkling with our Versal-9B on the same simulated bowl task.")
    before('<div class="printonly" id="stackbook">', '<p class="readnext screenonly"><a href="#bowl">See layers 4, 7 and 11 in the bowl lab ↓</a></p>')
    before('<button type="button" data-key="29">Bottle on rack</button>', '<button type="button" data-key="0">Black bowl</button>')
    before('<a href="#diagram" data-diag="ink">See the Inkling architecture ↓</a>', '<a href="#bowl">Next · Our bowl lab ↓</a>')
    before('<button type="button" data-pair="ink,p1">Inkling vs π1</button>', '<button type="button" data-pair="ink,v9">Inkling vs Versal 9B</button>')
    before('<a href="#voyager">GPT-Ada vs. 6.3</a>', '<a href="#bowl-tests">Our bowl trials</a>')
    before('<div id="yamtime"></div>', '<p class="screenonly fine">Compare this real desk demo with <a href="#bowl-tests">our simulated bowl test</a>.</p>')
    change("I checked the scores against the published logs.", 'See <a href="#bowl">our bowl comparison</a> and its <a href="' + LAB + '/benchmark/APPROACH.md">measurements</a>.')
    # The lab follows the Inkling chapter and adds four A4 pages.
    guide = re.sub(r'<li><b>([0-9]{2})</b><a href="#',
                   lambda m: m[0].replace(m[1], str(int(m[1])+4)) if int(m[1])>=15 else m[0], guide)
    before('<li><b>19</b><a href="#teams">', '<li><b>15</b><a href="#bowl">Bowl lab · replay</a></li><li><b>16</b><a href="#bowl-height">Timing the grasp</a></li><li><b>17</b><a href="#bowl-tests">Astra and the fingers</a></li>')
    audit = json.loads((ROOT / "data/audit.json").read_text())
    if len(audit["trials"]) != 3:
        raise ValueError("Expected three matched starting scenes")
    # Keep per-step measured heights for the three lines. No predicted values are added.
    for trial in audit["trials"]:
        for k in ("inkling", "old", "solo"):
            if len(trial[k]["height_cm_through_close"]) != trial[k]["first_close"]+1:
                raise ValueError("Incomplete trace")
    before('<section id="teams" class="piece">', read("bowl.html").replace("__LAB__", LAB))
    before('document.querySelectorAll("table").forEach', read("bowl.js").replace(
        "__AUDIT__", json.dumps(audit, separators=(",", ":"), allow_nan=False)))
    before('</style></body></html>', read('bowl.css'))
    guide = guide.replace('__STILL__', embed('step40.jpg', 'image/jpeg'))
    change('__CHART__', embed('height.png', 'image/png'))
    change('__VIDEO__', embed('comparison.mp4', 'video/mp4'))
    (ROOT / 'index.html').write_text(guide, encoding="utf-8")


if __name__ == "__main__":
    build()
