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

cfg={'key': 'w167952618', 'digest': 'sha256:3ae8b75fd4045c2f28fe915f589aa70c', 'length': 230.281, 'name': 'presidio-west-westbound', 'lanes': 3, 'lane': 3.5, 'start': 2, 'end': 224, 'height': 5.2, 'outer': 6.65, 'replaces': {'start': ['w-6675832233231']}}
L=cfg['length']
n=cfg['lanes']
width=n*cfg['lane']
radius=width/2+.31
height=cfg['height']
start,end=cfg['start'],cfg['end']
evidence='inferred: lane count and axis from the road map. Estimate lining, margins, clear height and fixtures for a divided urban tunnel.'
road=dict(id='street',ways=[dict(key=cfg['key'],line_digest=cfg['digest'])],
          width_m=width,u_m=0,thickness_m=.35,clearance_m=4.2,colour='#474950',ev=evidence)
def face(which):
    u=cfg['outer']
    crown=[[u*cos(a*pi/16),height+1.0+1.05*sin(a*pi/16)] for a in range(17)]
    portal=dict(outline=[[-u,-2],[u,-2],*crown],depth=.65,colour='#afa99e',
                ev='inferred: concrete collar and shallow arched top based on the westbound exit visible in Ryan Huang panorama CIABIhDrhASrd6WG-ngK9YUA3OvH. Other portal finishes inferred.')
    if which in cfg['replaces']:portal['replaces']=cfg['replaces'][which]
    return dict(portal=portal)
tube=dict(id='bore',kind='tube',along='street',s=[start,end],
          section=dict(kind='box',inner_width_m=2*radius,wall_m=.23,invert_m=.48),
          levels=[dict(roadway='street',clear_m=height,top=dict(roof_m=.21))],
          sides={side:[{'s':[start,end],'is':'wall'}] for side in ['left','right']},
          ends=dict(start=face('start'),end=face('end')),colour='#afa99b',inner_colour='#7b817f',ev=evidence)
record=dict(format='world-harness/structure',version=1,id=cfg['name'],
            note='One-way road under the surface streets. Companion carriageway has its own alignment.',
            written=dict(model='GPT-6',date='2027-01-01',description='Divided tunnel with portal bands, emergency margins and longitudinal lighting.'),
            roadways=[road],frame=dict(roadway='street',offset_m=0,ev='plain: mapped axis'),crosses=[],panels={},parts=[tube])
def strip(label,u,z,w,h,color,lod=1):
    steps=math.ceil((end-start)/3)
    bar(label,(w,h),color,lod,[(start+(end-start)*i/steps,u,z) for i in range(steps+1)])
for side in (-1,1):
    strip('edge-left' if side>0 else 'edge-right',side*(width/2-.15),.016,.09,.009,'#eee9dc' if side<0 else '#e7b044')
    strip('curb',side*(radius-.17),.09,.30,.21,'#aaa698',2)
    strip('tile',side*(radius-.045),2.2,.11,4.1,'#d2d3cb',2)
    strip('band',side*(radius-.1),1.15,.06,.18,'#2d686d')
    strip('rail',side*(radius-.6),height-.16,.27,.18,'#384341')
    count=math.ceil((end-start)/7)
    for i in range(count):
        s=start+(end-start)*(i+.5)/count
        bar('fixture',(.21,.07),'#ffeccb',1,[(s-.77,side*(radius-.6),height-.29),(s+.77,side*(radius-.6),height-.29)])
for lane in range(1,n):
    u=lane*cfg['lane']-width/2
    for i in range(1,int(L)-3,8):
        bar('dash',(.12,.009),'#eae9db',1,[(i,u,.014),(i+3,u,.014)])
for s,sign in [(start,-1),(end,1)]:
    front=s+sign*.68
    # Segmented pale crown over the opening and a recessed shadow line.
    for label,z,section,colour in [('arch',height+.38,(.23,.38),'#d5d1c8'),
                                   ('reveal',height+.12,(.17,.1),'#4b4b49')]:
        r=radius+.16
        rim=[(front,-r*cos(i*pi/24),z-.57+.57*sin(i*pi/24)) for i in range(25)]
        bar(label,section,colour,2,[(front,-r,0),*rim,(front,r,0)])
    for side in (-1,1):
        for i in range(2):
            u=side*(radius+.46+i*.19)
            bar('rib',(.13,.11),'#86847d',1,[(front,u,.22),(front,u,height+.21)])
        # The rust-red steel rub rails follow the edges in front of the mouth.
        reach=min(5,s if sign<0 else L-s)
        for z in (.38,.69):
            bar('guard',(.14,.14),'#8f4934',2,[(s+sign*t,side*(radius-.07),z) for t in (.05,reach)])
export(record,road,evidence)
