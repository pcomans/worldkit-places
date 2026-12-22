// From the harness checkout run node path/to/make.mjs > candidate.json
import {fitted} from '../../../../../14/5245/11634/buildings/w34313544/midrise-geometry.mjs'
const {P,plate,wall,rect,flat,trim,grey,stone,steel,storeSolid,finish,tri,quad,mix,cream,reveal,tin,green}=fitted({"map_id":"w1311547497","snapshot":"unknown","outline":[[-2024.225,-4740.972],[-2017.604,-4747.61],[-2014.963,-4744.968],[-2016.204,-4743.725],[-2013.713,-4741.25],[-2019.013,-4735.756]],"base":{"elevation_m":10.139,"ev":"measured: the lowest survey ground along the outline (the build's groundProfile)"},"height":{"m":6,"ev":"guess: the build's default height (no height in the map)"},"members":[],"stands_on":"ground"},'Varney Place workshop',import.meta.filename)
const front=5,top=4.56,rise=0,eave=top-rise,red='metal_sheet.9',tan='metal_sheet.6'
const boarded=false,mat=boarded?red:cream
plate(stone,flat(0),P,[],true)
const T=P.map(p=>[...p,eave])
const ridge=i=>[...mix(P[i],P[(i+1)%P.length],.5),top]
for(const [i,a]of T.entries()){
 const b=T[(i+1)%T.length],gabled=rise&&(i===1||i===3)
 const s=wall(a,b,0,gabled?ridge(i):null)
 if(i===front){
   if(boarded){
     const w=(s.w-.18)/7
     for(let j=0;j<7;j++)s.box(rect(.09+w*j,.09,w-.018,2.34),.04,j===2?reveal:cream,grey)
     for(let j=.17;j<s.w-.12;j+=.205)s.box(rect(j,2.5,.034,eave-2.59),.031,reveal,red)
   }else{
     const w=s.w*.76,x=(s.w-w)/2,h=eave-.62
     const p=s.cut(rect(x,.14,w,h),-.145,.045,stone)
     if(rise)for(let z=.31;z<h;z+=.115)p.box(rect(x+.09,z,w-.18,.023),.025,reveal,tan)
     else for(let a=x+.155;a<x+w-.18;a+=.212)p.box(rect(a,.23,.08,h-.18),.064,green,steel)
     p.end(rise?tan:green)
     trim(s,eave-.31,stone)
   }
 }else trim(s,eave-.18,grey,.09)
 s.end(mat)
}
if(rise){
 const A=ridge(1),B=ridge(3)
 quad(tin,T[0],T[1],A,B)
 quad(tin,A,T[2],T[3],B)
 if(T.length===5)tri(tin,B,T[4],T[0])
}else plate(tin,flat(top),P)
storeSolid('shop','footprint','inferred: street-facing workshop, estimated pitch and shutter dimensions. See DESCRIPTION.md.')
finish()
