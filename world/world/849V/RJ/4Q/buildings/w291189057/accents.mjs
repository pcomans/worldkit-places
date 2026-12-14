// Reusable detail generator for regular polygonal galleries, mullions and
// window/door groups. Rebuild with node path/to/accents.mjs > next.json
// from a harness checkout, comparing with the sibling building.json.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(import.meta.url);
const made_by='accents.mjs sha256:'+createHash('sha256').update(readFileSync(script)).digest('hex');
const lib=name=>import(resolve('pipeline/lib/'+name+'.mjs'));
const {readBuildingFile,fitCheck}=await lib('building-file');
const {buildingMassing}=await lib('building-massing');
export function accents(file,plans) {
  const result=[];
  for (const [name,volumes] of Object.entries(plans.groups)) {
    const input=readBuildingFile({...file,volumes},name);
    const fit=fitCheck(input,{...file.key,outline:plans.outline,members:[],stands_on:'ground'});
    const m=buildingMassing(input,fit);
    const vertices=m.positions.map(([x,y,h])=>[x,y,h-file.fit.base.elevation_m].map(v=>+v.toFixed(6)));
    const triangles=[],parts=[],swatches=[...new Set(m.swatch)];
    for(const [index,swatch] of swatches.entries()){
      const first=triangles.length;
      triangles.push(...m.triangles.filter((_,i)=>m.swatch[i]===swatch));
      if(index)parts.push({id:'finish_'+index,swatch,ranges:[[first,triangles.length-first]]});
    }
    result.push({id:name,kind:'solid',swatch:swatches[0],far:'none',ev:volumes[0].ev,made_by,vertices,triangles,...(parts.length?{parts}:{})});
  }
  return result;
}
if(process.argv[1]&&resolve(process.argv[1])===script){
  const data=JSON.parse(readFileSync(new URL('./building.json',import.meta.url)));
  const {plans}=await import('./plans.mjs');
  data.volumes=data.volumes.filter(v=>!plans.groups[v.id]);
  data.volumes.splice(-1,0,...accents(data,plans));
  console.log(JSON.stringify(data,null,1));
}
