import {readFileSync} from "node:fs";
import {criteria} from "./pfas/core.mjs";
import {locations,underground,classify,category,depthOf} from "./pfas/model.mjs";
const data=JSON.parse(readFileSync("public/pfas/samples.json","utf8"));
function expect(actual,expected){
 if(actual!==expected)throw Error("Expected "+expected+", got "+actual);
}
const options={medium:"GW",compound:"",rule:criteria[0],min:"",max:"",year:"",search:""};
const g=locations(data.samples,options);
expect(g.length,127);
expect(g.filter(r=>r.status==="Above").length,117);
expect(g.filter(r=>r.status==="Unresolved").length,10);
expect(locations(data.samples,{...options,rule:criteria[2]}).filter(r=>r.status==="Above").length,116);
const points=underground(g,"",criteria[0]);
expect(points.length,394);
expect(points.reduce((n,p)=>n+p.rows.length,0),614);
expect(points.every(p=>p.rows.every(s=>depthOf(s)===p.z)),true);
const sample=locations(data.samples,{...options,search:"MA-MIW 211-M01",year:"2022"})[0];
expect(sample.rows.length,15);
expect(sample.above.length,3);
const at76=sample.rows.find(s=>s.depth==="76.32");
const single=classify([at76],"PFOS",criteria[0]);
expect(single.peak,343);
expect(category(single,"Magnitude"),"Over 1000×");
expect(classify([at76,at76],"PFOS",criteria[0]).above.length,1);
expect(classify([at76],"HFPO-DA",criteria[0]).status,"Unresolved");
expect(classify([at76],"TFA",criteria[0]).status,"Not screened");
expect(locations(data.samples,{...options,min:"75",max:"77"}).every(g=>g.rows.every(s=>+s.depth>=75&&+s.depth<=77)),true);
for(const medium of ["LK","RV"]){
 const surface=locations(data.samples,{...options,medium});
 expect(underground(surface,"",criteria[0]).length,0);
 expect(surface.every(g=>g.status==="Not screened"),true);
}
