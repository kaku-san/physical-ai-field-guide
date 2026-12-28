"""Check the published trace package offline using NumPy. No GPU or live model required."""
from pathlib import Path
import csv
import hashlib
import json
from zipfile import ZipFile
import numpy as np

here = Path(__file__).resolve().parent
folder = here/'results' if (here/'results').is_dir() else here.parent/'data/challenge'


def read(key):
    return json.loads((folder/(key+'.json')).read_bytes())


def hash256(b):
    return hashlib.sha256(b).hexdigest()


def main():
    rows,packets,step_records = read("scores"),read("decisions"),read("policy")
    assert len(rows)==24 and len({(s["condition"],s["case"]) for s in rows})==24
    for i in range(6):
        assert len({r["initial"] for r in rows if r["row"]==i})==1
    raw=folder/"observations.zip"
    if raw.is_file():
        with ZipFile(raw) as arc:
            for arm,reviews in packets.items():
                for x in reviews:
                    q=json.loads(arc.read(f'{arm}/observation-{x["review"]:02d}.json'))
                    expected=q.pop("digest")
                    assert expected==x["observation"]==hash256(json.dumps(q,sort_keys=True).encode())
                    for r in q["rows"]:
                        assert hash256(arc.read(f'{arm}/{r["camera"]}'))==r["sha256"]
        print("All decision packets linked to recorded camera data")
    with np.load(folder/"commands.npz",allow_pickle=False) as saved:
        data={k:saved[k] for k in saved}
    for row in rows:
        a,i=row["condition"],row["row"]
        seq=data[f"{a}_{i}_actions"]
        assert seq.shape==(row["steps"],7) and hash256(seq.astype("<f8").tobytes())==row["trace"]
        m=data[f"{a}_{i}_metrics"]
        np.testing.assert_array_equal(seq[:,6],m[:,11])
        assert bool(m[-1,7])==row["grasped"] and bool(m[-1,8])==row["lifted"]
        assert row["lost"]==int(m[-1,10]) and row["placed"]==(int(m[-1,9])>=10)
        assert row["clean"]==(row["placed"] and not (row["lost"] or row["tipped"] or row["dropped"]))
        if a in "AB":
            plan=read("fixed")[str(i)] if a=="A" else [v for r in packets["B"] for v in r["choices"][str(i)]]
            sign=np.repeat([1 if pt[-1]=="close" else -1 for pt in plan],[pt[0] for pt in plan])
            np.testing.assert_array_equal(sign[:len(seq)],seq[:,6])
        else:
            trail=[q for q in step_records[a] if q["row"]==i]
            raw_actions=data[f"{a}_{i}_proposed"]
            assert len(raw_actions)==len(trail)==(len(seq)+3)//4
            if a=="D":
                np.testing.assert_array_equal(data[f"C_{i}_proposed"][0],raw_actions[0])
            last=-1.
            for j,q in enumerate(trail):
                if a=="D":
                    received=packets[a][q["review"]]["choices"][str(i)]
                    assert all(q[k]==v for k,v in received.items())
                assert q["start"]==4*j and q["seed"]==42+100*i+j
                count=0
                for k in range(q["start"],q["until"]):
                    raw=raw_actions[j,k%4]
                    v=np.clip(raw,-1.,1.)
                    v[:6]*=q["pace"]
                    if q["grip"]=="OPEN":
                        v[6]=-1.
                    elif q["grip"]=="CLOSE" or (q["grip"]=="LATCH" and last>0):
                        v[6]=1.
                    count+=int(np.sign(v[6])!=np.sign(raw[6]))
                    last=v[6]
                    np.testing.assert_array_equal(seq[k],v)
                assert count==q["changed_grip_sign"]
    for rec in read("inference"):
        j=rec["zero_based_batch"]
        tensors=[data[f'{rec["mode"]}_{i}_proposed'] for i in range(6)]
        batch=np.stack([x[j] for x in tensors if len(x)>j])
        assert len(batch)==rec["items"] and hash256(batch.astype("<f8").tobytes())==rec["response_sha256"]
    with (folder/"summary.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            subset=[x for x in rows if x["condition"]==r["mode"]]
            for key,col in (("grasped","grasp"),("lifted","lift"),("placed","stable"),("clean","clean"),("lost","beads_lost_all")):
                assert sum(s[key] for s in subset)==int(r[col])
            print(r["controller"],r["clean"]+"/6 clean")


if __name__=="__main__":
    main()
