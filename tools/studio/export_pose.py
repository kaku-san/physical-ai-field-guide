"""Export MuJoCo geometry and camera views of the recorded trial 0 lift for Blender.

Run from any empty output directory with robot-manipulation-bench on PYTHONPATH,
its benchmark Python, installed assets, and cached Inkling controls.
"""
from pathlib import Path
from shutil import copyfile
import json
import numpy as np
from PIL import Image
from benchmark import bowl, inkling

TARGET = np.array([0.021, 0.182, 0.98])
EYE = np.array([0.52, 0.293, 1.293])
FOV = 27.0

def main():
    # Keep all cache writes inside this folder.
    original = bowl.OUT
    bowl.OUT = Path.cwd() / 'cache'
    (bowl.OUT / 'config').mkdir(exist_ok=True, parents=True)
    copyfile(original / 'config/config.yaml', bowl.OUT / 'config/config.yaml')
    env, starts = bowl.make_env()
    try:
        obs = bowl.reset(env, starts[0])
        z0 = float(obs['akita_black_bowl_1_pos'][2])
        for act in inkling.replay(0)[:65]:
            obs, _, done, _ = env.step(list(act))
        rise = float(obs['akita_black_bowl_1_pos'][2] - z0)
        if done or abs(rise-0.0919)>0.0002:
            raise RuntimeError(f'Expected step 65 lift of 9.19 cm, saw {100*rise} cm.')
        m,d = env.sim.model._model, env.sim.data._data
        out = dict(target=TARGET,eye=EYE,fov=FOV)
        for boxname, geom in [('table', 8), ('burner', 247)]:
            out[boxname+'_pos'] = d.geom_xpos[geom].copy()
            out[boxname+'_size'] = 2 * np.abs(d.geom_xmat[geom].reshape(3,3)) @ m.geom_size[geom]
            print(boxname,out[boxname+'_pos'],out[boxname+'_size'])
        for i in range(m.ngeom):
            if m.geom_group[i] != 1 or m.geom_type[i] != 7:
                continue
            k = m.geom_dataid[i]
            a,b = m.mesh_vertadr[k], m.mesh_faceadr[k]
            verts = m.mesh_vert[a:a+m.mesh_vertnum[k]]
            out[f'v{i}'] = (verts @ d.geom_xmat[i].reshape(3,3).T + d.geom_xpos[i]).astype('float32')
            out[f'f{i}'] = m.mesh_face[b:b+m.mesh_facenum[k]].copy()
            out[f'name{i}'] = m.body(m.geom_bodyid[i]).name
            mat = m.geom_matid[i]
            out[f'color{i}'] = m.mat_rgba[mat] if mat>=0 else m.geom_rgba[i]
            if k >= 0 and m.mesh_texcoordadr[k]>=0:
                adr=m.mesh_texcoordadr[k]
                out[f'uv{i}']=m.mesh_texcoord[adr:adr+m.mesh_texcoordnum[k]]
                out[f'uf{i}']=m.mesh_facetexcoord[b:b+m.mesh_facenum[k]]
                tex = m.mat_texid[mat,1] if mat>=0 else -1
                if tex>=0:
                    h,w,c=m.tex_height[tex],m.tex_width[tex],m.tex_nchannel[tex]
                    off=m.tex_adr[tex]
                    out[f'tex{i}']=m.tex_data[off:off+w*h*c].reshape(h,w,c)
                    print(i,tex,w,h,c)
        np.savez('pose.npz', **out)
        print(f'Exported visual meshes at {100*rise:.2f} cm above the start.')
        def render(name, w, h):
            pixels = env.sim.render(camera_name="agentview", width=w, height=h)
            Image.fromarray(pixels[::-1].copy()).save(name+'.jpg',quality=95)
        render('agent', 768, 768)
        # Move only the observer's camera, after exporting the pose.
        c = m.cam('agentview').id
        z = EYE - TARGET
        z /= np.linalg.norm(z)
        x = np.cross([0.,0.,1.], z)
        x /= np.linalg.norm(x)
        d.cam_xpos[c,:] = EYE
        d.cam_xmat[c,:] = np.column_stack([x,np.cross(z,x),z]).ravel()
        m.cam_fovy[c] = FOV
        width,height = 1280,720
        render('raw', width, height)
        focal = height / (2*np.tan(np.radians(FOV*.5)))
        points = []
        for contact in d.contact[:d.ncon]:
            names = [m.body(m.geom_bodyid[g]).name for g in contact.geom]
            if 'akita_black_bowl_1_main' not in names:
                continue
            names.remove('akita_black_bowl_1_main')
            u,v,q = d.cam_xmat[c].reshape(3,3).T @ (contact.pos-EYE)
            points.append(dict(body=names[0],pos=contact.pos.tolist(),x=round(width/2-focal*u/q,2),y=round(height/2+focal*v/q,2)))
        meta = dict(width=width,height=height,trial=0,step=65,contacts=points)
        Path('contacts.json').write_text(json.dumps(meta,indent=2)+'\n')
        print(meta)
    finally:
        env.close()

if __name__ == '__main__':
    main()
