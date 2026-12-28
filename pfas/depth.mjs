import {bindGlobe} from "../liveBasemap";
import {category,colors} from "./model.mjs";
let engine;
function cesium(){
 if(!engine)engine=new Promise((resolve,reject)=>{
  const path=new URL(import.meta.env.BASE_URL+"cesium/",location.href).href;
  window.CESIUM_BASE_URL=path;
  const css=document.createElement("link");
  css.rel="stylesheet";
  css.href=path+"Widgets/CesiumWidget/CesiumWidget.css";
  const script=document.createElement("script");
  script.src=path+"Cesium.js";
  script.onload=()=>resolve(window.Cesium);
  script.onerror=reject;
  document.head.append(css,script);
 });
 return engine;
}

// Local depth view. Land is the common zero surface, never an elevation datum.
export async function depthScene(host,change,select){
 const C=await cesium();
 if(!host.isConnected)return;
 const widget=new C.CesiumWidget(host,{baseLayer:false,skyBox:false,
  skyAtmosphere:false,scene3DOnly:true,requestRenderMode:true,maximumRenderTimeChange:Infinity,msaaSamples:1});
 const scene=widget.scene;
 scene.globe.showGroundAtmosphere=false;
 scene.globe.baseColor=C.Color.fromCssColorString("#153649");
 scene.globe.translucency.enabled=true;
 scene.globe.translucency.frontFaceAlpha=scene.globe.translucency.backFaceAlpha=.38;
 const release=bindGlobe(C,scene,true);
 scene.backgroundColor=C.Color.fromCssColorString("#112f40");
 if(scene.sun)scene.sun.show=false;
 if(scene.moon)scene.moon.show=false;
 scene.screenSpaceCameraController.enableInputs=false;
 const add=p=>scene.primitives.add(p);
 const dots=add(new C.PointPrimitiveCollection());
 const stems=add(new C.PolylineCollection());
 const labels=add(new C.LabelCollection());
 const color=x=>C.Color.fromCssColorString(x);
 const xyz=(xy,z)=>C.Cartesian3.fromDegrees(xy[0],xy[1],z);
 let state,angle=0,pitch=24;
 function camera(){
  if(!state)return;
  const span=Math.max(host.clientWidth,host.clientHeight,100)*58500/2**state.zoom;
  const center=xyz(state.xy,-state.scale*24);
  scene.camera.lookAt(center,new C.HeadingPitchRange(C.Math.toRadians(angle),-C.Math.toRadians(pitch),span));
  scene.camera.lookAtTransform(C.Matrix4.IDENTITY);
  scene.requestRender();
 }
 function line(positions,css,width){
  stems.add({positions,width,material:C.Material.fromType("Color",{color:color(css)})});
 }
 function draw(v){
  dots.removeAll();stems.removeAll();labels.removeAll();
  const deepest=new Map();
  for(const point of v.points){
   const g=point.group;
   const h=-point.z*.3048*v.scale;
   deepest.set(g,Math.min(h,deepest.get(g)??0));
   const picked=g.key===v.key&&point.rows.includes(v.sample);
   const position=xyz(g.xy,h);
   dots.add({position,id:point,color:color(colors[category(point,v.mode)]),
     pixelSize:picked?16:g.key===v.key?10:7,outlineColor:color(picked?"#74ffff":"#ffffff"),
     outlineWidth:picked?4:1,disableDepthTestDistance:Infinity});
   if(picked)labels.add({position,text:point.z+" ft below land",font:"14px sans-serif",
     horizontalOrigin:C.HorizontalOrigin.LEFT,pixelOffset:new C.Cartesian2(16,0),showBackground:true,disableDepthTestDistance:Infinity});
  }
  for(const [g,h] of deepest){
   const top=xyz(g.xy,0);
   line([top,xyz(g.xy,h)],g.key===v.key?"#8ff5ed":"#507486",g.key===v.key?3:1);
   if(g.key!==v.key)continue;
   const west=[g.xy[0]-.00018,g.xy[1]];
   for(let ft=0;ft<=Math.ceil(-h/(.3048*v.scale*25))*25;ft+=25){
    const z=-ft*.3048*v.scale;
    line([xyz(west,z),xyz(g.xy,z)],"#497481",1);
    labels.add({position:xyz(west,z),text:ft?ft+" ft":"Land",font:"12px sans-serif",
      horizontalOrigin:C.HorizontalOrigin.RIGHT,pixelOffset:new C.Cartesian2(-4,0),
      disableDepthTestDistance:Infinity});
   }
  }
 }
 let drag;
 const canvas=scene.canvas;
 canvas.style.touchAction="none";
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,angle,pitch};
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  angle=drag.angle+(e.clientX-drag.x)*.35;
  pitch=Math.max(4,Math.min(85,drag.pitch+(e.clientY-drag.y)*.25));camera();
 };
 canvas.onpointerup=e=>{
  const start=drag;drag=null;
  if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)return;
  const hit=scene.pick(new C.Cartesian2(e.offsetX,e.offsetY))?.id;
  if(hit?.group)select(hit.group,hit.rows[0]);
 };
 canvas.onpointercancel=()=>{drag=null};
 canvas.addEventListener("wheel",e=>{
  e.preventDefault();change({zoom:state.zoom-Math.sign(e.deltaY)*.5});
 },{passive:false});
 const resize=new ResizeObserver(()=>{widget.resize();camera()});
 resize.observe(host);
 return {
  update(v){
   if(!state||v.points!==state.points||v.scale!==state.scale||v.key!==state.key||
      v.mode!==state.mode||v.sample!==state.sample)draw(v);
   state=v;camera();
  },
  destroy(){release();resize.disconnect();widget.destroy()}
 };
}
