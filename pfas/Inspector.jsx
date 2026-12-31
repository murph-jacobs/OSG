import { Science } from "../Science";
import {hiLabel} from "./hiMap.mjs";
import {Mixture} from "./Mixture.jsx";
import {reading,labLimit} from "./reading.mjs";
import {QualifierGuide} from "../QualifierGuide";
import {HeightCard} from "../HeightCard";
import {sampleHeight} from "../vertical";
import React,{useState} from "react";
import {X} from "lucide-react";
import {criteria,cas,screen} from "./core.mjs";
import {depthOf,colors} from "./model.mjs";

const fmt=date=>date.slice(0,4)+"-"+date.slice(4,6)+"-"+date.slice(6);
function Profile({hi,hover,group,sample,onPick,compound,rule}){
 const [choice,setChoice]=useState("PFOS");
 const name=compound||choice;
 const rows=group.rows.filter(s=>s.date===sample.date&&depthOf(s)!==null).sort((a,b)=>depthOf(a)-depthOf(b));
 if(!rows.length)return <p>No measured depth on this date.</p>;
 const max=Math.max(1,...rows.map(s=>Number(s.results[name]?.[0]||0)));
 return <div className="pfPlot">
  <strong>Depth profile · {fmt(sample.date)}</strong>
  {!hi&&!compound&&<select aria-label="Profile compound" value={name} onChange={e=>setChoice(e.target.value)}>
   {Object.keys(rule.limits).map(c=><option key={c}>{c}</option>)}
  </select>}
  <p>Feet below land · {hi?"Hazard Index class":name+" (ng/L)"}</p>
  {rows.map(s=>{
   const t=hi?null:s.results[name],status=hi?hiLabel(s):screen(s,name,rule);
   const ink=colors[status==="Non-detect"?"At or below":status]||colors["Not screened"];
   return <button key={s.id+s.time} aria-pressed={sample===s} onPointerEnter={e=>hover?.current?.(e,s)} onPointerLeave={()=>hover?.current?.()} onFocus={e=>{if(e.target.matches(":focus-visible"))hover?.current?.(e,s)}} onBlur={()=>hover?.current?.()} onClick={()=>{hover?.current?.();onPick(s)}} title={hover?undefined:s.name+" · "+status+(t?" · "+labLimit(t):"")}>
    <span>{s.depth}</span>
    <span className="pfTrack">{hi&&<i style={{width:"100%",background:ink}}/>}{t&&<i style={{width:Math.max(.7,100*Number(t[0])/max)+"%",background:t[1]?"transparent":ink,borderRight:"2px solid "+ink}}/>}</span>
    <span>{hi?status:reading(t)}</span>
   </button>;
  })}
  {!hi&&<p>Depths ordered shallow to deep. Bars show detections. A tick with &lt; shows a limit. Colors show EPA screening status.</p>}
 </div>;
}

export function Inspector({hi,hover,group,sample,onPick,compound,rule,compounds,close,focus}){
 const scroll=React.useRef(null);
 React.useLayoutEffect(()=>{if(hover)scroll.current.scrollTop=0},[sample,hover]);
 const [all,setAll]=useState(false);
 const names=Object.keys(rule.limits);
 const primary=compound?[compound,...names.filter(n=>n!==compound)]:names;
 const shown=all?[...primary,...compounds.filter(n=>!primary.includes(n))]:primary;
 const water=sample.type==="GW";
 return <aside className="pfInspect" aria-label="Location inspector">
  <div className="panelHead"><b>Location details</b><button aria-label="Close location" onClick={close}><X/></button></div>
  <div ref={scroll} className="toolScroll">
   <strong>{sample.name}</strong>
   <p>{sample.id} · {sample.type==="GW"?"Groundwater":sample.type==="LK"?"Lake":"River"}</p>
   <label>Inspect a sample
    <select aria-label="Sample at location" value={group.rows.indexOf(sample)} onChange={e=>onPick(group.rows[Number(e.target.value)])}>
     {group.rows.map((s,i)=><option key={i} value={i}>{fmt(s.date)} · {depthOf(s)===null?s.name:s.depth+" ft"} · {s.time}</option>)}
    </select>
   </label>
   {hover&&<Mixture sample={sample}/>}
        <Science pfas label={water&&(hover||hi)?"Mixture method":"Lab results & limits"} topic={water&&(hover||hi)?"mixture":"lab"} context={sample.name+" · "+fmt(sample.date)+(water&&(hover||hi)?" · "+hiLabel(sample):"")}/>
   {hi&&<p>Selected sample · HI {hiLabel(sample)}. Grouped markers prioritize above, unresolved, at or below, then unavailable.</p>}
   {water&&!hi&&<div className="pfSummary" style={{borderColor:colors[group.status]}}>
    <strong>{group.status==="Above"?group.above.length+(group.above.length===1?" compound above":" compounds above"):group.status}</strong>
    {group.above.length>0&&<p>{group.above.join(", ")}</p>}
    {group.unknown.length>0&&<p>Unresolved limits for {group.unknown.join(", ")}.</p>}
    {group.status==="Not screened"&&<p>No applicable result and EPA criterion pair.</p>}
    {group.missing>0&&<p>{group.missing} comparisons unavailable.</p>}
    <p>EPA HQ {rule.hq} · {compound||"13 compounds"} · {group.rows.length} matching samples at this point across selected dates and depths.</p>
    {group.ratio>1&&<p>Highest ratio · {group.driver} at {Number(group.ratio.toPrecision(4)).toLocaleString()}× the RSL. This is not a health risk multiplier.</p>}
   </div>}
   {water&&<HeightCard value={sampleHeight(sample,group.xy)} bottom={sample.bottomCm}/>}
   {water&&depthOf(sample)===null&&<p>No land depth. This sample appears in 2D only.</p>}
   <button className="pfAction" onClick={focus}>Center on location</button>
   {water&&<Profile {...{hi,hover,group,sample,onPick,compound,rule}}/>}
   <h3>Selected sample · ng/L</h3>
   <p>{water?"EPA tapwater · HQ "+rule.hq+" · "+rule.date:"No EPA tapwater comparison for surface water."}</p>
   <QualifierGuide pfas/>
   <table><thead><tr><th>Compound</th><th>Result</th><th>RSL</th><th>Outcome</th></tr></thead>
    <tbody>{shown.map(n=>{
     const t=sample.results[n],status=screen(sample,n,rule);
     return <tr key={n}><td>{n}</td>
      <td style={{background:status==="Above"?"#d5d8db":"",fontWeight:t&&!t[1]?700:400}}><span style={{whiteSpace:"pre-wrap"}}>{reading(t)}</span>
       {t&&<small style={{display:"block",fontWeight:400}} title="Lab reporting or quantitation limit (ng/L)">RL/MQL {t[4]||"—"}</small>}</td>
      <td>{water?rule.limits[n]??"—":"—"}</td>
      <td>{status}</td></tr>;
    })}</tbody></table>
   <button className="pfAction" onClick={()=>setAll(!all)}>{all?"Show screening panel":"View all 50 compounds"}</button>
   <p>Bold = detected · gray = above · &lt; = non-detect. A non-detect bound above the RSL leaves the comparison unresolved. “n” indicates a detection below the reporting level.</p>
   <details><summary>Laboratory &amp; limits</summary>
    <p>{sample.lab} · {sample.lat}, {sample.lon} ({sample.datum})</p>
    <p>{sample.altitude&&"Altitude "+sample.altitude+" ft · "+(sample.vertical||"datum unavailable")}</p>
    <table><thead><tr><th>Compound</th><th>Flag</th><th>MDL</th><th>RL/MQL</th></tr></thead><tbody>
    {shown.map(n=><tr key={n}><td>{n}</td>{[2,3,4].map(i=><td key={i}>{sample.results[n]?.[i]||"—"}</td>)}</tr>)}
    </tbody></table>
    <a href="https://doi.org/10.5066/P145WXTD">USGS data dictionary ↗</a>
   </details>
  </div>
 </aside>;
}

export function Analysis({rule,choose}){
 const [soil,setSoil]=useState(false);
 const table=criteria.find(r=>r.hq===rule.hq&&r.units===(soil?"ng/g":"ng/L"));
 return <>
  <h3>Groundwater screening</h3>
  <p>EPA tapwater regional screening levels (RSLs) flag results for closer review. They do not establish drinking water safety or compliance.</p>
  {criteria.filter(r=>r.units==="ng/L").map(r=><label className="pfRadio" key={r.id}>
   <input type="radio" name="scenario" checked={r===rule} onChange={()=>choose(r)}/>
   {r.hq===0.1?"Conservative · HQ 0.1":"Individual · HQ 1"}
  </label>)}
  <p>The default accounts for potential exposure to multiple contaminants by using a lower noncancer hazard quotient (HQ). Cancer-based limits can stay the same.</p>
  <h3>Criteria library</h3>
  <label><input type="checkbox" checked={soil} onChange={e=>setSoil(e.target.checked)}/> View soil reference only</label>
  <p>{table.name} · {table.date} · HQ {table.hq}</p>
  <table><thead><tr><th>Analyte</th><th>CAS</th><th>{table.units}</th></tr></thead><tbody>
   {Object.entries(table.limits).map(([n,v])=><tr key={n}><td>{n}</td><td>{cas[n]}</td><td>{v}</td></tr>)}
  </tbody></table>
  <p>{table.reference}. Soil values never apply to water.</p>
  <a href={table.url}>{table.source} ↗</a>
 </>;
}
