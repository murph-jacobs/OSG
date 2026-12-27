// Shared by the browser and the offline packager. Retain source strings and IDs.
export const panel = ["HFPO-DA","PFBA","PFBS","PFHxS","PFHxA","PFNA","PFOS","PFOA"];
export const criteria = [
  {id:"tap-2023-11", name:"Tapwater", units:"ng/L", source:"Figures 16–18",
   values:[1.5,1800,600,39,990,5.9,4,6]},
  {id:"soil-2023-11", name:"Residential soil", units:"ng/g", source:"Figure 19",
   values:[23,7800,1900,130,3200,19,13,19]}
].map(({values,...meta})=>({...meta, date:"November 2023", hq:0.1,
  reference:"User-supplied example figures · historical RSLs, primary publication unverified",
  limits:Object.fromEntries(panel.map((name,i)=>[name,values[i]]))}));

export function screen(sample, compound, rule) {
  const result = sample.results[compound];
  if (!result) return "No result";
  if (!rule || rule.id !== "tap-2023-11" || sample.type !== "GW" ||
      rule.units !== sample.units || !Object.hasOwn(rule.limits,compound)) return "No comparison";
  const [value,remark] = result;
  if (!value || !Number.isFinite(Number(value)) || !["","<"].includes(remark)) return "Review";
  const above = Number(value) > rule.limits[compound];
  if (remark === "<") return above ? "Unresolved" : "Non-detect";
  return above ? "Above" : "At or below";
}

function parse(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i=0; i<=text.length; i++) {
    const c = text[i] ?? "\n";
    if (c === '"') {
      if (quoted && text[i+1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n" || c === "\r")) {
      row.push(cell.trim());
      cell = "";
      if (c !== ",") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (quoted || !rows.length) throw Error("Incomplete or empty CSV");
  return rows;
}

export function ingest(text) {
  const [headers,...rows] = parse(text);
  const columns = headers.filter(h=>h.endsWith("_val")).map(h=>h.slice(0,-4));
  const compounds = columns.map(c=>c === "HFPO.DA" ? "HFPO-DA" : c);
  const fields = ["Site_name","SiteID_DON","Sample_Type","Date_yyyymmdd","Time_hhmm",
    "Latitude_dd.ddddd","Longitude_dd.ddddd","LatLong_Datum","Sample_depth_ftbls",
    "Sample_Altitude_ft","Sample_Altitude_Datum","PFAS_lab","PFAS_units"];
  const suffixes = ["val","rmk","qual","MDL","RL_MQL"];
  if (columns.some(key=>!headers.includes(key+"_rmk") || !headers.includes(key+"_qual")) ||
      columns.length !== 50 || !panel.every(x=>compounds.includes(x)) ||
      !fields.every(x=>headers.includes(x)) || new Set(compounds).size !== 50)
    throw Error("Choose the USGS Cape Cod PFAS v2.0 results CSV.");
  const samples = [], ids = new Set();
  let qa=0, noResults=0;
  rows.forEach((cells,index)=>{
    const fail = msg=>{throw Error("Record "+(index+1)+": "+msg)};
    if (cells.length !== headers.length) fail("column count changed");
    const r = Object.fromEntries(headers.map((key,i)=>[key,cells[i]]));
    const type = r.Sample_Type;
    if (["WGQ","WSQ","OAQ"].includes(type)) { qa++; return; }
    if (!["GW","RV","LK"].includes(type)) fail("unknown sample type");
    const results = {};
    columns.forEach((key,i)=>{
      const tuple = suffixes.map(s=>r[key+"_"+s] ?? "");
      if (!tuple[0]) return;
      if (!Number.isFinite(Number(tuple[0])) || !["","<"].includes(tuple[1]))
        fail("unexpected result for "+key);
      results[compounds[i]] = tuple;
    });
    if (!Object.keys(results).length) { noResults++; return; }
    const [name,id,,date,time,lat,lon,datum,depth,altitude,vertical,lab,units] = fields.map(f=>r[f]);
    const identity = JSON.stringify([id,date,time,type]);
    if (!id || ids.has(identity) || units!=="ng/L" || !/^\d{8}$/.test(date) ||
        !(+lat>41 && +lat<42 && +lon> -71 && +lon< -69) ||
        !["NAD83","NAD27"].includes(datum)) fail("check ID, date, location or units");
    ids.add(identity);
    samples.push({name,id,type,date,time,lat,lon,datum,depth,altitude,vertical,lab,units,results});
  });
  return validate({version:"2.0",compounds,samples,qa,noResults});
}

export function validate(data) {
  const {samples,compounds,qa,noResults} = data;
  if (data.version!=="2.0" || samples.length!==921 || compounds.length!==50 ||
      qa!==131 || noResults!==7 || new Set(samples.map(s=>s.id)).size!==569 ||
      samples.reduce((n,s)=>n+Object.keys(s.results).length,0)!==28853 ||
      samples.some(s=>s.units!=="ng/L" || panel.some(x=>!s.results[x])))
    throw Error("PFAS v2.0 totals differ from the reviewed release. Check the source file.");
  return data;
}
