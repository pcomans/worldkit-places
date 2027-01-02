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
def collect(record,road,evidence):
    bpy.context.view_layer.update()
    for name,obj in groups.items():
        paths=[[[round(x,3) for x in (obj.matrix_world @ p.co)[:3]] for p in spl.points] for spl in obj.data.splines]
        record['parts'].append(dict(kind='bar',id=name,along=road['id'],way=road['ways'][0]['key'],
            paths=paths,colour=obj['finish'],size_m=[round(v,4) for v in obj['section']],through_level=obj['last_level'],ev=evidence))

    for part in record['parts']:
        part['id']=road['id']+'-'+part['id']
    return record

def write(record):
    record['made_by']=dict(script=Path(__file__).name,sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
    (root/'structure.json').write_text(json.dumps(record,indent=1,allow_nan=False)+'\n')
    if len(sys.argv)>1:
        scene.name=record['id']
        bpy.data.texts.new('Source.py').write(Path(__file__).read_text())
        bpy.data.libraries.write(str(Path(sys.argv[1]).resolve()),{scene,*bpy.data.texts},fake_user=True,compress=True)
    print(record['id'],len(groups),'sections',sum(len(o.data.splines) for o in groups.values()),'members')


def model(cfg):
    groups.clear()
    L=cfg['length']
    n=cfg['lanes']
    width=n*cfg['lane']
    radius=width/2+(1.72 if cfg.get('branch')=='ramp' else .57)
    height=cfg['height']
    start,end=cfg['start'],cfg['end']
    evidence='inferred: lane count and axis from the road map. Estimate lining, margins, clear height and fixtures for a divided urban tunnel.'
    road=dict(id=cfg['branch'],ways=[dict(key=cfg['key'],line_digest=cfg['digest'])],
              width_m=width,u_m=0,thickness_m=.35,clearance_m=4.2,colour='#474950',ev=evidence)
    def face(which):
        u=cfg['outer']
        portal=dict(outline=[[-u,-2],[u,-2],[u,8],[-u,8]],depth=.65,ev=evidence)
        if which in cfg['replaces']:portal['replaces']=cfg['replaces'][which]
        return dict(portal=portal)
    tube=dict(id='bore',kind='tube',along=cfg['branch'],s=[start,end],
              section=dict(kind='box',inner_width_m=2*radius,wall_m=.23,invert_m=.48),
              levels=[dict(roadway=cfg['branch'],clear_m=height,top=dict(roof_m=.21))],
              sides={side:[{'s':[start,end],'is':'wall'}] for side in ['left','right']},
              ends=dict(start=face('start'),end=face('end')),colour='#afa99b',inner_colour='#7b817f',ev=evidence)
    record=dict(format='world-harness/structure',version=1,id=cfg['name'],
                note='One-way road under the surface streets. Companion carriageway has its own alignment.',
                written=dict(model='GPT-6',date='2027-01-01',description='Divided tunnel with portal bands, emergency margins and longitudinal lighting.'),
                roadways=[road],frame=dict(roadway=cfg['branch'],offset_m=0,ev='plain: mapped axis'),crosses=[],panels={},parts=[tube])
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
        for i in range(start,end-3,8):
            bar('dash',(.12,.009),'#eae9db',1,[(i,u,.014),(i+3,u,.014)])
    for s in [start,end]:
        for i in range(2):
            r=radius+.05+.16*i
            z=height+.08+i*.21
            bar('cast',(.46+.32*i,.14),'#c9c2af',2,[(s,-r,0),(s,-r,z-.46),(s,.44-r,z),(s,r-.44,z),(s,r,z-.46),(s,r,0)])
    return collect(record,road,evidence)

branches=[{'key': 'w167952621', 'digest': 'sha256:f80ebeb89ae8ed81c49d172b2515f4b6', 'length': 105.88, 'name': 'presidio-main-fork', 'lanes': 3, 'lane': 3.5, 'start': 78, 'end': 100, 'height': 4.32, 'outer': 6.55, 'replaces': {}, 'branch': 'through'}, {'key': 'w167952616', 'digest': 'sha256:d8955640b28199ecfd9aad86c5a9b43b', 'length': 105.237, 'name': 'presidio-main-fork', 'lanes': 2, 'lane': 3.5, 'start': 78, 'end': 100, 'height': 4.32, 'outer': 5.92, 'replaces': {}, 'branch': 'ramp'}]
through,ramp=map(model,branches)
through['roadways'].extend(ramp['roadways'])
through['parts'].extend(ramp['parts'])
through['note']='Eastbound split into the main carriageway and exit ramp. Both share the pavement at the gore.'
write(through)
