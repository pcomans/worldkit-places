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

site = {'length': 44.766, 'road': {'id': 'street', 'ways': [{'key': 'w1006830791', 'line_digest': 'sha256:7b52e1beeb2870bfd20f179c6654266e'}], 'width_m': 9, 'u_m': 0, 'thickness_m': 1, 'clearance_m': 4.6, 'colour': '#565856', 'ev': 'inferred: fit the central slab between adjacent lanes, steelwork beyond the carriageway', 'ev_by': {'clearance_m': 'guess: reserve 4.6 m vertically throughout the road'}}, 'id': 'odoul-bridge'}
# The steelwork and walks follow the grade of a single surveyed reference lane.
# The offset axis points left looking along the OSM way.
L=site['length']
road=site['road']
third=site['id']=='odoul-bridge'
file=dict(format='world-harness/structure',version=1,id=site['id'],
    written=dict(model='GPT-6',date='2027-01-02',description='Movable span in the closed position. Walks and rail spacing inferred from September 2026 and April 2025 views along Mission Creek.'),
    roadways=[road],frame=dict(roadway='street',offset_m=0,ev='plain: follow the surveyed central lane'),
    crosses=[],panels={},parts=[])
iron='#373235' if third else '#414a4e'
edge='#584747' if third else '#636f73'
rail='#283335'
wood='#a98056'
support='#776f60'
shadow='#252526'
def span(name,size,paint,y,z,lo=.08,hi=L-.08,lod=2):
    # Crossfall and grade follow the build at each station.
    N=math.ceil((hi-lo)/2)
    bar(name,size,paint,lod,[(lo+(hi-lo)*i/N,y,z) for i in range(N+1)])
def pier(name,size,paint,x,y,a,b,lod=2):
    bar(name,size,paint,lod,[(x,y,a),(x,y,b)])
def link(name,size,paint,x,y,r,z,lod=2):
    bar(name,size,paint,lod,[(x,y,z),(x,r,z)])
# The third street bascule has paired overhead trusses, the fourth street
# bridge has low plate girders beside the pavement and carries the T line.
# The parallel southbound road is 6.35 to 6.85 m left of the reference.
# Its lane and the walk must pass inside the truss bearings and heel.
left,right=(11.62,-11.48) if third else (4.74,-9.92)
outboard=(13.65,-14.6) if third else (7.08,-12.08)
if not third:
    span('west-deck',(5.62,.65),'#5c5b58',-7.22,-.344,lod=3)
    span('kerb-line',(.12,.015),'#d0cbbc',-8.94,.004)
for sign,u,v in [(1,left,outboard[0]),(-1,right,outboard[1])]:
    walk=abs(v-u)
    span('edge-girder',(.38,1.1),iron,u,-.58,lod=4)
    span('soffit',(.53,.095),edge,u,-1.12,lod=3)
    span('walk-bed',(walk+.04,.35),iron,(v+u)/2,-.106,lod=3)
    for i in range(9):
        span('boards' if i%3 else 'boards-dark',(walk/9-.009,.117),wood if i%3 else '#906947',u+(i+.5)*(v-u)/9,.127,lod=2)
    span('outer-girder',(.23,.47),iron,v,-.09,lod=3)
    # Rounded boots, handrails and intermediate guard rails.
    count=round(L/1.74)
    for i in range(count+1):
        x=.13+(L-.26)*i/count
        pier('standard',(.084,.084),rail,x,v,.12,1.43)
        pier('boot',(.15,.15),edge,x,v,.08,.34,1)
        for z in [.51,1.02,1.35]:pier('collar',(.127,.127),rail,x,v,z,z+.062,1)
        if i%2==0:
            link('bracket',(.22,.23),iron,x,u,v,-.36)
            bar('strut',(.18,.17),edge,2,[(x,u,-1.1),(x,v,-.35)])
    for h in [.36,.55,.73,.92,1.12,1.42]:
        span('handrail',(.086,.083) if h>1 else (.052,.052),rail,v,h,lod=2 if h>1 else 1)
    if third:
        n=8
        def top(i):return [0.3,4.8,6.97,7.5,7.7,7.73,7.83,8.28,8.55][i]
        def station(i):return .36+(L-.72)*i/n
        bar('top-chord',(.46,.53),iron,4,[(station(j),u,top(j)) for j in range(n+1)])
        bar('cap',(.53,.084),edge,3,[(station(j),u,top(j)+.29) for j in range(n+1)])
        span('stringer',(.32,.43),iron,u,.32,lod=4)
        span('bumper',(.28,.29),edge,u-sign*.22,.64)
        for i in range(1,n+1):
            x=station(i)
            pier('column',(.41,.42),iron,x,u,-.8,top(i),4)
            for z in [0.25,top(i)-.33]:pier('gusset',(.61,.51),edge,x,u,z-.31,z+.31,3)
            for z in [1.0,2.3,3.6,4.9,6.2]:
                if z+.8<top(i):
                    bar('lacing',(.067,.067),edge,1,[(x-.21,u+sign*.222,z),(x+.21,u+sign*.222,z+.58),(x-.21,u+sign*.222,z+1.16)])
            if i>1:
                bar('web',(.25,.28),iron,3,[(station(i-1),u,top(i-1) if i>4 else .31),(x,u,.31 if i>4 else top(i))])
        for j in [0,1]:
            pier('tower',(.86,.78),iron,L-1.14-j*4.83,u,-1.16,11.6-1.85*j,4)
        bar('heel',(.65,.62),edge,3,[(L-10.52,u,.22),(L-1.14,u,11.56)])
        pier('trunnion',(1.43,1.18),shadow,L-1.14,u,.2,1.47)
    else:
        span('plate',(.28,1.52),iron,u,.65,lod=4)
        span('flange',(.39,.09),edge,u,1.46,lod=3)
        for i in range(25):
            x=.4+i*(L-.8)/24
            pier('rib',(.115,.38),edge,x,u,.015,1.43)
            for j in range(6):
                pier('rivet',(.058,.407),shadow,x,u,.15+j*.213,.204+j*.213,1)
            if i<24:
                bar('gusset',(.32,.106),edge,2,[(x,u,.07 if i%2 else 1.37),(x+(L-.8)/24,u,1.37 if i%2 else .07)])
    for x in [.68,L-.72]:
        pier('abutment',(1.17,1.8),support,x,u,-5.4,-.4,4)
        pier('bearing',(1.31,1.93),shadow,x,u,-.61,-.31,3)
for x in [.62,L-.72]:
    link('sill',(1.05,1.24),support,x,left,right,-1.43,4)
if third:
    for i in range(2,9):
        x=station(i)
        link('transverse',(.42,.53),iron,x,left,right,top(i),4)
        if i>2:
            for v,w in [(left,right),(right,left)]:
                bar('lateral',(.14,.18),edge,2,[(station(i-1),v,top(i-1)),(x,w,top(i))])
    link('lift',(.81,.76),iron,L-1.14,left,right,11.28,4)
    link('weight',(2.36,2.42),'#72645a',L-1.25,left+.25,right-.25,9.82,4)
    for i in range(7):
        pier('stiffener',(.16,.19),iron,L-2.47,right+.3+i*(left-right-.6)/6,8.52,11.27)
else:
    # North shore. Concrete counterweight suspended from the lattice towers.
    for y in (left,right):
        for x in (1.65,7.2):
            pier('tower',(.47,.49),iron,x,y,-1,10.55,4)
            for h in (1,3,5,7,9):
                pier('splice',(.55,.57),edge,x,y,h,h+.37)
        for j in range(3):
            for a,b in [(1.65,7.2),(7.2,1.65)]:
                bar('cross-brace',(.19,.18),iron,3,[(a,y,1.5+j*3),(b,y,4.5+j*3)])
        bar('boom',(.62,.61),iron,4,[(1.65,y,10.38),(7.2,y,10.38),(16.4,y,1.02)])
    link('axle',(.63,.76),iron,1.65,left+.37,right-.37,6.54,4)
    link('ballast',(2.58,5.37),'#aa9a85',1.75,left-.21,right+.21,9.32,4)
    for z in [6.89,8.71,11.34,12.04]:
        link('seam',(2.7,.15),'#c5b79e',1.75,left-.21,right+.21,z)
    for z in [7.99,10.32]:
        link('head',(.39,.48),iron,7.2,left,right,z,4)
    for j in range(10):
        bar('head-lace',(.17,.18),edge,2,[(7.2,right+(left-right)*k/10,7.97+2.34*(k%2)) for k in (j,j+1)])
    for u in [-4.51,-.76]:
        for side in (-1,1):
            span('slot',(.149,.014),shadow,u+side*.718,.009)
            span('track',(.074,.019),'#a39e92',u+side*.718,.016)
        span('catenary',(.034,.038),shadow,u,5.86)
    for x in [1.6,7.2]:
        link('suspension',(.047,.052),shadow,x,left,right,5.98)
export(file,road,'inferred: Blender members of closed movable span, walk and rail system from street and channel views. Hidden framing estimated.')
