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

file = {'format': 'world-harness/structure',
 'version': 1,
 'id': 'stockton-tunnel',
 'note': 'Stockton Street under Bush, Pine and California. The route runs '
         'north from Union Square into Chinatown.',
 'written': {'model': 'GPT-6',
             'date': '2027-01-01',
             'description': 'Mapped road axis, two lanes between pedestrian '
                            'walks. Cross section estimated from the September '
                            '2026 Bush approach.'},
 'roadways': [{'id': 'street',
               'ways': [{'key': 'w417099350',
                         'line_digest': 'sha256:a57771ee76e8df1cfff3100d28e9537a'}],
               'width_m': 8.4,
               'u_m': 0,
               'thickness_m': 0.35,
               'clearance_m': 4.1,
               'colour': '#565759',
               'ev': 'inferred: two moving lanes and margins with extra room '
                     'at the sides for the paths',
               'ev_by': {'clearance_m': 'inferred: allow slightly more than '
                                        'the signed 13 feet on the mapped '
                                        'road'}}],
 'frame': {'roadway': 'street',
           'offset_m': 0,
           'ev': 'plain: use the tunnel centre line'},
 'crosses': [],
 'panels': {},
 'parts': [{'id': 'bore',
            'kind': 'tube',
            's': [0, 276],
            'along': 'street',
            'section': {'kind': 'box',
                        'inner_width_m': 10.1,
                        'wall_m': 0.22,
                        'invert_m': 0.5},
            'levels': [{'roadway': 'street',
                        'clear_m': 5.22,
                        'top': {'roof_m': 0.21}}],
            'sides': {'left': [{'s': [0, 276], 'is': 'wall'}],
                      'right': [{'s': [0, 276], 'is': 'wall'}]},
            'ends': {'start': {'portal': {'outline': [[-10, -1.5],
                                                      [10, -1.5],
                                                      [10, 8.4],
                                                      [-10, 8.4]],
                                          'depth': 1,
                                          'ev': 'inferred: rectangular backing '
                                                'of the stone portal behind '
                                                'the arch and the two walkway '
                                                'entrances',
                                          'replaces': ['w1262001124']}},
                     'end': {'portal': {'outline': [[-10, -1.5],
                                                    [10, -1.5],
                                                    [10, 8.4],
                                                    [-10, 8.4]],
                                        'depth': 1.255,
                                        'ev': 'inferred: set the north facade '
                                              'back to the last full road '
                                              'station, carrying its threshold '
                                              'out to the mapped end under the '
                                              'cross street.'}}},
            'colour': '#b8a997',
            'inner_colour': '#85817b',
            'ev': 'inferred: narrow the bore under the low shoulders of the '
                  'north approach, with a raised strip alongside each lane.'}]}
road = file['roadways'][0]
tube = file['parts'][0]
length=tube['s'][1]
# The raised garage exit passes across the east wing at the south mouth.
# Keep the full arch below it and finish the balustrade on the tunnel side.
exit_edge=-4.06
mouth=tube['ends']['start']['portal']
mouth['outline']=[[-10,-1.5],[10,-1.5],[10,8.4],[exit_edge,8.4],[exit_edge,7.51],[-10,7.51]]
# The eastern cap carries the garage traffic over the headwall.
bar('exit-landing',(21.5,.48),'#a8a49c',4,[(0,-9.68,6.84),(0,-4.09,7.15)])
mouth['ev']='inferred: step down the wing beneath the garage exit beside Bush Street'
stone,light,trim,slate,bronze='#b8aa95','#dccdb3','#a09483','#60594e','#383631'
def arc(x,rise,base=3.06,r=5.16,u=0,count=28):
    return [(x,u-r*cos(pi*i/count),base+rise*sin(pi*i/count)) for i in range(count+1)]
def post(name,w,depth,tone,x,u,a,b,lod=2):
    bar(name,(depth,w),tone,lod,[(x,u,a),(x,u,b)])
def cross(name,width,depth,h,tone,x,y,z,lod=2):
    lo,hi=y-width/2,y+width/2
    if x==0 and z>6.3:
        lo=max(lo,exit_edge)
        if hi<=lo:return
    bar(name,(depth,h),tone,lod,[(x,lo,z),(x,hi,z)])
for x in [0,length]:
    cross('attic',18.9,1.12,.82,stone,x,0,6.94)
    cross('frieze',18.8,1.24,.27,trim,x,0,6.52)
    cross('drip',19.1,1.44,.14,light,x,0,6.37)
    cross('cornice',19.6,1.6,.25,light,x,0,7.44)
    cross('throat',19.4,1.52,.09,slate,x,0,7.27,1)
    cross('sill',19.4,1.47,.18,trim,x,0,7.68,1)
    cross('rail',19.6,1.27,.16,light,x,0,8.35)
    for i in range(-24,25):
        if x==0 and i*.372<exit_edge:continue
        post('balusters',.135,1.08,light,x,i*.372,7.72,8.29,1)
    for side in [-1,1]:
        for u,w in [(4.23,.31),(5.15,.39),(7.61,.54),(9.09,.56)]:
            y=u*side
            post('shaft',w,1.18,stone,x,y,-.16,6.38)
            post('base',w+.12,1.45,trim,x,y,-.22,.68)
            post('shoe',w+.17,1.53,slate,x,y,-.17,.24)
            post('face',w*.66,1.26,light,x,y,.76,5.72,1)
            for z,width,h,depth,color in [(.73,.2,.11,1.57,light),(5.8,.14,.18,1.42,trim),(6,.27,.19,1.54,stone),(6.18,.33,.14,1.63,light)]:
                cross('order-'+str(z).replace('.','-'),w+width,depth,h,color,x,y,z,1)
            if u>7 and (x!=0 or side>0):post('parapet',w+.04,1.29,stone,x,y,7.6,8.49)
        y=side*4.69
        cross('tablet-back',1.56,1.12,2.42,stone,x,y,5.12)
        cross('tablet',1.12,1.25,1.61,trim,x,y,5.00,1)
        cross('tablet-field',.94,1.29,1.42,stone,x,y,5.00,1)
        for n in range(3):
            r=.33+n*.11
            bar('walk-hood-'+str(n),(1.42-.1*n,.21),[light,trim,stone][n],2,arc(x,r+.18,2.69,r,y,14))
        cross('walk-cap',1.8,1.41,.13,light,x,y,3.99)
        for off in [-.39,.39]:
            cross('walk-spring',.37,1.47,.19,light,x,y+off,2.69)
        for j in range(6):
            cross('rustication',.56,1.31,.045,slate,x,side*9.1,1.1+.55*j,1)
        # Raised ashlar wings either side of the narrower bore.
        post('cheek',3.73,1.15,stone,x,side*7.17,-.2,6.41)
        for i in range(6):
            cross('course',3.66,1.25,.054,trim,x,side*7.15,.89+i*.86,1)
    for j in range(4):
        bar('hood-'+str(j),(1.2+j*.14,.25),[slate,light,stone,light][j],2,arc(x,1.31+j*.22,3.84,4.14+j*.17))
    for i in range(-10,11):
        u=i*.391
        t=math.sqrt(1-(u/4.65)**2)
        post('spandrel',.40,.99,stone,x,u,3.79+1.92*t,6.41)
    post('keystone',.65,1.9,light,x,0,5.26,6.55)
    post('keystone-face',.38,1.98,trim,x,0,5.47,6.31,1)
def run(name,size,color,u,z,lo=0,hi=length,lod=1):
    n=math.ceil((hi-lo)/4)
    bar(name,size,color,lod,[(lo+(hi-lo)*i/n,u,z) for i in range(n+1)])
for side in [-1,1]:
    run('walk',(.88,.19),'#969089',side*4.60,.083,lod=2)
    run('kerb',(.19,.24),'#beb2a1',side*4.19,.105,lod=2)
    run('tile',(.11,3.46),'#d4c9b6',side*5.01,1.84,lod=2)
    run('tile-line',(.13,.16),'#4b6666',side*4.99,1.21)
    run('rail-bed',(.33,.15),bronze,side*4.34,4.07)
    run('wire',(.04,.05),bronze,side*1.96,4.82,lod=0)
    run('stripe',(.105,.008),'#d69930',side*.103,.016)
    for i in range(55):
        j=(i+.5)*length/55
        run('lamp',(.23,.076),'#fff3ce',side*4.34,3.99,j-.81,j+.81)
for i in range(46):
    x=length*(i+.5)/46
    bar('vault',(length/46+.014,.13),'#ada596',2,arc(x,1.18,3.94,4.32,count=16))
    if i%2==1:bar('reveal',(.08,.05),'#65625c',1,arc(x,1.18,3.91,4.32,count=16))
export(file,road,'inferred: Blender profiles fitted to both September 2026 approaches, spacing and hidden lining estimated')
