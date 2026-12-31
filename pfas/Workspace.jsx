import { Science } from "../Science";
import {FlightStudio} from "../FlightStudio";
import {flightData} from "./flight.mjs";
import {Plane} from "lucide-react";
import {HI,hiLabel} from "./hiMap.mjs";
import {method} from "./hazard.mjs";
import {Preview} from "./Mixture.jsx";
import {Views} from "../Explore";
import {viewLayers,applyLayers} from "../viewLayers";
import {GeoSection} from "../GeoSection";
import {Cutaway,useCut} from "../Cutaway";
import {combined} from "../twin";
import {sampleHeight} from "../vertical";
import {useLand,setLand} from "../Land";
import {SampleKey} from "../SampleKey";
import {CameraTools,Navigation} from "../CameraTools";
import {MapStudio,OverlayBadge} from "../MapStudio";
import {useBasemap,attribution} from "../liveBasemap";
import {verifyBriefing} from "./briefing.mjs";
import {PFStudio} from "./Studio.jsx";
import React,{useEffect,useState,useMemo,useRef} from "react";
import {Bookmark,Search,Layers,SlidersHorizontal,Waves,X,LocateFixed,FileText,MapPin} from "lucide-react";
import {DatasetIdentity,MapHome} from "../DatasetIdentity";
import {validate,ingest,criteria,position} from "./core.mjs";
import {locations,underground,matchingDepths,classify,category,levels,colors,depthOf} from "./model.mjs";
import {planar} from "./map.mjs";
import {depthScene} from "./depth.mjs";
import {Analysis,Inspector} from "./Inspector.jsx";

const defaults={medium:"GW",search:"",year:"",min:"",max:"",compound:"",mode:"Status",filter:"",rule:criteria[0]};
const home={xy:[-70.48,41.66],zoom:10};
function extent(groups){
 if(!groups.length)return home;
 const xs=groups.map(g=>g.xy[0]),ys=groups.map(g=>g.xy[1]);
 const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
 return {xy:[Math.min(...xs)+dx/2,Math.min(...ys)+dy/2],
  zoom:Math.min(17.5,Math.log2(160/Math.max(dx,dy*1.4,.0001)))};
}

function View({deep,view,change,select}){
 const host=useRef(null), instance=useRef(null), latest=useRef({view,change,select});
 latest.current={view,change,select};
 const [error,setError]=useState(false);
 useEffect(()=>{
  let stopped=false;
  const update=x=>latest.current.change(x);
  const pick=(...args)=>latest.current.select(...args);
  async function start(){
   const api=deep?await depthScene(host.current,update,pick):planar(host.current,update,pick,latest.current.view);
   if(stopped){api?.destroy();return}
   instance.current=api;if(deep)latest.current.view.deepScene.current=api;
   api.update(latest.current.view);
  }
  start().catch(()=>{if(!stopped)setError(true)});
  return ()=>{stopped=true;if(deep)latest.current.view.deepScene.current=null;instance.current?.destroy();instance.current=null};
 },[deep]);
 useEffect(()=>{instance.current?.update(view)},[view]);
 const {perspective,choose}=view;
 return <div className="pfPane">
  <div ref={host} className="pfHost" aria-label={deep?"Underground sample depths":"PFAS map"}/>
  {error?<span className="pfBadge">View unavailable · check WebGL</span>:
   !deep&&<span className="pfBadge">2D · {view.groups.length}{view.groups.length===1?" location":" locations"}</span>}
  {deep&&<>
    {!view.terrain&&!view.aligned&&view.key&&view.visible&&view.labelMode!=="Off"&&view.labelMode!=="On hover"&&<small className="wellDatum">Elevation · {view.units} NAVD88</small>}
    {view.cut.active&&<Cutaway cut={view.cut}/>}
    {!view.cut.active&&!view.terrain&&!view.points.length&&<div className="pfEmpty">No matching measured depths</div>}
    <CameraTools labelMode={view.labelMode} setLabelMode={view.setLabelMode} aligned={view.aligned} grid={view.grid} units={view.units} contrast={view.contrast} terrain={view.terrain} loading={view.pending} selected={!!view.key} underground={!!view.points.length}
     hasPhoto={!!view.twin||view.terrain||view.overlay||view.hasPhoto}
     surface={view.terrain?view.landOpacity:view.surface}
     scale={view.terrain?view.stretch:view.scale}
     exaggerate={view.terrain?view.adjust:view.exaggerate}
     display={patch=>view.terrain?view.display({landOpacity:patch.surface}):view.display(patch)}
     perspective={perspective} choose={choose} reset={()=>choose(perspective)}
     focus={view.key&&(view.terrain||view.points.some(p=>p.group.key===view.key))?()=>choose("Focus"):undefined}/>
    <div className="pfHint">Drag to pan · Right-drag or Shift + drag to orbit</div>
    <Navigation move={(...args)=>instance.current?.navigate(...args)}/>
  </>}
 </div>;
}

// Identify a sample without persisting laboratory results or relying on CSV order.
const sampleKey=s=>JSON.stringify([s.id,s.date,s.time,s.depth,s.type,s.lab]);
function Explorer({data,upload,error}){
 const [flight,setFlight]=useState(false);
 const flightModel=useMemo(()=>flight?flightData(data,sampleHeight):null,[data,flight]);
 const [mixture,setMixture]=useState(true), hover=useRef(null);
 const [options,set]=useState(defaults);
 const [layout,display]=useState("2D"), [camera,move]=useState(home);
 const [panel,open]=useState(location.hash==="#report"?"Reports":""), [sample,pick]=useState(null);
 const [labelMode,setLabelMode]=useState("Selected only");
 const [scale,exaggerate]=useState(3);
 const [visual,setVisual]=useState({landOpacity:100,surface:38,units:"ft",grid:true,contrast:true,aligned:false});
 const style3D=patch=>setVisual(old=>({...old,...patch}));
 const basemap=useBasemap();
 const [twinMode,setTwin]=useState("");
 const land=useLand(),twin=land.terrain?twinMode:"",terrain=land.terrain&&land.ready&&!twin;
 const aligned=!!twin||visual.aligned;
 const [stretch,adjust]=useState(6);
 const [legend,expand]=useState(innerWidth>760);
 const {rule,compound,mode,medium,filter,min,max,search,year}=options;
 const water=medium==="GW", hi=water&&mode===HI;
 const supported=water&&(!compound||Object.hasOwn(rule.limits,compound));
 const all=useMemo(()=>locations(data.samples,options),[data,options]);
 const hiCounts=useMemo(()=>{
  if(!hi)return {};
  const counts={};
  const eligible=filter?locations(data.samples,{...options,filter:""}):all;
  for(const g of eligible)for(const row of g.rows){
   if(layout==="3D"&&!terrain&&(depthOf(row)===null||(aligned&&!sampleHeight(row,g.xy))))continue;
   const label=hiLabel(row);
   counts[label]=(counts[label]??0)+1;
  }
  return counts;
 },[hi,filter,data,options,all,layout,terrain,aligned]);
 const mapGroups=useMemo(()=>all.filter(g=>!filter||category(g,mode)===filter),[all,filter,mode]);
 const byInterval=layout!=="2D"&&!terrain;
 const intervals=useMemo(()=>{
  const local=underground(all,compound,rule);
  if(!aligned)return local;
  // Depth alone cannot identify an elevation when co-located screens have different land references.
  return local.flatMap(p=>{
    const bins=new Map();
    for(const row of p.rows){
      const ref=sampleHeight(row,p.group.xy);
      if(!ref)continue;
      const bucket=[ref.top,ref.land,ref.source].join("/");
      if(!bins.has(bucket))bins.set(bucket,{ref,rows:[]});
      bins.get(bucket).rows.push(row);
    }
    return [...bins.values()].map(({ref,rows})=>({...p,ref,rows,...classify(rows,compound,rule)}));
  })
 },[all,compound,rule,aligned]);
 // Classify only after splitting equal depths by vertical reference.
 const {groups,points}=useMemo(()=>byInterval&&filter
   ? matchingDepths(intervals,mode,filter,compound,rule)
   : {groups:mapGroups,points:intervals},
   [byInterval,filter,intervals,mode,compound,rule,mapGroups]);
 const locationCount=new Set(points.map(p=>p.group.key)).size;
 const selected=groups.find(g=>g.rows.includes(sample))??(layout==="Split"?mapGroups.find(g=>g.rows.includes(sample)):undefined);
 const missing=all.reduce((n,g)=>n+g.rows.filter(s=>depthOf(s)===null).length,0);
 const report=useRef({});
 const deepScene=useRef(null),[visible,setVisible]=useState(true);
 const cut=useCut(layout!=="2D"&&twin==="Cutaway",selected?.xy);
 const restoring=useRef(false), pendingPose=useRef(null);
 function captureView(){
  return {
   layout, camera, pose:layout==="2D"?undefined:deepScene.current?.capture(),
   mixture,hiMethod:hi?method.id:undefined,analyte:hi?HI:compound||"All screened",year,options:{...options,rule:rule.id},
   context:viewLayers(land,basemap,cut),visual,twinMode,scale,stretch,labelMode,visible,legend,
   sampleKey:selected?sampleKey(sample):null,
  };
 }
 function restoreView(v){
  if(v.options.mode===HI&&v.hiMethod!==method.id){alert("This Hazard Index method is unavailable.");return}
  const rule=criteria.find(r=>r.id===v.options.rule&&r.units==="ng/L");
  if(!rule){alert("This view's screening criteria are unavailable.");return}
  // The usual auto-fit on changed groups would overwrite the saved camera.
  restoring.current=true;
  pendingPose.current=v.pose;
  applyLayers(v.context,cut);
  setMixture(v.mixture??true);
  set({...v.options,rule});
  display(v.layout);
  move(v.camera);
  pick(v.sampleKey?data.samples.find(s=>sampleKey(s)===v.sampleKey)??null:null);
  setTwin(v.twinMode);
  setVisual(v.visual);
  setLabelMode(v.labelMode);
  setVisible(v.visible);
  expand(v.legend);
  exaggerate(v.scale);
  adjust(v.stretch);
  open("");
 }
 const cards=mixture&&water&&panel!=="Reports";
 const view={hover:cards?hover:null,pendingPose,borings:land.borings,cut,labelMode,setLabelMode,compound,rule,symbols:basemap.points,deepScene,visible:visible||panel==="Reports",pending:land.terrain&&land.loading,terrain,stretch,adjust,overlay:!!land.url,...visual,aligned,twin,relief:land.ready&&land.terrain,display:style3D,exaggerate,hasPhoto:basemap.active!=="none"&&basemap.opacity>0,report:panel==="Reports"?report:null,...camera,scale,groups,points,mode,sample,key:selected?.key};
 const kind=view.shot?.kind;
 const perspective=twin||(view.terrain?"Surface":kind==="Focus"?"Underground":["Overview","Underground"].includes(kind)?kind:"Oblique");
 function choose(name){
  if(layout==="2D")show("3D");
  if(combined(name)){
    if(name==="Cutaway"&&!cut.active)cut.begin(camera.xy);
    setTwin(name);
    setLand({terrain:true});
    style3D({surface:name==="Cutaway"?100:35});
    change({shot:{kind:name}});
    return;
  }
  if(name==="Focus"&&cut.active){if(selected)change({xy:selected.xy,zoom:17});return}
  if(name==="Focus"&&twin){change({shot:{kind:"Focus"}});return}
  setTwin("");
  if(name==="Surface"){
    setLand({terrain:true});
    view.display({landOpacity:100});
    if(view.terrain)deepScene.current?.preset("Reset");
    return;
  }
  if(name==="Focus"&&view.terrain){deepScene.current?.preset("Focus");return}
  setLand({terrain:false});
  view.display({surface:name==="Underground"?0:name==="Overview"?85:38});
  change({shot:{kind:name}});
 }
 Object.assign(view,{perspective,choose});
 function recoverMap(){
  // Search, year, category, screening and depth all belong to options.
  // Leave them and the selected sample untouched.
  cut.reset();
  setTwin("");
  setLand({terrain:false});
  setVisible(true);
  exaggerate(3);
  adjust(6);
  style3D({surface:85,landOpacity:100,aligned:false,contrast:true});
  const bounds=extent(groups);
  move({...bounds,zoom:Math.min(14,bounds.zoom),shot:{kind:"Overview",home:true}});
 }
 const fit=()=>move({...extent(groups),shot:{kind:"Overview"}});
 useEffect(()=>{if(restoring.current){restoring.current=false;return}if(cut.active)return;if(selected)move({xy:selected.xy,zoom:17,shot:{kind:"Focus"}});else move(extent(groups))},[groups]);
 function change(input){
  move(prev=>({...prev,...input,zoom:Math.max(7,Math.min(20,input.zoom??prev.zoom))}));
 }
 function select(g,s){
  const target=s??(byInterval&&filter?points.find(p=>p.group.key===g.key)?.rows[0]:null)??(layout==="2D"?g.rows[0]:g.rows.find(r=>depthOf(r)!==null)??g.rows[0]);
  pick(target);open("");if(cut.active)return;
  change({xy:g.xy,zoom:Math.max(camera.zoom,17),shot:{kind:"Focus"}});
 }
 function update(patch){
  const next={...options,filter:hi&&!patch.mode&&!patch.medium?filter:"",...patch};
  if(patch.mode===HI){next.compound="";expand(true);setMixture(true)}
  if(next.medium!=="GW"){
   display("2D");next.min=next.max="";
  }
  const can=next.medium==="GW"&&(!next.compound||Object.hasOwn(next.rule.limits,next.compound));
  if(!can){next.mode="Concentration";next.compound||="PFOS"}
  else if(!next.compound&&next.mode==="Concentration")next.mode="Status";
  else if(!supported&&can&&patch.mode===undefined)next.mode="Status";

  set(next);
 }
 function show(v){
  if(panel==="Reports"&&v!=="2D")open("");
  if(v!=="2D"&&!hi)expand(false);
  display(v);
  if(v!=="2D"&&selected&&depthOf(sample)===null)pick(selected.rows.find(s=>depthOf(s)!==null)??sample);
 }
 function demo(){
  setVisible(true);
  setTwin("");
  setLand({terrain:false});
  const scenario={...defaults,mode:hi?HI:"Status",search:"MA-MIW 211-M01",year:"2022"};
  const target=locations(data.samples,scenario)[0];
  if(!target)return;
  set(scenario);
  display("Split");
  expand(hi);
  select(target,target.rows.find(r=>r.depth==="76.32")??target.rows[0]);
 }
 const controls=[["Map",Layers],["Filters",SlidersHorizontal],["Analysis",Waves],["Reports",FileText],["Sites",MapPin],["Views",Bookmark]];
 const years=[...new Set(data.samples.map(s=>s.date.slice(0,4)))].sort();
 const changed=search||min||max||year||filter||!water||compound||rule!==criteria[0]||mode!=="Status";
 return <>
  {flightModel&&<FlightStudio title="PFOS" {...flightModel} close={()=>setFlight(false)}/>}
  {cards&&!flight&&<Preview key={layout+panel+medium+mode+year+compound+filter} controller={hover}/>}
  <header className="pfHeader">
   <DatasetIdentity pfas/>
   <div className="tabs modes">{["2D","3D","Split"].map(v=><button key={v} className={layout===v?"active":""}
    disabled={!water&&v!=="2D"} title={!water?"Depth views require groundwater":v}
    onClick={()=>show(v)}>{v}</button>)}</div>
   <MapHome recover={recoverMap}/>
        <Science pfas key={medium+mode} topic={hi?"mixture":mode==="Concentration"?"concentration":"screen"}
    context={[hi?"Groundwater HI":compound||"All screened",year||"All years",
      hi ? layout : mode==="Concentration" ? ({GW:"Groundwater",RV:"River",LK:"Lake"})[medium]
      : "HQ "+rule.hq+(compound?" · "+rule.limits[compound]+" ng/L":"")].join(" · ")}/>
   <button className="pfFlight" aria-label="Flight Studio" title="Flight Studio" onClick={()=>setFlight(true)}><Plane size={16}/> <span>Flight Studio</span></button>
   <div className="search"><Search/><input type="search" aria-label="Find site" placeholder="Search site name or ID" value={search} onChange={e=>update({search:e.target.value})}
    onKeyDown={e=>{if(e.key==="Enter"&&groups.length)select(groups[0])}}/></div>
  </header>
  <main className={"workspace pfWorkspace"+(panel?" hasPanel":"")+(selected?" inspecting":"")}>
   <div className="syncbar">
    <select aria-label="Medium" value={medium} onChange={e=>update({medium:e.target.value})}><option value="GW">Groundwater</option><option value="RV">River</option><option value="LK">Lake</option></select>
    {water&&<button className="chip hiToggle" aria-pressed={mixture} onClick={()=>setMixture(!mixture)} title="Toggle sample previews. Choose Hazard Index under Map meaning to color the map.">HI cards {mixture?"✓":"+"}</button>}
    <select disabled={hi} aria-label="Compound" value={compound} onChange={e=>update({compound:e.target.value})}>
     {water&&<option value="">{hi?"HI mixture · 4":"All screened · 13"}</option>}
     {[...data.compounds].sort().map(n=><option key={n}>{n}</option>)}
    </select>
    <select aria-label="Year" value={year} onChange={e=>update({year:e.target.value})}>
     <option value="">All years</option>{years.map(y=><option key={y}>{y}</option>)}
    </select>
    <select aria-label="Map meaning" value={mode} onChange={e=>update({mode:e.target.value,compound:e.target.value==="Concentration"&&!compound?"PFOS":compound})}>
     {supported&&<><option value="Status">Screening status</option><option value="Magnitude">Exceedance magnitude</option></>}
     <option>Concentration</option>
     {water&&<option>{HI}</option>}
    </select>
    {!view.visible&&<button className="chip" onClick={()=>setVisible(true)}>Show network</button>}
    {hi?<small>EPA 2024 · Sample screening</small>:<button className="chip" onClick={()=>{pick(null);open("Analysis")}}>{supported?"EPA · HQ "+rule.hq+(compound?" · "+rule.limits[compound]+" ng/L":""):"No applicable RSL"}</button>}
    {(min||max)&&<button className="chip" onClick={()=>update({min:"",max:""})}>{min||0}–{max||"∞"} ft ×</button>}
    {filter&&<button className="chip" onClick={()=>update({filter:""})}>{filter} ×</button>}
    {changed&&<button className="resetAll" onClick={()=>{set(defaults);pick(null)}}>Clear all</button>}
    <SampleKey codes={view.visible&&(groups.length||(layout==="Split"&&mapGroups.length))&&(layout!=="2D"||basemap.points.shape==="type")?[medium]:[]} borings={land.borings&&(layout!=="3D"||cut.active)}/>
    {byInterval&&<small>{points.length} {points.length===1?"interval":"intervals"} · {locationCount} {locationCount===1?"location":"locations"}</small>}
    {layout!=="2D"&&terrain&&<small>LiDAR · {stretch}× relief · Surface locations only</small>}
    {layout!=="2D"&&!terrain&&!aligned&&<small>{missing} without depth omitted · {layout==="Split"?"Linked · ":""}local land = 0 {visual.units}</small>}
    {layout!=="2D"&&!terrain&&aligned&&<small>Elevation · NAVD88 ({visual.units}) · {points.reduce((n,p)=>n+(p.ref.source.endsWith("depth")?p.rows.length:0),0)} calculated · {points.reduce((n,p)=>n+(p.ref.estimated?p.rows.length:0),0)} estimated · {all.reduce((n,g)=>n+g.rows.length,0)-intervals.reduce((n,p)=>n+p.rows.length,0)} omitted</small>}
   </div>
   <nav className="rail" aria-label="Workspace">{controls.map(([name,Icon])=>
    <button key={name} aria-label={name} aria-pressed={panel===name} onClick={()=>{if(name==="Reports"){display("2D");expand(false)}open(panel===name?"":name);if(name!=="Views")pick(null)}}><Icon/>{name==="Map"&&<OverlayBadge/>}{name}</button>)}</nav>
   {panel&&<aside className="toolPanel">
    <div className="panelHead">{panel==="Map"?"Map Studio":panel==="Views"?"Saved views":panel}<button aria-label="Close panel" onClick={()=>open("")}><X/></button></div>
    {panel==="Reports"?<PFStudio {...{data,groups,report,rule,options,layout}} reset={()=>{set(defaults);display("2D")}} fit={gs=>move(extent(gs))}/>:<div className={panel==="Map"?"msWrap":"toolScroll"}>
     {panel==="Views"&&<Views pfas capture={captureView} restore={restoreView}/>}
     {panel==="Analysis"&&water&&<><button className="pfAction" onClick={()=>{update({mode:hi?"Status":HI});open("")}}>{hi?"Return to RSL screening":"Color map by Hazard Index"}</button><p>EPA 2024 mixture · Single groundwater samples. Independent of the RSL choices below.</p></>}
     {panel==="Analysis"&&<Analysis rule={rule} choose={rule=>update({rule})}/>}
     {panel==="Map"&&<MapStudio profile={<GeoSection caption={hi?`PFAS · Hazard Index · ${year||"All years"}`:`PFAS · ${compound||"All screened"} · ${year||"All years"} · ${supported?"EPA HQ "+rule.hq:"No screening level"}`} read={()=>groups.flatMap(g=>g.rows.flatMap(s=>{
 const d=depthOf(s);if(d===null||d<0)return [];
 const result=classify([s],compound,rule),label=hi?hiLabel(s):category(result,mode);
 return [{name:s.name+" · "+s.date.replace(/^(....)(..)(..)$/,"$1-$2-$3"),longitude:g.xy[0],latitude:g.xy[1],top:d,bottom:d,ref:sampleHeight(s,g.xy),keyLabel:label==="Above"?"Above screening level":label,color:colors[label],detail:(label==="Above"?"Above screening level":label)+(!hi&&result.above.length?" · "+result.above.join(", "):"")}]
 }))}/>} clearSelection={()=>pick(null)} cut={cut} dataset="pfas" sceneStyle={{layout,perspective,scale:terrain?stretch:scale,opacity:terrain?visual.landOpacity:visual.surface,grid:visual.grid,units:visual.units,contrast:visual.contrast,aligned:visual.aligned}}
      present={()=>{expand(false);open("")}}
      applyScene={s=>{
        if(s.perspective==="Cutaway")cut.begin(camera.xy);
        show(s.layout);
        setTwin(s.layout!=="2D"&&combined(s.perspective)?s.perspective:"");
        const surface=s.layout!=="2D"&&s.perspective==="Surface";
        if(surface)adjust(s.scale);else exaggerate(s.scale);
        style3D({[surface?"landOpacity":"surface"]:s.opacity,grid:s.grid,units:s.units,contrast:s.contrast,aligned:!!s.aligned});
        change({shot:{kind:surface?"Reset":s.layout==="2D"?"Oblique":s.perspective}});
      }}
      title={"PFAS · "+(water?"Groundwater":medium==="LK"?"Lake":"River")} description={(hi?HI:mode==="Status"?"Screening status":mode==="Magnitude"?"Highest ratio":"Concentration")+" · "+groups.length+" locations"}
      visible={visible} toggle={()=>setVisible(!visible)} three={layout!=="2D"} underground={!!points.length} disabled={!water} perspective={perspective} choose={choose} leave={()=>{if(layout!=="2D")choose("Oblique")}}
      shortcut={<button className="pfAction" onClick={demo}>Explore 15 depths at MA-MIW 211</button>}
      focus={()=>move({xy:[-70.51145,41.638],zoom:14,shot:{kind:"Keep"}})}
      scene={<div className="msScene">
      {!terrain&&!twin&&<label>Vertical reference<select aria-label="Scene reference" value={visual.aligned?"navd88":"depth"} onChange={e=>style3D({aligned:e.target.value==="navd88"})}><option value="depth">Depth below local land</option><option value="navd88">Elevation · NAVD88</option></select></label>}
      {(!visual.aligned||terrain||twin)&&<label>Surface opacity · {terrain?visual.landOpacity:visual.surface}%<input aria-label="Scene opacity" type="range" value={terrain?visual.landOpacity:visual.surface} onChange={e=>style3D({[terrain?"landOpacity":"surface"]:+e.target.value})}/></label>}
      <label>{terrain?"Terrain scale":"Depth exaggeration"} · {terrain?stretch:scale}×<input type="range" min="1" max={terrain?15:20} aria-label={terrain?"Terrain scale":"Depth exaggeration"} value={terrain?stretch:scale} onChange={e=>(terrain?adjust:exaggerate)(+e.target.value)}/></label>
      {terrain?<p>LiDAR · metres NAVD88. Surface locations only. Choose Underground to inspect samples.</p>:<>
      <label>{aligned?"Elevation units":"Depth units"}<select aria-label="Scene depth units" value={visual.units} onChange={e=>style3D({units:e.target.value})}><option value="ft">Feet</option><option value="m">Meters</option></select></label>
      <label><input type="checkbox" checked={visual.grid} onChange={()=>style3D({grid:!visual.grid})}/> Show well ruler</label>
      <label><input type="checkbox" checked={visual.contrast} onChange={()=>style3D({contrast:!visual.contrast})}/> Highlight selected well</label>
      {twin?<p>LiDAR and samples · NAVD88. Reported land and terrain can differ.</p>:visual.aligned?<p>Reported sample altitudes take priority. DEM estimates are labeled. Flat imagery is hidden in this view.</p>:<p>Depths start at local land zero. Each dot combines matching samples at the same point and depth.</p>}</>}
      </div>}>
      <h3>USGS Cape Cod v2.0</h3><p>921 samples · 50 compounds · 2019–2024</p>
      <a href="https://doi.org/10.5066/P145WXTD">Data and qualifiers ↗</a><p>Open another local copy of this release</p><input aria-label="Open results CSV" type="file" accept=".csv" onChange={upload}/>{error&&<p role="alert">{error}</p>}
     </MapStudio>}
     {panel==="Filters"&&<>
      <h3>{hi?"Filter HI samples":byInterval?"Filter 3D intervals":"Filter locations"}</h3>
      <select aria-label={hi?"Hazard Index category":byInterval?"Interval category":"Location category"} value={filter} onChange={e=>update({filter:e.target.value})}><option value="">{hi?"All samples":byInterval?"All intervals":"All locations"}</option>{levels(mode).map(x=><option key={x}>{x}</option>)}</select>
      {water&&<><h3>Feet below land</h3>
       {["min","max"].map(k=><label key={k}>{k==="min"?"From":"To"}<input type="number" min="0" step="any" value={options[k]} onChange={e=>update({[k]:e.target.value})}/></label>)}
       <p>{min&&max&&+min>+max?"From must not exceed To.":"A depth range excludes samples without measured depth."}</p></>}
      <button className="pfAction" onClick={()=>set(defaults)}>Reset filters and screening</button>
     </>}
     {panel==="Sites"&&<><h3>{groups.length} locations</h3>
      {groups.map(g=><button className="pfSite" key={g.key} onClick={()=>select(g)}>
       <i style={{background:colors[category(g,mode)]}}/><span>{g.rows[0].name}<small>{g.rows.length} samples · {category(g,mode)}</small></span></button>)}</>}
    </div>}</aside>}
   <div className={"pfViews "+(layout==="Split"?"pair":"")}>
    {layout!=="3D"&&<View key="flat" deep={false} view={{...view,groups:mapGroups}} change={change} select={select}/>}
    {layout!=="2D"&&<View key="deep" deep view={view} change={change} select={select}/>}
    <div className="pfGroundCredit">{attribution[basemap.active]}{basemap.failed?" · Unavailable":""}</div>
    <button className="pfFit" onClick={fit} aria-label="Fit visible locations"><LocateFixed/></button>
    {!byInterval&&!groups.length&&<div className="pfEmpty">No matching locations</div>}
    <div className="pfLegend">
     <button onClick={()=>expand(!legend)} aria-expanded={legend}>{hi?HI:mode==="Status"?"EPA screening":mode==="Magnitude"?"Highest ratio":"Peak · ng/L"} {legend?"−":"+"}</button>
     {legend&&<>
      {hi?<small>EPA 2024 · Samples before HI filter</small>:byInterval&&<small>3D intervals by depth</small>}
      {levels(mode).map(label=><button key={label} aria-pressed={label===filter} onClick={()=>update({filter:filter===label?"":label})}>
       <i style={{background:colors[label]}}/>{label}<b>{hi?(hiCounts[label]??0):(byInterval?intervals:all).filter(g=>category(g,mode)===label).length}</b>
      </button>)}
      {hi?<small>Each dot uses the first class present in legend order. Select a class to filter samples. Unresolved spans 1.</small>:<small>{mode==="Status"?"Red = above. Number = distinct compounds above in 2D. Orange = limit too high.":mode==="Magnitude"?"Result ÷ EPA level, not risk.":"Highest detection per point."} {byInterval?(layout==="Split"?"Counts use 3D intervals. 2D filters by location, so wells may differ.":"Each depth is classified separately."):"Counts include all matching locations, even those without depth."}</small>}
     </>}
    </div>
   </div>
   {selected&&panel!=="Views"&&<Inspector hi={hi} hover={cards?hover:null} key={selected.key} group={selected} sample={sample} compound={compound} rule={rule}
    compounds={data.compounds} close={()=>pick(null)} focus={()=>select(selected,sample)} onPick={pick}/>}
  </main>
 </>;
}

export default function Workspace(){
 const [data,set]=useState(null),[error,fail]=useState("");
 const version=useRef(0);
 useEffect(()=>{
  const token=version.current;
  fetch(import.meta.env.BASE_URL+"pfas/samples.json").then(r=>r.json()).then(validate).then(d=>verifyBriefing(d,criteria[0]).catch(()=>d))
   .then(d=>{if(version.current===token)set(d)})
   .catch(()=>{if(version.current===token)fail("Choose the USGS Cape Cod PFAS v2.0 CSV to load samples.")});
 },[]);
 async function upload(e){
  const file=e.target.files?.[0];if(!file)return;
  const token=++version.current;
  try{const payload=ingest(await file.text());await verifyBriefing(payload,criteria[0]).catch(()=>payload);if(token===version.current){set(payload);fail("")}}
  catch(err){if(token===version.current)fail(err.message)}
 }
 if(!data)return <><header><DatasetIdentity pfas/></header><div className="toolScroll">
  {error?<><p>{error}</p><input type="file" accept=".csv" onChange={upload}/></>:"Loading Cape Cod PFAS…"}</div></>;
 return <Explorer data={data} upload={upload} error={error}/>;
}
