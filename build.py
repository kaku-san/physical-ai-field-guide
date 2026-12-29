"""Rebuild the offline guide with Python 3. No network or third-party dependencies."""
import base64
import json
from pathlib import Path
from src import paired, moving, tracking, grip, hold, force, land, carry, adapt, seven, eight
import re

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"
LAB = "https://github.com/kaku-san/robot-manipulation-bench-guide/blob/main"


def read(name):
    return (SOURCE / name).read_text(encoding="utf-8")


def embed(name, mime):
    return "data:" + mime + ";base64," + base64.b64encode((ROOT / "media" / name).read_bytes()).decode("ascii")


def practice_chapter():
    photos = [(0, "Start"), (40, "Close request"), (51, "Both pads touch"),
              (60, "Lift"), (72, "Over the plate"), (76, "Goal reached")]
    frames = "".join(
        f'<div><img src="{embed(f"bowl-{step}.jpg", "image/jpeg")}" alt="Inkling replay at step {step}">'
        f'<span>Step {step}</span><b>{title}</b></div>' for step, title in photos)
    camera = json.loads((ROOT / "data/contacts.json").read_text())
    if [camera[k] for k in ("width", "height", "trial", "step")] != [1280,720,0,65]:
        raise ValueError("Check the observer camera calibration and replay step")
    marks, counts = [], [0,0]
    for contact in camera["contacts"]:
        finger = ["gripper0_finger_joint1_tip","gripper0_finger_joint2_tip"].index(contact["body"])
        counts[finger] += 1
        point = ('<circle r="2.25" fill="#05d9f9"/>' if finger == 0 else
                 '<path d="M0,-3L3,0 0,3 -3,0Z" fill="#ff9237"/>')
        marks.append(f'<g class="rMarks rPad{finger+1}" transform="translate({contact["x"]} {contact["y"]})"'
                     f' stroke="#052b37" stroke-width="0.55">{point}</g>')
    if counts != [3,4]:
        raise ValueError("Fingertip contact counts differ from the lesson")
    html = read("rl.html").replace("__FRAMES__", frames).replace("__POINTS__", "".join(marks))
    for name in ("raw", "studio", "agent"):
        html = html.replace("__"+name.upper()+"__", embed(name+".jpg", "image/jpeg"))
    return html.replace("__LAB__", LAB)


def build():
    guide = read("guide-base.html")

    def change(old, new):
        nonlocal guide
        if guide.count(old) != 1:
            raise ValueError(f"Expected one insertion point for {old[:60]}")
        guide = guide.replace(old, new)

    def before(token, content):
        change(token, content + token)

    change("26 December 2026</div>\n<h1>", "29 December 2026</div>\n<h1>")
    change("Research snapshot · 26 Dec 2026", "Research · 26 Dec 2026 &nbsp; / &nbsp; Café test · 29 Dec 2026")
    change("Measurements are the research teams’ reports, reviewed on 26 December 2026. I did not rerun physical trials.", 'The <a href="#bowl">bowl lab</a> uses our simulation results and Kratik’s recorded actions. Other measurements come from the teams’ reports, reviewed on 26 December 2026. We ran no physical trials.')
    before('<a href="#teams">Planning</a>', '<a href="#bowl">Bowl lab</a><a href="#rl">RL lab</a>')
    change('<a class="cta" href="#inkling">Explore Kratik’s experiment ↓</a>', '<a class="cta" href="#eight">Phase 8 · Learning from success ↓</a><a href="#seven">Phase 7</a><a href="#adapt">Phase 6</a><a href="#carry">Phase 5</a><a href="#force">Grip and release</a><a href="#scoreboard">Earlier benchmarks</a><a href="#challenge">Four-way café test</a><a href="#paired">Compare VLA and RUA</a><a href="#rl">Learn by practice</a><a href="#bowl">Bowl lab</a><a href="#render">Compare renders</a><a href="#superdex">SuperDex Lab</a><a href="#inkling">Kratik’s experiment</a>')
    change("then see how Kratik Lodha taught a general AI model to move a virtual arm by writing numbers.", "then compare Kratik’s Inkling with our Versal-9B on the same simulated bowl task.")
    before('<div class="printonly" id="stackbook">', '<p class="readnext screenonly"><a href="#bowl">See layers 4, 7 and 11 in the bowl lab ↓</a></p>')
    before('<button type="button" data-key="29">Bottle on rack</button>', '<button type="button" data-key="0">Black bowl</button>')
    before('<a href="#diagram" data-diag="ink">See the Inkling architecture ↓</a>', '<a href="#bowl">Next · Our bowl lab ↓</a>')
    before('<button type="button" data-pair="ink,p1">Inkling vs π1</button>', '<button type="button" data-pair="ink,v9">Inkling vs Versal 9B</button>')
    before('<a href="#voyager">GPT-Ada vs. 6.3</a>', '<a href="#bowl-tests">Our bowl trials</a>')
    before('<div id="yamtime"></div>', '<p class="screenonly fine">Compare this real desk demo with <a href="#bowl-tests">our simulated bowl test</a>.</p>')
    change("I checked the scores against the published logs.", 'See <a href="#bowl">our bowl comparison</a> and its <a href="' + LAB + '/data/audit.json">measurements</a>.')
    # Four bowl pages, eight practice pages, a scoreboard and thirteen benchmark pages.
    guide = re.sub(r'<li><b>([0-9]{2})</b><a href="#',
                   lambda m: m[0].replace(m[1], str(int(m[1])+26)) if int(m[1])>=15 else m[0], guide)
    before('<li><b>41</b><a href="#teams">', '<li><b>15</b><a href="#bowl">Bowl lab · replay</a></li><li><b>16</b><a href="#bowl-height">Timing the grasp</a></li><li><b>17</b><a href="#bowl-tests">Astra and the fingers</a></li><li><b>19</b><a href="#rl">Reinforcement learning</a></li><li><b>21</b><a href="#rl-practice">Practice resets</a></li><li><b>22</b><a href="#rpilot">Bowl experiment</a></li><li><b>24</b><a href="#newton">Newton and contact</a></li><li><b>25</b><a href="#render">Recreate the view</a></li><li><b>26</b><a href="#superdex">SuperDex Lab</a></li><li><b>27</b><a href="#scoreboard">All benchmarks</a></li><li><b>28</b><a href="#paired">VLA and RUA</a></li><li><b>29</b><a href="#cafe">Café transfers</a></li><li><b>30</b><a href="#challenge">Stationary café test</a></li><li><b>31</b><a href="#moving">Moving tabletop</a></li><li><b>32</b><a href="#tracking">Local tracking</a></li><li><b>33</b><a href="#grip">Verifying a grip</a></li><li><b>34</b><a href="#hold">Holding still and slip</a></li><li><b>35</b><a href="#force">Force and release</a></li><li><b>36</b><a href="#land">Clean transfers</a></li><li><b>37</b><a href="#carry">Leaving cleanly</a></li><li><b>38</b><a href="#adapt">Hidden loads</a></li><li><b>39</b><a href="#seven">Live vs scripted</a></li><li><b>40</b><a href="#eight">Tuning three VLAs</a></li>')
    audit = json.loads((ROOT / "data/audit.json").read_text())
    if len(audit["trials"]) != 3:
        raise ValueError("Expected three matched starting scenes")
    # Keep per-step measured heights for the three lines. No predicted values are added.
    for trial in audit["trials"]:
        for k in ("inkling", "old", "solo"):
            if len(trial[k]["height_cm_through_close"]) != trial[k]["first_close"]+1:
                raise ValueError("Incomplete trace")
    before('<section id="teams" class="piece">', read("bowl.html").replace("__LAB__", LAB))
    change('<a href="#teams">Continue · PI and LatentVerse ↓</a>', '<a href="#rl">Next · Learn with rewards ↓</a>')
    before('<section id="teams" class="piece">', practice_chapter())
    change('<a href="#teams">Continue · Physical Intelligence and LatentVerse ↓</a>', '<a href="#scoreboard">Next · All benchmarks ↓</a>')
    before('<section id="teams" class="piece">', paired.build(embed) + paired.challenge(embed) + moving.build(embed) + tracking.chapter(embed) + grip.chapter(embed) + hold.chapter(embed) + force.chapter(embed) + land.chapter(embed) + carry.chapter(embed) + adapt.chapter(embed) + seven.chapter(embed) + eight.chapter(embed))
    before('document.querySelectorAll("table").forEach', read("paired.js") + "\n" + read("challenge.js") + "\n" + read("moving.js") + "\n" + read("tracking.js"))
    before('<a href="#bowl-tests">Our bowl trials</a>', '<a href="#scoreboard">Benchmarks</a>')
    change('The <a href="#bowl">bowl lab</a> uses our simulation results and Kratik’s recorded actions.', 'The <a href="#bowl">bowl lab</a> and <a href="#paired">paired tests</a> use our simulation results and Kratik’s recorded actions.')
    before('document.querySelectorAll("table").forEach', read("bowl.js").replace(
        "__AUDIT__", json.dumps(audit, separators=(",", ":"), allow_nan=False)))
    before('document.querySelectorAll("table").forEach', read("rl.js").replace("__PRACTICE__", read("practice.js")))
    before('</style></body></html>', read('bowl.css') + read('rl.css') + read('paired.css') + read('challenge.css') + read('moving.css') + read('tracking.css') + read('grip-chapter.css') + read('hold-chapter.css') + read('hold-chapter.css').replace('#hold','#force') + read('hold-chapter.css').replace('#hold','#land') + read('hold-chapter.css').replace('#hold','#carry') + read('hold-chapter.css').replace('#hold','#adapt') + read('hold-chapter.css').replace('#hold','#seven') + read('seven-chapter.css') + read('hold-chapter.css').replace('#hold','#eight') + read('seven-chapter.css').replace('#seven','#eight'))
    guide = guide.replace('__STILL__', embed('step40.jpg', 'image/jpeg'))
    change('__CHART__', embed('height.png', 'image/png'))
    change('__VIDEO__', embed('comparison.mp4', 'video/mp4'))
    guide = guide.replace('Benchmark lab &nbsp; / &nbsp; 1 of 5','Benchmark lab &nbsp; / &nbsp; 1 of 6')
    for i in range(2, 6):
        guide = guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 5',f'Benchmark lab &nbsp; / &nbsp; {i} of 6')
    guide=guide.replace('<a href="#teams">How the models work ↓</a></div>\n<script type="application/json" id="trLog">',
                        '<a href="#grip">Next · Grip checks and retries ↓</a></div>\n<script type="application/json" id="trLog">')
    for i in range(1,7):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 6',f'Benchmark lab &nbsp; / &nbsp; {i} of 7')
    guide=guide.replace('Compare both recordings ↗</a><a href="#teams">How the models work ↓','Compare both recordings ↗</a><a href="#hold">Next · Hold and slip test ↓')
    for i in range(1,8):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 7',f'Benchmark lab &nbsp; / &nbsp; {i} of 8')
    guide=guide.replace('Compare the two recordings ↗</a><a href="#teams">How the models work ↓','Compare the two recordings ↗</a><a href="#force">Next · Grip and release ↓')
    for i in range(1,9):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 8',f'Benchmark lab &nbsp; / &nbsp; {i} of 9')
    guide=guide.replace('Compare all three recordings ↗</a><a href="#teams">How the models work ↓','Compare all three recordings ↗</a><a href="#land">Next · Clean transfers ↓')
    for i in range(1,10):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 9',f'Benchmark lab &nbsp; / &nbsp; {i} of 10')
    guide=guide.replace('Replay the three runs ↗</a><a href="#teams">How the models work ↓','Replay the three runs ↗</a><a href="#carry">Next · Leaving cleanly ↓')
    for i in range(1,11):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 10',f'Benchmark lab &nbsp; / &nbsp; {i} of 11')
    guide=guide.replace('Replay both phases ↗</a><a href="#teams">How the models work ↓','Replay both phases ↗</a><a href="#adapt">Next · Hidden loads ↓')
    for i in range(1,12):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 11',f'Benchmark lab &nbsp; / &nbsp; {i} of 12')
    guide=guide.replace('Explore all seven configurations ↗</a><a href="#teams">How the models work ↓','Explore all seven configurations ↗</a><a href="#seven">Next · Live vs scripted ↓')
    for i in range(1,13):
        guide=guide.replace(f'Benchmark lab &nbsp; / &nbsp; {i} of 12',f'Benchmark lab &nbsp; / &nbsp; {i} of 13')
    guide=guide.replace('Replay all eight configurations ↗</a><a href="#teams">How the models work ↓','Replay all eight configurations ↗</a><a href="#eight">Next · Learning from success ↓')
    (ROOT / 'eight.html').write_text(eight.standalone(embed),encoding='utf-8')
    (ROOT / 'seven.html').write_text(seven.standalone(embed),encoding='utf-8')
    (ROOT / 'adapt.html').write_text(adapt.standalone(embed),encoding='utf-8')
    (ROOT / 'carry.html').write_text(carry.standalone(embed),encoding='utf-8')
    (ROOT / 'land.html').write_text(land.standalone(embed),encoding='utf-8')
    (ROOT / 'force.html').write_text(force.standalone(embed),encoding='utf-8')
    (ROOT / 'hold.html').write_text(hold.standalone(embed),encoding='utf-8')
    (ROOT / 'index.html').write_text(guide, encoding="utf-8")
    (ROOT / 'grip.html').write_text(grip.standalone(embed), encoding='utf-8')
    (ROOT / 'tracking.html').write_text(tracking.standalone(), encoding='utf-8')
    (ROOT / 'replays.html').write_text(moving.replays(), encoding='utf-8')


if __name__ == "__main__":
    build()
