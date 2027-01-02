"""Author editable Blender splines in the road's metre frame. The build
sweeps the same sections over its surveyed road profile at placement."""
import bpy, json, hashlib, math, sys
from pathlib import Path
from math import cos,sin,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
root=Path(__file__).resolve().parent
scene.unit_settings.system='METRIC'
groups={}
profiles={}
def bar(name,size,color,lod,points):
    name += "-%d-%d"%(round(size[0]*1000),round(size[1]*1000))
    if name not in groups:
        shape=bpy.data.curves.new(name,'CURVE')
        shape.dimensions='3D'
        shape.resolution_u=1
        obj=bpy.data.objects.new(name,shape)
        scene.collection.objects.link(obj)
        obj['last_level']=lod
        obj['section']=list(map(float,size))
        obj['finish']=color
        mat=bpy.data.materials.get(color) or bpy.data.materials.new(color)
        mat.diffuse_color=(*[(p/255)**2.2 for p in bytes.fromhex(color[1:])],1)
        shape.materials.append(mat)
        if size not in profiles:
            prof=bpy.data.curves.new('Section %s x %s'%size,'CURVE')
            prof.dimensions='2D'
            ring=prof.splines.new('POLY')
            ring.points.add(3)
            for p,(x,y) in zip(ring.points,[(-1,-1),(1,-1),(1,1),(-1,1)]):
                p.co=(x*size[0]/2,y*size[1]/2,0,1)
            ring.use_cyclic_u=True
            profiles[size]=bpy.data.objects.new(prof.name,prof)
        shape.bevel_mode='OBJECT'
        shape.bevel_object=profiles[size]
        shape.use_fill_caps=True
        groups[name]=obj
    obj=groups[name]
    assert all(abs(a-b)<1e-5 for a,b in zip(size,obj['section'])) and color==obj['finish'] and lod==obj['last_level'],name
    line=obj.data.splines.new('POLY')
    line.points.add(len(points)-1)
    for point,xyz in zip(line.points,points):
        point.co=(*xyz,1)
def export(record,road,evidence):
    bpy.context.view_layer.update()
    for name,obj in groups.items():
        paths=[[[round(x,3) for x in (obj.matrix_world @ p.co)[:3]] for p in spl.points] for spl in obj.data.splines]
        record['parts'].append(dict(kind='bar',id=name,along=road['id'],way=road['ways'][0]['key'],
            paths=paths,colour=obj['finish'],size_m=[round(v,4) for v in obj['section']],through_level=obj['last_level'],ev=evidence))
    record['made_by']=dict(script=Path(__file__).name,sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
    (root/'structure.json').write_text(json.dumps(record,indent=1,allow_nan=False)+'\n')
    if len(sys.argv)>1:
        scene.name=record['id']
        bpy.data.texts.new('Source.py').write(Path(__file__).read_text())
        bpy.data.libraries.write(str(Path(sys.argv[1]).resolve()),{scene,*bpy.data.texts},fake_user=True,compress=True)
    print(record['id'],len(groups),'sections',sum(len(o.data.splines) for o in groups.values()),'members')

# The active map way carries both directions during the closure of the parallel bore.
L=585.69
width=8.2
height=4.92
evidence="inferred: two opposing lanes on the active Broadway way, signed 13 ft 6 in clearance and margins for maintenance"
road=dict(id='street',ways=[dict(key='w8921175',line_digest='sha256:ed74c49385d32c9c3ca83f3ba0ec20bc')],
          width_m=width,u_m=0,thickness_m=.35,clearance_m=4.12,colour='#484b50',ev=evidence)
def face():
    return dict(portal=dict(outline=[[-8,-2],[8,-2],[8,8],[-8,8]],depth=2,ev=evidence))
tube=dict(id='bore',kind='tube',along='street',s=[2,L],
          section=dict(kind='box',inner_width_m=9.4,wall_m=.25,invert_m=.5),
          levels=[dict(roadway='street',clear_m=height,top=dict(roof_m=.25))],
          sides={side:[{'s':[2,L],'is':'wall'}] for side in ['left','right']},
          ends=dict(start=face(),end=face()),colour='#9f9a90',inner_colour='#757977',ev=evidence)
tube['ends']['end']['portal']['replaces']=['w199022616']
record=dict(format='world-harness/structure',version=1,id='broadway-tunnel',
            note='Broadway under Russian Hill. Only the two-way bore is open. The parallel construction way stays closed.',
            written=dict(model='GPT-6',date='2027-01-01',description='Two-lane bore along the mapped Robert C Levy Tunnel. Interior dimensions estimated.'),
            roadways=[road],frame=dict(roadway='street',offset_m=0,ev='plain: mapped axis'),crosses=[],panels={},parts=[tube])
for side in (-1,1):
    def strip(name,u,z,w,h,color,lod=1):
        bar(name,(w,h),color,lod,[(0,side*u,z),(L,side*u,z)])
    strip('stripe',.107,.016,.10,.009,'#e5a634',2)
    strip('edge',3.72,.016,.092,.009,'#eee9dc')
    strip('curb',4.35,.093,.56,.214,'#bbb8ac',2)
    strip('lining',4.66,2,.12,3.62,'#c4c6bb',2)
    strip('band',4.60,1.16,.10,.19,'#336363')
    strip('channel',3.25,4.72,.36,.13,'#343838')
    for i in range(88):
        s=L*(i+.5)/88
        bar('lamp',(.24,.07),'#fff3c8',1,[(s-1,side*3.25,4.62),(s+1,side*3.25,4.62)])
for end in (2,L):
    for j in range(3):
        radius=4.72+.21*j
        path=[(end,-radius,0)]+[(end,-radius*cos(i*pi/32),3.75+(1.17+.21*j)*sin(i*pi/32)) for i in range(33)]+[(end,radius,0)]
        bar('arch',(.28+.18*j,.19),'#c6bfae',2,path)
export(record,road,evidence)
