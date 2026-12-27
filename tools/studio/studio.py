"""Render pose.npz from export_pose.py with Blender 5.2 and Cycles CPU.
blender --background --factory-startup --python-exit-code 1 --python studio.py
"""
import math
import os
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(os.environ.get('BOWL_SAMPLES', '32'))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
scene.render.filepath = str(Path('studio.jpg').resolve())
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
world = bpy.data.worlds.new('Soft fill')
scene.world = world
world.color = (0.066, 0.085, 0.122)
data = np.load('pose.npz')
eye = Vector(data['eye'])
aim = Vector(data['target'])
bpy.ops.object.camera_add(location=eye)
camera = bpy.context.object
scene.camera = camera
camera.rotation_euler = (aim - eye).to_track_quat('-Z', 'Y').to_euler()
camera.data.sensor_fit = 'VERTICAL'
camera.data.angle = math.radians(float(data['fov']))
camera.data.lens = camera.data.sensor_height/(2 * math.tan(math.radians(float(data['fov']))/2))
camera.data.dof.use_dof = True
camera.data.dof.focus_distance = (eye - Vector((.023,.174,1.023))).length
camera.data.dof.aperture_fstop = 6.3
camera.data.dof.aperture_blades = 8

def material(name, color, rough=0.4, metal=0.0, coat=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    for key, val in [('Base Color', (*color,1)), ('Metallic',metal), ('Roughness',rough), ('Coat Weight', coat)]:
        bsdf.inputs[key].default_value = val
    return mat

def texture(mat, i):
    a = data[f'tex{i}'][::2, ::2]
    h,w = a.shape[:2]
    pix = np.ones((h,w,4),np.float32)
    pix[:,:,:3] = (a[:,:,:3] / 255.) ** 2.2
    img = bpy.data.images.new(str(i),width=w,height=h,alpha=True,float_buffer=True)
    img.pixels.foreach_set(pix.ravel())
    img.update()
    tree=mat.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image=img
    tree.links.new(tex.outputs[0], tree.nodes.get('Principled BSDF').inputs['Base Color'])

def box(label, pos, dims, mat, radius=0):
    bpy.ops.mesh.primitive_cube_add(location=pos)
    o=bpy.context.object
    o.name=label
    o.dimensions=dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    if radius:
        b=o.modifiers.new('Edge','BEVEL')
        b.width=radius
        b.segments=5
    return o

shell = material('Porcelain alloy',(.68,.73,.77),.26,.35,.25)
brushed = material('Gunmetal',(.05,.073,.087),.28,.67,.2)
ebony = material('Graphite',(.016,.021,.026),.44,.24,.05)
metal=material('Satin',(.29,.32,.34),.33,.72)
for label in data.files:
    if not label.startswith('name'): continue
    i=int(label[4:])
    name=str(data[label])
    mesh = bpy.data.meshes.new(name)
    coords = data[f'v{i}']
    faces = data[f'f{i}']
    mesh.from_pydata(coords.tolist(),[],faces.tolist())
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    if i in (83,124,165,167,193):
        mat = material(name,(.8,.8,.8),.28 if i!=165 else .49,.01,.28 if i!=165 else 0.)
        uv = data[f'uv{i}'][data[f'uf{i}']].reshape((-1,2)).copy()
        uv_layer = mesh.uv_layers.new()
        uv_layer.data.foreach_set('uv', np.ascontiguousarray(uv).ravel())
        texture(mat,i)
    elif i in (72,75) or i==250: mat=ebony
    elif i==70 or i==69: mat=shell
    elif i<62: mat=shell if data[f'color{i}'].mean()>.58 else brushed
    else: mat=brushed
    mesh.materials.append(mat)
    if i in (70,72,75,83,124,167,193) or i <70:
        mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons),dtype=bool))

box('Burner base',data['burner_pos'],data['burner_size'],metal,.0012)
walnut = material('Walnut',(.18,.08,.03),.48,.0,.04)
nt = walnut.node_tree
bsdf = nt.nodes.get('Principled BSDF')
coordinate = nt.nodes.new('ShaderNodeTexCoord')
stretch=nt.nodes.new('ShaderNodeVectorMath')
stretch.operation='MULTIPLY'
stretch.inputs[1].default_value=(210,9,10)
nt.links.new(coordinate.outputs['Object'],stretch.inputs[0])
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=1.5
noise.inputs['Detail'].default_value=5
noise.inputs['Distortion'].default_value=.8
noise.inputs['Roughness'].default_value=.59
nt.links.new(stretch.outputs[0],noise.inputs[0])
ramp=nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position=.19
ramp.color_ramp.elements[0].color=(.04,.012,.006,1)
ramp.color_ramp.elements[1].position=.76
ramp.color_ramp.elements[1].color=(.22,.10,.043,1)
nt.links.new(noise.outputs[0],ramp.inputs[0])
nt.links.new(ramp.outputs[0],bsdf.inputs['Base Color'])
bump=nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value=.24
bump.inputs['Distance'].default_value=.0004
nt.links.new(noise.outputs[0],bump.inputs['Height'])
nt.links.new(bump.outputs[0],bsdf.inputs['Normal'])
box('Walnut table',data['table_pos'],data['table_size'],walnut,.003)
box('Backdrop',(-1,0,1.04),(.02,3,1.8),ebony,.0)

def area(pos, watts, rgb, size1, size2):
    bpy.ops.object.light_add(type='AREA', location=pos)
    o=bpy.context.object
    o.rotation_euler=(aim-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=watts
    o.data.color=rgb
    o.data.shape='RECTANGLE'
    o.data.size=size1
    o.data.size_y=size2

area((.37,-.18,1.4),6.8,(1.0,.82,.64),.4,.32)
area((-.19,.37,1.38),7.3,(.68,.86,1.0),.4,.09)
area((.44,.55,1.17),2.3,(.7,.85,1),.3,.42)
area((-.40,-.24,1.1),1.25,(1.0,.79,.59),.06,.26)
bpy.ops.render.render(write_still=True)
