import {sampleShape,labelsByShape} from "../sampleTypes";
import {drawFootprint} from "../Cutaway";
import {bindPlanar} from "../liveBasemap";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { setWorkerUrl } from "maplibre-gl";
setWorkerUrl(workerUrl);
import {
  Map as GLMap,
  Marker,
  NavigationControl,
  ScaleControl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {category,colors} from "./model.mjs";
export function planar(host,change,select,initial){
 const map=new GLMap({container:host,style:{version:8,sources:{},layers:[{id:"ground",type:"background",paint:{"background-color":"#dae7ed"}}]},center:initial.xy,zoom:initial.zoom,dragRotate:false,pitchWithRotate:false,touchPitch:false});
 map.touchZoomRotate.disableRotation();
 map.addControl(new NavigationControl({showCompass:false})).addControl(new ScaleControl({unit:"imperial"}));
 let clearCut,previousCut,recovering=false;
 let marks=[],last,release;
 map.on("load",()=>{release=bindPlanar(map,true)});
 function sync(e){
  if(e.shared||recovering)return;
  const {lng,lat}=map.getCenter();
  change({xy:[lng,lat],zoom:map.getZoom()});
 }
 map.on("moveend",sync);
 map.on("click",e=>{if(!e.originalEvent.target.closest(".pfMark"))last?.report?.current.point?.(e.lngLat.toArray())});
 const resize=new ResizeObserver(()=>map.resize({shared:true}));
 resize.observe(host);
 return {
  update(v){

   if(previousCut?.active!==v.cut.active||previousCut?.opening!==v.cut.opening||previousCut?.placing!==v.cut.placing){
    clearCut?.();previousCut=v.cut;
    clearCut=v.cut.active?drawFootprint(map,v.cut):undefined;
   }
   const c=map.getCenter();
   if(v.shot?.home&&v.shot!==last?.shot){
     recovering=true;
     map.stop();
     map.jumpTo({center:v.xy,zoom:v.zoom,bearing:0,pitch:0},{shared:true});
     recovering=false;
   }else if(Math.abs(c.lng-v.xy[0])+Math.abs(c.lat-v.xy[1])>1e-7||Math.abs(map.getZoom()-v.zoom)>1e-5)
     map.jumpTo({center:v.xy,zoom:v.zoom},{shared:true});
   if(v.report)v.report.current.map=map;
   if(last&&v.hover===last.hover&&v.symbols===last.symbols&&v.visible===last.visible&&v.report===last.report&&v.groups===last.groups&&v.key===last.key&&v.mode===last.mode)return;
   last=v;
   marks.forEach(m=>m.remove());
   marks=(v.visible?v.groups:[]).map(g=>{
    const label=category(g,v.mode);
    const button=document.createElement("button");
    button.className="pfMark"+(v.key===g.key?" picked":"");
    button.style.background=colors[label];
    button.style.zIndex=v.key===g.key?"20":String(g.above.length);
    button.textContent=v.mode==="Status"&&g.above.length?String(g.above.length):"";
    const scale=v.symbols.size/100;
    const diameter=(button.textContent?23:16)*scale+"px";
    button.style.width=button.style.height=diameter;
    button.style.fontSize=(12*scale)+"px";
    if(v.symbols.shape==="square")button.style.borderRadius="2px";
    const shape=sampleShape(g.rows[0].type);
    if(v.symbols.shape==="type"&&shape==="triangle"){
      button.classList.add("surface");
      button.style.setProperty("--sample-color",colors[label]);
    }
    button.title=g.rows[0].name+" · "+labelsByShape[shape]+" · "+label+" · "+g.rows.length+" samples";
    button.setAttribute("aria-label",button.title);
    if(v.hover){
      button.removeAttribute("title");
      const preview=e=>v.hover.current?.(e,g.rows[0],g.rows.length);
      button.onpointerenter=preview;
      button.onfocus=e=>{if(button.matches(":focus-visible"))preview(e)};
      button.onblur=button.onpointerleave=()=>v.hover.current?.();
    }
    button.onclick=()=>{
      if(v.report)return v.report.current.toggle?.(g);
      v.hover?.current?.();
      select(g,v.hover?g.rows[0]:undefined);
    };
    button.dataset.coord=g.key;
    return new Marker({element:button}).setLngLat(g.xy).addTo(map);
   });
  },
  destroy(){clearCut?.();release?.();resize.disconnect();map.remove()}
 };
}
