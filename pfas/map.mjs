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
const styles = [
  [
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    "Imagery © Esri and contributors",
  ],
  [
    "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
    "© OpenStreetMap contributors © CARTO",
  ],
];
function style(index) {
  const [url, attribution] = styles[index];
  return {
    version: 8,
    sources: {
      tiles: {
        type: "raster",
        tiles: [url],
        tileSize: 256,
        maxzoom: 18,
        attribution,
      },
    },
    layers: [
      {
        id: "base",
        type: "background",
        paint: { "background-color": "#dae7ed" },
      },
      { id: "tiles", type: "raster", source: "tiles" },
    ],
  };
}

export function planar(host,change,select,initial){
 const map=new GLMap({container:host,style:style(0),center:initial.xy,zoom:initial.zoom,dragRotate:false,pitchWithRotate:false,touchPitch:false});
 map.touchZoomRotate.disableRotation();
 map.addControl(new NavigationControl({showCompass:false})).addControl(new ScaleControl({unit:"imperial"}));
 let marks=[],last,layer=0;
 function sync(e){
  if(e.shared)return;
  const {lng,lat}=map.getCenter();
  change({xy:[lng,lat],zoom:map.getZoom()});
 }
 map.on("moveend",sync);
 map.on("click",e=>{if(!e.originalEvent.target.closest(".pfMark"))last?.report?.current.point?.(e.lngLat.toArray())});
 const resize=new ResizeObserver(()=>map.resize({shared:true}));
 resize.observe(host);
 return {
  update(v){
   if(layer!==v.layer){layer=v.layer;map.setStyle(style(layer),{diff:false})}
   const c=map.getCenter();
   if(Math.abs(c.lng-v.xy[0])+Math.abs(c.lat-v.xy[1])>1e-7||Math.abs(map.getZoom()-v.zoom)>1e-5)
     map.jumpTo({center:v.xy,zoom:v.zoom},{shared:true});
   if(v.report)v.report.current.map=map;
   if(last&&v.report===last.report&&v.groups===last.groups&&v.key===last.key&&v.mode===last.mode)return;
   last=v;
   marks.forEach(m=>m.remove());
   marks=v.groups.map(g=>{
    const label=category(g,v.mode);
    const button=document.createElement("button");
    button.className="pfMark"+(v.key===g.key?" picked":"");
    button.style.background=colors[label];
    button.style.zIndex=v.key===g.key?"20":String(g.above.length);
    button.textContent=v.mode==="Status"&&g.above.length?String(g.above.length):"";
    button.title=g.rows[0].name+" · "+label+" · "+g.rows.length+" samples";
    button.setAttribute("aria-label",button.title);
    button.onclick=()=>v.report?v.report.current.toggle?.(g):select(g);
    button.dataset.coord=g.key;
    return new Marker({element:button}).setLngLat(g.xy).addTo(map);
   });
  },
  destroy(){resize.disconnect();map.remove()}
 };
}
