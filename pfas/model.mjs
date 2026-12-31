import {HI,hiLevels,hiLabel,hiOrder} from "./hiMap.mjs";
import {screen,position} from "./core.mjs";

export const colors = {
  "Above 1":"#c62246","At or below 1":"#087753",Unavailable:"#646e82",
  Above:"#c62246", Unresolved:"#cb7000", "At or below":"#087753","Not screened":"#646e82",
  "Over 1000×":"#762699","100–1000×":"#b82049","10–100×":"#d05b17","1–10×":"#936500",
  "≥100 ng/L":"#ad1457","10–<100":"#c85418","1–<10":"#087a78","<1 detected":"#424ba9","Non-detect":"#63778c","No result":"#646e82"
};
export const labels = ["Above","Unresolved","At or below","Not screened"];
export const levels = mode=>mode===HI?hiLevels:mode==="Status"?labels:mode==="Magnitude"?
 ["Over 1000×","100–1000×","10–100×","1–10×",...labels.slice(1)]:
 ["≥100 ng/L","10–<100","1–<10","<1 detected","Non-detect","No result"];

export function classify(rows, compound, rule) {
 const names=compound?[compound]:Object.keys(rule.limits);
 const above=new Set(), unknown=new Set();
 let compared=0, peak=null, limit=null, ratio=null, driver="";
 for(const sample of rows){
  for(const name of names){
   const tuple=sample.results[name];
   const result=screen(sample,name,rule);
   if(result==="Above")above.add(name);
   if(result==="Unresolved"||result==="Review")unknown.add(name);
   if(result!=="No comparison"&&result!=="No result")compared++;
   if(!tuple)continue;
   const n=Number(tuple[0]);
   if(tuple[1]==="<"){limit=Math.min(limit??Infinity,n);continue}
   peak=Math.max(peak??-Infinity,n);
   if(result==="Above"||result==="At or below"){
    const r=n/rule.limits[name];
    if(ratio===null||ratio<r){ratio=r;driver=name}
   }
  }
 }
 const status=above.size?"Above":unknown.size?"Unresolved":compared?"At or below":"Not screened";
 return {status,above:[...above],unknown:[...unknown],compared,peak,limit,ratio,driver,
   missing:rows.length*names.length-compared};
}
export function category(info,mode){
 if(mode===HI)return hiLabel(info.rows[0]);
 if(mode==="Concentration"){
  const v=info.peak;
  return v===null?(info.limit===null?"No result":"Non-detect"):v>=100?"≥100 ng/L":v>=10?"10–<100":v>=1?"1–<10":"<1 detected";
 }
 if(mode!=="Magnitude"||info.status!=="Above")return info.status;
 const r=info.ratio;
 return r>1000?"Over 1000×":r>100?"100–1000×":r>10?"10–100×":"1–10×";
}
export const depthOf=s=>s.type==="GW" && s.depth!=="" && Number.isFinite(+s.depth)?Number(s.depth):null;
export const norm=s=>s.trim().toLowerCase().replace(/\s+/g," ");
export function locations(samples,{compound,rule,medium,year,search,min,max,mode,filter}){
 const groups=new Map(), query=norm(search);
 for(const s of samples){
  if(s.type!==medium||!s.date.startsWith(year)||!norm(s.name+" "+s.id).includes(query)) continue;
  if(mode===HI&&filter&&hiLabel(s)!==filter)continue;
  const z=depthOf(s);
  if(medium==="GW"&&((min!==""&&(z===null||z<+min))||(max!==""&&(z===null||z>+max))))continue;
  const xy=position(s),key=xy.join(",");
  if(!groups.has(key))groups.set(key,{key,xy,rows:[]});
  groups.get(key).rows.push(s);
 }
 return Array.from(groups.values(),g=>{
  g.rows.sort((a,b)=>b.date.localeCompare(a.date)||(depthOf(a)??Infinity)-(depthOf(b)??Infinity));
  if(mode===HI)g.rows.sort(hiOrder);
  return {...g,...classify(g.rows,compound,rule)};
 });
}
export function underground(groups,compound,rule){
 const points=[];
 for(const group of groups){
  const buckets=new Map();
  for(const s of group.rows){
   const z=depthOf(s);
   if(z===null)continue;
   if(!buckets.has(z))buckets.set(z,[]);
   buckets.get(z).push(s);
  }
  for(const [z,rows] of buckets)points.push({group,z,rows,...classify(rows,compound,rule)});
 }
 return points;
}

// Filter rendered depth points after reference alignment. Keep the original
// date ordering in the inspector and one shared group per surviving location.
export function matchingDepths(intervals,mode,filter,compound,rule){
 const matches=intervals.filter(p=>category(p,mode)===filter);
 const included=new Set(matches.flatMap(p=>p.rows));
 const groups=new Map();
 for(const {group} of matches){
  if(groups.has(group))continue;
  const rows=group.rows.filter(row=>included.has(row));
  groups.set(group,{...group,rows,...classify(rows,compound,rule)});
 }
 return {groups:[...groups.values()],points:matches.map(p=>({...p,group:groups.get(p.group)}))};
}
