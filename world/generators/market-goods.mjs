// Reusable counter goods. Each entry contains closed, single-swatch solids
// in metres, upright on z=0, with the label facing -y. All dimensions and
// packaging are illustrative. No brands, photography or external textures.
// Profiles below use millimetres. Rings run counterclockwise viewed from above.
const chalk = "painted_smooth.0", milk = "painted_smooth.1", dough = "painted_smooth.3";
const toast = "painted_smooth.16", crust = "painted_smooth.13", cocoa = "painted_smooth.12";
const red = "painted_smooth.7", port = "painted_smooth.15", green = "painted_smooth.17";
const black = "smooth_panel.5", silver = "metal_sheet.16", gold = "metal_sheet.18";
const olive = "metal_sheet.19", teal = "metal_sheet.13", blue = "metal_sheet.12";
const tau = 2 * Math.PI;
const oval = (n, x, y, z, a, b, wave = 0) => Array.from({length:n}, (_,i) => {
  const t = tau*i/n, k = 1+wave*Math.cos(6*t);
  return [x+a*k*Math.cos(t), y+b*k*Math.sin(t), z];
});

function model(draw) {
  const shells = [];
  function loft(swatch, rings) {
    const n = rings[0].length, top = n*(rings.length-1), triangles = [];
    const vertices = rings.flat().map(p => p.map(x => Math.round(x*10)/10000));
    // Corrugated shells have a star-shaped lip. Cap from the axis to
    // preserve the scallops, including the indentations on the narrow end.
    if (n===24) {
      const base=vertices.length;
      vertices.push([0,0,vertices[0][2]],[0,0,vertices[top][2]]);
      for(let j=0;j<n;j++) triangles.push([base,(j+1)%n,j],[base+1,top+j,top+(j+1)%n]);
    } else {
      for(let j=1;j<n-1;j++) triangles.push([0,j+1,j],[top,top+j,top+j+1]);
    }
    for(let j=0;j<top;j++) {
      const k=(j+1)%n===0 ? j+1-n : j+1;
      triangles.push([j,k,k+n],[j,k+n,j+n]);
    }
    shells.push({swatch,vertices,triangles});
  }
  function turn(mat, x, y, profile, n=12) {
    loft(mat,profile.map(([z,r,b=r]) => oval(n,x,y,z,r,b)));
  }
  function band(mat,x,y,z,h,r,n) {
    turn(mat,x,y,[[z,r],[z+h,r]],n);
  }
  function cut(mat,outline,z,h) {
    loft(mat,[z,z+h].map(height=>outline.map(([x,y])=>[x,y,height])));
  }
  function slab(mat,x,y,z,w,d,h,bevel=0) {
    // Leave at least 4 mm on the flats after beveling. Smaller plates
    // have square edges so their corners survive millimetre tile rounding.
    const a=w/2, b=d/2, r=Math.min(w,d)<8 ? 0 : Math.min(bevel, a-2, b-2);
    const pts=r ? [[r-a,-b],[a-r,-b],[a,r-b],[a,b-r],[a-r,b],[r-a,b],[-a,b-r],[-a,r-b]]
                : [[-a,-b],[a,-b],[a,b],[-a,b]];
    cut(mat,pts.map(([u,v])=>[x+u,y+v]),z,h);
  }
  // A section normal to x. Shift its centre to bend the spine of a loaf or fish.
  function spine(mat,rows,n=10) {
    loft(mat,rows.map(([x,y,z,a,b])=>oval(n,y,z,x,a,b).map(([v,w,u])=>[u,v,w])));
  }
  draw({loft,turn,band,cut,slab,spine});
  const z0=Math.min(...shells.flatMap(s=>s.vertices.map(p=>p[2])));
  for(const shell of shells) for(const p of shell.vertices) p[2]=Number((p[2]-z0).toFixed(4));
  return shells;
}

function bottle(wine) {
  return model(({turn,band,slab})=>{
    const r=wine?41:37, shoulder=wine?194:180, h=wine?313:281;
    turn(wine?black:olive,0,0,[[0,r-5],[6,r],[shoulder,r],[shoulder+14,r-4],
      [shoulder+31,20],[shoulder+46,15],[h-8,15]],16);
    const foil=wine?port:green;
    band(foil,0,0,h-49,46,16);
    band(gold,0,0,h-42,6,17);
    turn(foil,0,0,[[h-15,18],[h-4,19],[h,16]]);
    band(milk,0,0,48,wine?94:105,r+1.8,16);
    for(const z of [55,129]) band(foil,0,0,z,5,r+3,16);
    // Raised cartouche and a gold seal on the paper.
    slab(foil,0,-r-1,69,35,9,46,4);
    slab(gold,0,-r-6,82,17,5,18,2);
  });
}

export const marketGoods = {
  "olive-oil": bottle(false),
  wine: bottle(true),
  "tea-caddy": model(({turn,band,slab})=>{
    turn(green,0,0,[[0,53],[7,59],[156,59],[161,54]],16);
    for(const z of [4,17,128,151]) band(gold,0,0,z,6,61,16);
    turn(gold,0,0,[[155,62],[166,61],[171,54],[174,28]],16);
    band(green,0,0,172,11,17);
    slab(milk,0,-57,36,52,9,78,4);
    for(const x of [-10,10]) slab(green,x,-63,x<0?55:70,12,6,27,2);
  }),
  latte: model(({turn,loft,band})=>{
    turn(chalk,0,0,[[0,62],[5,82],[10,87],[15,85],[9,57]],16);
    turn(green,0,0,[[8,30],[15,34],[24,43],[39,50],[71,55]],16);
    band(chalk,0,0,67,9,56,16);
    band(cocoa,0,0,74,5,50,16);
    for(let i=-2;i<=2;i++) {
      const y=i*12;
      turn(milk,0,y,[[78,24-i*3,5],[81,22-i*3,4]],8);
    }
    const rings=[];
    for(let i=0;i<=8;i++){
      const t=-1.94+i*.485;
      rings.push(oval(8,0,0,0,7,7).map(([a,b])=>[52+(25+a)*Math.cos(t),b,47+(20+a)*Math.sin(t)]));
    }
    loft(green,rings);
  }),
  chocolate: model(({slab,loft})=>{
    slab(cocoa,0,0,0,116,213,14,5);
    for(const x of [-36,0,36]) for(const y of [48,86]) {
      loft(cocoa,[[11,17],[19,16],[24,12]].map(([z,a])=>
        [[x-a,y-a,z],[x+a,y-a,z],[x+a,y+a,z],[x-a,y+a,z]]));
    }
    slab(port,0,-42,1,122,135,25,4);
    slab(gold,0,23,2,125,12,26,3);
    slab(milk,0,-43,23,86,67,7,6);
    slab(port,0,-43,28,40,36,6,9);
    slab(gold,0,-43,32,14,16,5,3);
  }),
  sourdough: model(({turn,spine})=>{
    turn(toast,0,0,[[0,95,76],[13,126,103],[40,142,112],[79,123,101],
      [104,87,75],[116,42,38]],16);
    for(const y of [-49,0,49]) {
      const z=y===0?116:112;
      spine(milk,[[-87,y-14,z-25,3,5],[-46,y-8,z-10,9,7],
        [0,y,z-3,11,7],[48,y+8,z-11,8,8],[89,y+14,z-28,3,5]],8);
    }
  }),
  baguette: model(({spine})=>{
    spine(toast,[[-243,-4,35,8,7],[-223,-3,35,30,26],[-168,0,37,39,35],
      [0,4,38,43,38],[172,0,36,39,34],[223,-5,32,28,23],[245,-7,33,7,5]],12);
    for(const x of [-156,-78,0,78,156]) {
      const z=74-Math.abs(x)*.039;
      spine(milk,[[x-36,-14,z-7,4,4],[x-12,-3,z,9,6],[x+11,6,z,8,5],[x+33,18,z-7,3,4]],6);
    }
  }),
  croissant: model(({spine})=>{
    const rolls=[[-99,-44,15,6,6],[-82,-26,19,19,15],[-64,2,26,26,23],
      [-42,18,32,34,29],[-23,25,38,41,36],[0,28,41,45,41]];
    spine(crust,[...rolls,...rolls.slice(0,-1).reverse().map(([x,...rest])=>[-x,...rest])]);
    for(const side of [-1,1]) for(const [x,y,z,a,b] of rolls.slice(1,5)){
      const u=side*x;
      spine(toast,[[u-6,y+side*4,z,a-3,b-4],[u,y,z,a+5,b+5],[u+6,y-side*4,z,a-2,b-3]],8);
    }
  }),
  salami: model(({spine})=>{
    spine(red,[[-158,0,48,9,10],[-145,0,48,35,34],[-111,0,48,47,46],[119,0,48,47,46],[126,0,48,42,41]],12);
    for(const x of [-114,-72,-30,12,54,96]) spine(milk,[[x-3,0,48,49,48],[x+3,0,48,49,48]],12);
    spine(port,[[124,0,48,39,38],[129,0,48,39,38]],12);
    for(const [y,z] of [[12,62],[-21,52],[-9,30],[16,32],[-8,69],[0,47]])
      spine(milk,[[128,y,z,6,5],[132,y,z,5,4]],6);
  }),
  mushrooms: model(({turn})=>{
    for(const [x,y,h,r] of [[-45,22,87,49],[46,26,67,44],[5,-46,48,35]]){
      turn(milk,x,y,[[0,r*.44],[13,r*.58],[h-15,r*.3],[h+5,r*.48]],10);
      turn(cocoa,x,y,[[h-5,r*.49],[h,r],[h+10,r*.97],[h+28,r*.67],[h+33,r*.3]]);
      turn(dough,x,y,[[h-7,r*.67],[h-1,r*.962],[h+3,r*.84]],10);
    }
  }),
  fish: model(({spine,cut,turn,band})=>{
    spine(silver,[[-213,0,36,11,9],[-182,0,38,37,26],[-108,0,42,68,42],
      [-25,0,40,71,40],[71,0,38,47,30],[146,0,37,17,13],[174,0,37,15,10]],12);
    spine(blue,[[-176,18,56,8,5],[-94,23,77,23,10],[-21,22,74,27,9],
      [66,15,63,19,8],[151,4,47,7,5]],8);
    for(const s of [-1,1]){
      const p=[[145,-11],[227,-66],[211,-10],[172,12]].map(([x,y])=>[x,y*s]);
      cut(teal,s>0?p:p.reverse(),29+2*s,15);
    }
    cut(teal,[[-73,48],[19,27],[42,100]],32,12);
    cut(teal,[[-105,-36],[-22,-86],[-56,-30]],45,12);
    turn(gold,-163,-14,[[57,12],[72,11]]);
    band(black,-163,-14,70,6,7,8);
  }),
  oyster: model(({loft,turn})=>{
    const rim=(z,a,b)=>oval(24,0,0,z,a,b,.087).map(([x,y,h])=>[x,y*(1-x/175),h]);
    loft("metal_sheet.17",[rim(0,32,20),rim(13,57,35),rim(26,75,49),rim(34,78,51)]);
    loft(chalk,[rim(31,74,46),rim(37,72,44),rim(41,65,39)]);
    turn(dough,-10,-2,[[39,45,25],[49,39,20],[53,23,14]]);
    turn(milk,-26,-7,[[46,19,12],[56,14,10]],10);
  }),
};
