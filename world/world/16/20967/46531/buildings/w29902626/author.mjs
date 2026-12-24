// Run in this directory with WORLDKIT pointing to a checkout and the local OSM
// building GeoJSON sequence as argument. Only building.json is used by the game.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const kit=resolve(process.env.WORLDKIT);
const earcut=createRequire(kit+'/package.json')('earcut').default;
const {fitRecord}=await import(kit+'/pipeline/lib/look-facade.mjs');
const {fitCheck,openRing,readBuildingFile}=await import(kit+'/pipeline/lib/building-file.mjs');
const {buildingFileSolids}=await import(kit+'/pipeline/lib/building-draw.mjs');
const {createProjection}=await import(kit+'/pipeline/lib/projection.mjs');
const made_by='author.mjs sha256:'+createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex');
const {origin,base,filbert_m,snapshot}=JSON.parse(readFileSync('datum.json','utf8'));
const ground=filbert_m-base.elevation_m;
const matches=readFileSync(process.argv[2],'utf8').split('\n').filter(s=>s.trim()).map(s=>JSON.parse(s))
  .filter(r=>r.properties['@type']==='way'&&r.properties['@id']===29902626);
if(matches.length!==1) throw Error('Expected only one church way');
const {geometry,properties}=matches[0];
if(geometry.type!=='MultiPolygon'||geometry.coordinates.length!==1||geometry.coordinates[0].length!==1||properties.height!=='23') throw Error('Map changed, compare against description');
const ring=openRing(geometry.coordinates[0][0].map(createProjection(origin).toPlan));
const {outline}=fitRecord(ring);
if(outline.lengths_m.length!==10||Math.abs(outline.lengths_m[4]-32.821)>.01||Math.abs(outline.e0_bearing_deg-170.721)>.02) throw Error('Review new footprint');
const key={map_id:'w29902626',snapshot},volumes=[];
const raw={
  format:'worldkit/building',version:1,key,
  written:{model:'Codex GPT-6',date:'2026-12-23',description:'description.md · w29902626 · 2026-12-23'},
  fit:{outline:{...outline,ev:'measured: OSM outline in place projection'},members:[],stands_on:'ground',base},
  frame:{origin:'e4.start',u_along:['e4']},volumes,
};
const C=18.125; // elevation axis halfway between surveyed spire centres
const wall='stone_terracotta.2', pale='stone_terracotta.15', shade='stone_terracotta.16',neutral='stone_terracotta.4',
      shadow='stone_terracotta.7',black='frame.0',glass='glass.2', gold='metal_sheet.18', white='metal_sheet.15',
      plaster='painted_smooth.18',grey='metal_sheet.2', brown='painted_smooth.12';
const n=x=>+x.toFixed(5);
const pi=Math.PI, {cos,sin}=Math;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const arc=(x,z,r,a,b,k)=>seq(k+1,i=>[x+r*cos(a+(b-a)*i/k),z+r*sin(a+(b-a)*i/k)]);
const circle=(x,z,r,k=16)=>arc(x,z,r,0,2*pi,k).slice(0,-1);
const rect=(l,r,b,t)=>[[l,b],[r,b],[r,t],[l,t]];
const arch=(x,z,r,k=10)=>arc(x,z,r,0,pi,k);
const arched=(x,b,z,r,k=10)=>[[x-r,b],[x+r,b],...arch(x,z,r,k)];
const archBand=(x,z,r,s,k=12)=>[...arch(x,z,s,k),...arch(x,z,r,k).reverse()];
const direction=p=>p.reduce((sum,[x,y],i)=>sum+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0);
let mesh;
function group(id,ev,swatch=wall,far='none'){
  mesh={id,kind:'solid',ev:'inferred: '+ev,swatch,far,made_by,vertices:[],triangles:[],parts:[]};
  volumes.push(mesh);
}
function add(points,faces,swatch){
  if(!swatch)throw Error(mesh.id+': missing colour');
  const count=mesh.vertices.length,start=mesh.triangles.length;
  if(swatch!==mesh.swatch){
    let part=mesh.parts.find(p=>p.swatch===swatch);
    if(!part){part={id:swatch.replace('.','-'),swatch,ranges:[]};mesh.parts.push(part)}
    const end=part.ranges.at(-1);
    if(end&&end[0]+end[1]===start)end[1]+=faces.length;
    else part.ranges.push([start,faces.length]);
  }
  mesh.vertices.push(...points.map(([x,y,z])=>[n(C+x),n(y),n(z+ground)]));
  mesh.triangles.push(...faces.map(t=>t.map(i=>i+count)));
}
// Loft two counterclockwise sections, including concave outlines.
function loft(a,b,fn,sw){
  if(direction(a)<0){a=[...a].reverse();b=[...b].reverse()}
  const k=a.length,coords=[...a.map(p=>fn(...p,0)),...b.map(p=>fn(...p,1))],faces=[];
  for(const [p,top] of [[a,0],[b,1]]){
    const t=earcut(p.flat());
    if(t.length!==3*(k-2))throw Error(mesh.id+' degenerate cross-section '+JSON.stringify(p));
    for(let i=0;i<t.length;i+=3)faces.push(top?t.slice(i,i+3).map(x=>x+k):t.slice(i,i+3).reverse());
  }
  for(let i=0;i<k;i++){const j=(i+1)%k;faces.push([i,j,j+k],[i,j+k,i+k])}
  add(coords,faces,sw);
}
const face=(x,y,a=0)=>(u,z,d)=>[x+u*cos(a)+d*sin(a),y+u*sin(a)-d*cos(a),z];
const front=face(0,0);
function panel(f,p,a,b,sw){
  if(!(a<b)) throw Error(mesh.id+' inconsistent depths');
  loft(p,p,(x,z,t)=>f(x,z,t?b:a),sw);
}
function box(f,x,w,b,t,a,d,sw){panel(f,rect(x-w/2,x+w/2,b,t),a,d,sw)}
function frustum(x,y,r,s,b,t,k,sw){
  const ring=r=>seq(k,i=>[x+r*cos(pi*(2*i+1)/k+.005),y+r*sin(pi*(2*i+1)/k+.005)]);
  loft(ring(r),ring(s),(u,v,q)=>[u,v,q?t:b],sw);
}
function post(f,x,d,r,b,t,sw,k=8){
  const [u,v]=f(x,b,d);
  frustum(u,v,r,r,b,t,k,sw);
}
function cross(f,x,z,w,h,d,sw){
  const r=w*.5,a=w*.082,b=h*.695;
  const half=[[a,0],[a,b-a],[r*.74,b-a],[r,b-a*1.8],[r,b+a*1.8],[r*.74,b+a],[a,b+a],[a,h-a],[a*1.55,h-a*.6],[0,h]];
  panel(f,[...half,...half.slice(0,-1).reverse().map(([u,v])=>[-u,v])].map(([u,v])=>[x+u,z+v]),-d,d,sw);
}
function ridge(f,x,r,z,h,w,a,d,sw){
  panel(f,[[x-r,z],[x,z+h],[x+r,z],[x+r,z+w],[x,z+h+w],[x-r,z+w]],a,d,sw);
}
function verify(){
  for(const v of volumes)if(v.parts?.length===0)delete v.parts;
  console.log('Authored triangles',volumes.reduce((s,v)=>s+(v.triangles?.length||0),0));
  const file=readBuildingFile(raw,'church');
  const fit=fitCheck(file,{...key,outline:ring,stands_on:'ground',members:[]});
  if(!fit.fits)throw Error(fit.failures.join('\n'));
  const out=buildingFileSolids(raw,file,fit);
  if(out.massing.not_drawn?.length)throw Error(JSON.stringify(out.massing.not_drawn));
  console.log('Volumes',volumes.length,'Checks',fit.reports,'Triangles',out.triangles,'Massing',Object.keys(out.massing).map(k=>[k,out.massing[k].length]));
  writeFileSync('building.json',JSON.stringify(raw)+'\n');
}
// Datum z=0 is the front-centre ground. Use the low survey datum for all footings.
const baseNote='B23 roof returns and undated plan view, relative to front centre';
function block(id,l,r,a,b,z,t,sw,ev=baseNote){
  volumes.push({id,kind:'prism',plan:{polygon:rect(n(l+C),n(r+C),a,b)},z:[n(z+ground),n(t+ground)],swatch:sw,ev:'inferred: '+ev});
}
const aisle=14.66, A=10.325;
const roof='roof_gravel_or_pavers.4';
block('body',-aisle,aisle,2.1,48,-ground,19.93,plaster);
block('aisles',-aisle,aisle,2.1,48,19.93,20.18,roof);
block('clerestory',-6.18,6.18,2.1,39.35,20.18,22.68,wall);
block('nave',-6.18,6.18,2.1,39.35,22.68,22.86,roof);
block('west-wing',-26.85,-aisle,38.3,48,-ground,12.51,plaster);
block('west-roof',-26.85,-aisle,38.3,48,12.51,12.74,'roof_membrane.3');
block('west-upstand',-20.75,-17.44,42,47.5,12.74,16.42,plaster);
block('rear-upstand',-8.72,-3.84,42.69,47.88,20.18,25.64,plaster);
block('rear-cope',-8.86,-3.7,42.55,48,25.64,25.91,neutral);
for(const s of [-1,1]){
  const name=s<0?'west':'east';
  const X=s*A;
  block(name+'-aisle-parapet',s*14.54-.12,s*14.54+.12,8.9,48,20.18,21.53,wall);
  block(name+'-nave-parapet',s*6.08-.1,s*6.08+.1,8.9,39.35,22.86,23.14,pale);
  const ev='D, S1 and B23, recess behind main door';
  block(name+'-facade',s<0?-aisle:1.47,s<0?-1.47:aisle,0,2.1,-ground,21.91,wall,ev);
  block(name+'-podium',X-4.18,X+4.18,.12,8.6,20.18,24.48,wall,'SW, T and B23, tower podium');
}
block('landing',-1.47,1.47,1.117,2.1,-ground,2.1,neutral,'D stone stair landing');
block('entry-head',-1.47,1.47,0,2.1,6.02,21.91,wall,'D, S1 lintel and rose backing');
block('front-string',-aisle,aisle,-.04,2.1,21.91,22.28,shade,'T and E gable imposts');
block('rear-wall',-aisle,aisle,47.8,48,20.18,21.53,plaster);

// The residence stops at u=0 on the map. W and R show the last arched pair
// above a glazed door on the link, where the B23 tile ridge spans the seam.
// Keep the wall in the mapped footprint, with only the eave and trim projecting.
const linkEv='R and W, three-storey link from residence to outer pilaster, B23 front roof strip';
const linkRight=C-aisle;
const linkCentre=linkRight/2-C;
block('west-link',-C,-aisle,0,3.926,-ground,10.701,wall,linkEv);
group('link-tiles',linkEv,'roof_tile.5','bounds');
const roofProfile=[[-.994,10.701],[3.979,10.701],[3.979,10.77],[1.677,11.807],[-.994,10.816]];
loft(roofProfile,roofProfile,(v,z,t)=>[t?-aisle:-C,v,z],'roof_tile.5');
group('link-front',linkEv);
{
  const u=linkCentre;
  // Stone frame with a metallic centre mullion, transom and two dark lights.
  box(front,u,2.388,-1.392,1.979,-.06,.092,shade);
  box(front,u,2.098,-1.356,1.756,.082,.119,'glass.0');
  for(const i of [-1,0,1])box(front,u+1.022*i,.084,-1.347,1.796,.103,.176,neutral);
  box(front,u,2.133,1.107,1.188,.115,.185,neutral);
  box(front,u,2.511,1.942,2.074,-.034,.227,pale);
  box(front,u,linkRight-.068,2.232,2.329,-.14,.187,pale);
  for(const i of [-1,1]){
    const x=u+.487*i;
    box(front,x,.877,3.559,5.699,-.046,.067,'glass.5');
    box(front,x,.90,4.561,4.643,.049,.122,pale);
    panel(front,arched(x,7.396,9.056,.405,10),-.038,.061,'glass.5');
    panel(front,archBand(x,9.032,.392,.483,10),.044,.174,pale);
    box(front,x,.843,8.625,8.719,.057,.159,pale);
    box(front,x,.908,9.018,9.086,.052,.183,wall);
  }
  for(const z of [3.46,7.28])box(front,u,2.111,z,z+.133,-.05,.198,pale);
  for(const z of [9.73,10.244])box(front,u,linkRight-.048,z,z+.125,-.086,.263,pale);
  for(let j=-2;j<=2;j++){
    const x=u+j*.663;
    box(front,x,.446,9.851,10.251,-.044,.124,shade);
    box(front,x,.346,9.923,10.194,.115,.191,wall);
    box(front,x+.302,.122,9.814,10.275,.089,.324,neutral);
  }
  box(front,u,linkRight-.014,10.349,10.681,-.068,.646,neutral);
  box(front,u,linkRight-.028,10.565,10.695,.633,.896,pale);
}

for(const s of [-1,1]){
  const name=s<0?'west':'east', X=s*A,Y=4.3;
  const towerNote='E and T open belfry, B23 shaft and platform at 24.5 and 34.7 m';
  block(name+'-sill',X-3.5,X+3.5,.8,7.8,24.48,25.04,neutral,towerNote);
  block(name+'-cap',X-3.06,X+3.06,1.24,7.36,33.45,34.78,wall,towerNote);
  // Piers carry the chamber. The arches are through openings, seen from both sides.
  for(const i of [-1,1])for(const j of [-1,1]){
    const id=name+(i<0?'-w':'-e')+(j<0?'s':'n');
    block(id+'-pier',X+2.5*i-.69,X+2.5*i+.69,Y+2.5*j-.69,Y+2.5*j+.69,25.04,33.45,pale,towerNote);
    for(const [kind,b,t,r,d] of [['lower',24.49,32.35,.88,3.62],['upper',33.63,41.54,.76,2.665]]){
      const x=X+i*d,y=Y+j*d;
      group(id+'-'+kind,'E and T two sets of pinnacles at surveyed extremities',pale,'bounds');
      frustum(x,y,r,r*.92,b,b+1.28,8,wall);
      for(let h=0;h<4;h++){
        const a=pi*(.25+.5*h);
        frustum(x+.64*r*cos(a),y+.64*r*sin(a),.185,.144,b+1.26,b+3.93,5,pale);
      }
      frustum(x,y,r*.87,r,b+3.89,b+4.27,8,pale);
      frustum(x,y,r*.91,.078,b+4.26,t-.79,8,white);
      frustum(x,y,.08,.055,t-.81,t,6,gold);
    }
  }
  for(let q=0;q<4;q++){
    const angle=q*pi/2, f=face(X,Y,angle);
    group(name+'-opening-'+q,towerNote);
    const head=[[-2.23,33.68],[2.23,33.68],[2.23,29.97],...arch(0,29.97,1.91,12),[-2.23,29.97]];
    panel(f,head,2.36,3.16,wall);
    panel(f,archBand(0,29.94,1.86,2.14),3.13,3.36,pale);
    panel(f,archBand(0,29.92,2.17,2.33),3.12,3.26,shade);
    for(const i of [-1,1]){
      post(f,i*1.93,3.18,.189,24.94,30.06,pale,6);
      post(f,i*.61,2.88,.123,24.97,29.19,pale,5);
    }
    // Three small arches in the broad opening and quatrefoil-like upper lights.
    const tracer=[...arch(0,29.71,1.846,12),[-1.846,29.05],
      ...[-1.222,0,1.222].flatMap(u=>arch(u,29.05,.545,6).reverse()),[1.846,29.05]];
    panel(f,tracer,2.72,3.06,pale);
    for(const i of [-1,0,1])panel(f,circle(i*.91,30.57-.41*Math.abs(i),.315,6),3.05,3.087,shadow);
    panel(f,[[-2.91,33.27],[2.91,33.27],[2.91,34.51],[0,36.89],[-2.91,34.51]],2.95,3.12,wall);
    ridge(f,0,3.03,34.36,2.46,.24,3.05,3.32,pale);
    if(s<0 && (q===0||q===3)){
      panel(f,circle(0,34.1,1.48,24),3.08,3.22,shade);
      panel(f,circle(0,34.1,1.31,24),3.21,3.29,black);
      for(let k=0;k<12;k++){
        const a=pi*k/6;
        panel(f,rect(-.055,.055,.91,1.22).map(([u,v])=>[u*cos(a)-v*sin(a),34.1+u*sin(a)+v*cos(a)]),3.28,3.34,pale);
      }
      panel(f,[[-.057,34.05],[.036,34.2],[.88,34.57],[.095,34.04],[-.59,33.56]],3.277,3.39,gold);
    }else{
      for(let i=-3;i<=3;i++)panel(f,arched(i*.51,33.18,35.79-.43*Math.abs(i),.187,3),3.1,3.155,shade);
    }
  }
  const lantern='E, SW, T open polygonal lantern, B23 rim heights and taper';
  group(name+'-drum',lantern,wall,'plan');
  frustum(X,Y,1.99,1.98,34.78,38.27,8,wall);
  frustum(X,Y,2,2.27,38.24,40.2,8,pale);
  frustum(X,Y,2.34,2.32,40.18,40.72,8,neutral);
  group(name+'-lantern',lantern,pale,'bounds');
  for(let k=0;k<8;k++){
    const a=(2*k+1)*pi/8+.005,f=face(X,Y,k*pi/4+.005);
    frustum(X+1.74*cos(a),Y+1.74*sin(a),.19,.19,40.705,45.42,6,pale);
    panel(f,archBand(0,44.69,.466,.603,6),1.48,1.75,pale);
    for(let i=-1;i<=1;i++)panel(f,arched(.453*i,38.64,39.69,.165,3),1.84,2.12,shade);
  }
  for(const [level,b,t,r,R,sw] of [
    ['crown',45.28,45.98,2.02,2.15,pale],['skirt',45.98,47.66,2.05,1.58,white],
    ['cone',47.66,50.7,1.58,.99,white],['belt',50.7,50.96,1.15,1.13,neutral],
    ['spire',50.96,54.8,.985,.18,white],['pike',54.8,55.56,.26,.16,gold]]){
    group(name+'-'+level,lantern,sw,'plan');
    frustum(X,Y,r,R,b,t,8,sw);
  }
  group(name+'-cross','SW, T and B23 cross span 2.2 m, top 58 m',gold);
  cross(face(X,Y),0,55.53,2.12,2.47,.11,gold);
}
// Filbert elevation. Radii from S1 and D scaled to surveyed tower spacing.
function radial(f,x,z,k,r,R,w,a,b,sw,phase=0){
  for(let i=0;i<k;i++){
    const angle=phase+i*2*pi/k;
    panel(f,rect(-w/2,w/2,r,R).map(([u,v])=>[x+u*cos(angle)-v*sin(angle),z+u*sin(angle)+v*cos(angle)]),a,b,sw);
  }
}
function disc(f,x,z,r,a,b,sw,k=24){panel(f,circle(x,z,r,k),a,b,sw)}
function gallery(f,x,count,pitch,b,t){
  const start=x-(count-1)*pitch*.5;
  for(let i=0;i<count;i++){
    const u=start+pitch*i;
    panel(f,arched(u,b,t,.476*pitch,4),-.04,.066,shade);
    panel(f,arched(u,b+.019,t-.075,.312*pitch,4),.055,.094,shadow);
    panel(f,archBand(u,t,.356*pitch,.49*pitch,4),.046,.245,pale);
  }
  for(let i=0;i<=count;i++){
    const u=start+pitch*(i-.5);
    post(f,u,.12,.084,b-.03,t-.085,pale,4);
    box(f,u,.226,t-.1,t+.017,.069,.263,wall);
  }
  box(f,x,count*pitch+.18,b-.166,b+.02,-.085,.303,pale);
}
group('rose','S1 twelve-spoke rose and concentric reveal');
const zr=17.73;
disc(front,0,zr,2.614,-.06,.187,shade,28);
disc(front,0,zr,2.524,.166,.303,pale,28);
disc(front,0,zr,2.388,.298,.327,neutral,28);
disc(front,0,zr,2.213,.325,.363,shadow,28);
disc(front,0,zr,2.049,.347,.386,glass,28);
radial(front,0,zr,12,.235,1.62,.086,.379,.526,pale);
for(let k=0;k<12;k++){
  const a=(k+.5)*pi/6;
  const shape=archBand(0,1.455,.291,.382,6).map(([u,v])=>[u*cos(a)-v*sin(a),zr+u*sin(a)+v*cos(a)]);
  panel(front,shape,.37,.51,wall);
  const dir=k*pi/6;
  panel(front,[[-.092,1.603],[0,2.08],[.092,1.603],[0,1.464]].map(([u,v])=>[u*cos(dir)-v*sin(dir),zr+u*sin(dir)+v*cos(dir)]),.374,.533,pale);
}
disc(front,0,zr,.337,.38,.56,pale);
disc(front,0,zr,.212,.55,.574,black);

group('gallery','S1 arcade of five, thirteen, five directly above the corbel table');
gallery(front,0,13,.835,12.99,14.14);
for(const s of [-1,1])gallery(front,s*A,5,1.095,12.99,14.14);
box(front,0,29.22,12.26,12.37,-.05,.195,shade);
box(front,0,29.26,12.73,12.849,-.025,.262,neutral);
for(const [x,count] of [[-A,15],[0,30],[A,15]]){
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)*.5)*.357;
    box(front,u,.131,12.397,12.765,-.045,.225,wall);
  }
}
group('courses','D and S1 three-channel pilasters and projecting spring courses');
for(const s of [-1,1]){
  for(const x of [s*6.52,s*13.88]){
    box(front,x,1.548,-ground+.05,22.1,-.17,.374,wall);
    box(front,x,1.623,-ground+.1,2.26,-.14,.47,neutral);
    box(front,x,1.71,2.235,2.4,-.1,.565,pale);
    box(front,x,1.66,7.19,7.51,-.087,.487,pale);
    for(let i=-1;i<=1;i++)box(front,x+i*.47,.389,7.47,21.96,.367,.513,neutral);
  }
  for(const x of [s*8.044,s*12.64]){
    for(const z of [7.62,16.9,19.91])box(front,x,.31,z,z+.893,-.051,.048,shadow);
  }
  const u=s*A;
  disc(front,u,9.985,2.075,-.116,.143,shade,24);
  disc(front,u,9.985,1.995,.139,.27,pale,24);
  disc(front,u,9.985,1.811,.242,.311,shade,24);
  disc(front,u,9.985,1.566,.309,.362,wall,24);
  radial(front,u,9.985,26,1.58,1.754,.079,.303,.34,pale);
  if(s<0){
    for(let i=-4;i<=4;i++){
      const a=i*.235;
      panel(front,[[0,.14],[.07,1.38],[0,1.61],[-.07,1.38]].map(([x,z])=>[u+x*cos(a)-z*sin(a),9.48+x*sin(a)+z*cos(a)]),.355,.413,neutral);
    }
    box(front,u,.335,8.959,9.636,.36,.43,shade);
  }else{
    for(let k=0;k<3;k++){
      const a=k*2*pi/3;
      const x=u+.69*cos(a),z=9.985+.69*sin(a);
      disc(front,x,z,.572,.353,.39,shade,14);
      disc(front,x,z,.433,.383,.421,wall,14);
    }
    cross(face(u,-.413),0,9.14,.98,1.84,.058,neutral);
  }
  for(const [u,w] of [[s*8.98,11.2]]){
    box(front,u,w,6.83,6.94,-.24,.223,shade);
    box(front,u,w,7.265,7.397,-.18,.287,pale);
  }
}
// T and E show the peaked side parapet continuing round the corner.
function gable(f,x,r,h,N,a,b){
  const z=21.95;
  panel(f,[[x-r,z-.43],[x+r,z-.43],[x+r,z],[x,z+h],[x-r,z]],a,b,wall);
  ridge(f,x,r+.04,z-.53,h,.144,b-.045,b+.078,shade);
  ridge(f,x,r+.073,z-.146,h,.25,b-.052,b+.197,pale);
  for(let i=-N;i<=N;i++){
    const u=r*i/(N+1);
    const t=z+h*(1-Math.abs(u)/r)-.64;
    panel(f,arched(x+u,t-.449,t,.19,4),b-.018,b+.029,shade);
  }
}
group('central-gable','E, S1 and B23 central peak',wall,'bounds');
gable(front,0,6.66,6.41,10,-2.2,.184);
group('middle-cross','E, S1 and B23 central cross at about 32 m',gold);
cross(face(0,.28),0,28.29,2.33,3.56,.22,gold);
for(const s of [-1,1]){
  const id=s<0?'west':'east';
  group(id+'-gable','E and T smaller gables flanking the rose');
  gable(front,s*A,3.48,2.34,5,-.29,.313);
  const f=face(s*14.66,4.35,s*pi/2);
  group(id+'-return','SW and E belfry flank and parapet return');
  gable(f,0,3.48,2.34,5,-.38,.224);
  if(s<0){
    gallery(f,0,5,1.038,13.02,14.14);
    for(const i of [-1,0,1])box(f,i*1.08,.66,16.88,18.65,-.108,.051,'glass.0');
  }else{
    for(const i of [-1,0,1])panel(f,archBand(i*1.64,19.36,.699,.79,6),-.083,.133,neutral);
  }
}
// D: grey steps fan out to the pavement. The entry recess returns on both sides.
group('steps','D, flight beneath the projecting jambs and dark railings',neutral);
for(let i=0;i<12;i++){
  const a=-1.46+i*.212;
  box(front,0,2*(3.807-i*.211),-1.38+i*.009,.175*(i+1),-a-.245,-a,neutral);
}
for(const s of [-1,1]){
  // D: rails follow the fanning edge up to the inset landing. Keep the
  // dogleg in front of the stepped shaft bases. The side runs follow grade.
  const path=[[8.457,-.66,.88+s*.633],[6.52,-.674,.884+s*.468],
    [4.23,-.684,.924+s*.292],[4.057,-1.112,.94+s*.214],[3.54,-1.386,.945],
    [2.88,-1.123,1.159],[2.277,-.891,1.354],[1.531,-.582,1.612],
    [1.341,.063,2.134],[1.341,1.183,2.982]];
  for(const i of [4,6,7,8,9]){
    const [x,v,z]=path[i];
    post(front,s*x,-v,.039,z-1.037,z+.008,black,6);
  }
  for(const i of [0,1,2]){
    const [x,v,z]=path[i];
    box(front,s*x,.058,z-.117,z-.055,-.013,-v+.028,black);
    box(front,s*x,.057,z-.083,z+.016,-v-.027,-v+.029,black);
  }
  const rail=rect(-.036,.036,-.038,.038);
  for(let i=1;i<path.length;i++){
    const [[a,b,h],[c,d,k]]=path.slice(i-1,i+1);
    const length=Math.hypot(c-a,d-b),dx=(c-a)/length,dy=(d-b)/length;
    const angle=(x,z,t)=>{
      const [u,v,j]=path[i-1+t],over=t?.012:-.012;
      return [s*u-dy*x+s*dx*over,v+s*dx*x+dy*over,j+z];
    };
    loft(rail,rail,angle,black);
  }
}
group('portal','D tall recessed doorway, dark wood and incised panel divisions',brown);
box(front,0,2.92,2.09,6.015,-2.128,-2.048,black);
for(const s of [-1,1]){
  box(front,s*.726,1.405,2.117,5.147,-2.053,-2.01,brown);
  for(let k=0;k<3;k++)box(front,s*.726,1.215,2.289+k*.954,3.119+k*.954,-2.019,-1.968,'wood_siding.12');
  box(front,s*.172,.062,3.073,3.494,-1.977,-1.912,gold);
  box(front,s*1.538,.17,2.111,6.432,-1.607,.146,shade);
}
box(front,0,3.32,6.008,6.464,-.103,.188,neutral);
box(front,0,3.54,6.431,6.573,-.091,.213,pale);
const spring=7.018;
panel(front,arch(0,6.574,1.613,15),-.104,.126,shade);
for(let i=0;i<9;i++){
  const a=.141+(pi-.282)*i/8;
  disc(front,1.211*cos(a),6.63+1.211*sin(a),.105,.11,.142,shadow,6);
}
disc(front,0,7.315,.162,.116,.165,wall,8);
panel(front,[[-.925,6.66],[-.269,6.977],[-.131,7.183],[.155,7.183],[.26,6.99],[.913,6.66]],.123,.164,wall);
group('archivolts','D concentric rolls, recessed bands and capitals',wall);
for(const [i,[r,R,d,sw]] of [
  [1.58,1.824,.159,shade],[1.81,2.177,.31,neutral],[2.137,2.265,.258,shade],
  [2.262,2.692,.545,pale],[2.651,2.78,.438,shade],[2.758,3.166,.767,wall],
  [3.129,3.362,.63,shade],[3.345,3.607,.891,pale],[3.591,3.731,.859,shade],
  [3.712,3.932,.983,wall]].entries()){
  panel(front,archBand(0,spring+.008*i,r,R,15),-.051-.009*i,d,sw);
}
// A fluted shaft has moving ridges around its circumference. Each ring is
// shared by its two adjoining courses. The ends close inside the capitals.
function shaft(x,y,z,t,r){
  const k=8,m=11,p=[],faces=[];
  for(let j=0;j<=m;j++){
    for(let i=0;i<k;i++){
      const a=2*pi*i/k+.431*j,radius=r*(i%2?.756:1);
      p.push([x+radius*cos(a),y+radius*sin(a),z+(t-z)*j/m]);
      if(j<m){
        const a=j*k+i,b=j*k+(i+1)%k;
        faces.push([a,b,b+k],[a,b+k,a+k]);
      }
    }
  }
  p.push([x,y,z],[x,y,t]);
  const h=m*k;
  for(let i=0;i<k;i++)faces.push([p.length-2,(i+1)%k,i],[p.length-1,h+i,h+(i+1)%k]);
  add(p,faces,pale);
}
group('jambs','D stepped plinths beneath three spiralling shafts on either side');
for(const s of [-1,1]){
  for(let i=0;i<3;i++){
    const u=s*(1.956+i*.56),d=.189+i*.245;
    box(front,u,.543,1.31+i*.013,6.976,-.632,d,shade);
    box(front,u,.554,1.38+i*.016,2.329,-.14,d+.283,neutral);
    shaft(u,-d-.022,2.291,6.68,.272);
    box(front,u,.551,6.632,7.005,-.139,d+.263,wall);
    box(front,u,.558,6.981,7.13,-.151,d+.324,pale);
  }
  box(front,3.66*s,.557,-1.17,7.059,-.061,.848,wall);
  box(front,3.66*s,.601,-1.19,2.227,-.042,.937,neutral);
  box(front,3.66*s,.63,7.016,7.17,-.094,1.051,pale);
  const x=s*4.82;
  panel(front,arched(x,3.271,5.516,.251,6),-.042,.098,glass);
  panel(front,archBand(x,5.515,.245,.365,7),-.025,.203,pale);
  for(const sign of [-1,1])box(front,x+sign*.328,.109,3.167,5.53,-.015,.189,wall);
  box(front,x,.889,3.058,3.243,-.024,.289,neutral);
  ridge(front,x,.537,5.732,.524,.14,-.019,.303,pale);
}
group('side-portals','D side doors, recessed tympana and steep carved hoods');
for(const s of [-1,1]){
  const x=s*A;
  box(front,x,2.218,-1.52,3.91,-.106,.142,shade);
  box(front,x,1.878,-1.425,3.694,.131,.159,shadow);
  box(front,x,1.758,-1.394,3.601,.148,.182,s<0?neutral:brown);
  box(front,x,3.532,3.792,4.189,-.04,.52,wall);
  for(const i of [-1,1]){
    box(front,x+1.433*i,.452,-1.612,5.576,-.027,.54,wall);
    post(front,x+1.217*i,.481,.146,2.029,3.865,pale,6);
    box(front,x+1.433*i,.56,5.333,5.517,-.018,.696,pale);
  }
  panel(front,arch(x,4.177,1.275,12),-.15,.234,shade);
  panel(front,archBand(x,4.162,1.237,1.49,12),-.093,.61,pale);
  ridge(front,x,1.519,5.303,1.232,.25,-.085,.728,wall);
  ridge(front,x,1.567,5.558,1.231,.097,-.145,.789,pale);
  frustum(x,-.35,.156,.055,6.591,6.987,6,neutral);
}
// N sees only part of the rear wall. Keep the western extension undecorated.
const rear=face(0,48,pi);
group('alley','N spacing of visible sash group, paired arched windows and belt course');
for(const u of [-12.11,-9.56,-6.96,-4.47,-1.9,3.58,6.31]){
  box(rear,u,1.272,3.74,6.114,-.058,.076,'glass.4');
  for(const z of [4.643,5.51])box(rear,u,1.29,z,z+.064,.057,.128,grey);
  box(rear,u,1.48,3.597,3.759,-.048,.185,neutral);
}
for(const i of [0,1])panel(rear,arched(.357+i*1.045,3.765,5.745,.404,7),-.058,.08,'glass.0');
box(rear,.883,2.199,3.581,3.803,-.076,.181,neutral);
box(rear,0,29.223,2.815,3.074,-.083,.119,neutral);
box(rear,6.542,1.857,.73,2.332,-.152,.067,shadow);
box(rear,-1.614,24.045,10.25,10.609,-.118,1.087,plaster);
box(rear,-1.614,24.077,10.572,11.463,.976,1.212,neutral);
for(let i=-3;i<=2;i++){
  panel(rear,[[3.991*i,9.046],[3.991*i+.217,9.046],[3.991*i+.217,10.296],[3.991*i,10.296]],-.04,1.028,plaster);
}
post(rear,.854,.177,.092,-1.323,10.33,grey,6);

group('corbels','D, R, B and S1, four projecting corbels with winged relief figures');
for(const s of [-1,1])for(const outer of [false,true]){
  const x=s*(outer?13.88:6.52);
  frustum(x,-.53,.143,.465,6.08,6.911,6,shade);
  frustum(x,-.53,.57,.491,6.898,7.625,6,neutral);
  frustum(x,-.53,.56,.645,7.611,7.784,6,pale);
  panel(front,arched(x,7.019,7.271,.161,6),.81,1.041,shade);
  ridge(front,x,.239,7.297,.223,.087,.796,1.109,pale);
  if(outer){
    // R and B show projecting animal heads above the broader carved bodies.
    frustum(x,-.741,.394,.357,7.752,8.557,8,wall);
    frustum(x,-.88,.274,.214,8.499,8.928,8,pale);
    frustum(x,-1.11,.162,.133,8.53,8.734,6,neutral);
    for(const i of [-1,1]){
      box(front,x+.178*i,.154,7.772,8.199,.953,1.147,pale);
      frustum(x+.198*i,-.873,.087,.034,8.788,8.997,5,neutral);
    }
  }else if(s<0){
    frustum(x,-.708,.327,.247,7.755,8.811,7,neutral);
    frustum(x,-.742,.196,.148,8.799,9.171,7,pale);
    box(front,x,.393,7.856,8.269,.881,1.092,wall);
  }else{
    frustum(x,-.719,.259,.113,7.755,8.873,7,neutral);
    frustum(x,-.772,.149,.125,8.83,9.047,7,pale);
    frustum(x,-.906,.059,.078,8.868,8.958,5,shade);
  }
  for(const i of [-1,1]){
    panel(front,[[x+.18*i,8.046],[x+.53*i,8.227],[x+.628*i,8.733],[x+.35*i,8.62],[x+.216*i,8.393]],.358,.695,wall);
  }
}
// Visible narrow rhythm over the west return in SW.
group('west-clerestory','SW rectangular windows along upper west wall');
const west=face(-aisle,0,-pi/2);
for(let k=0;k<4;k++){
  const x=-12.775-6.194*k;
  for(let i=-2;i<=2;i++)box(west,x+i*.916,.69,17.085,18.88,-.015,.027,'glass.5');
  box(west,x,4.659,16.933,17.122,-.021,.144,neutral);
}

verify();
