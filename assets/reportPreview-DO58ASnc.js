import{a as e,c as t,d as n,f as r,l,o,r as a,t as s,u}from"./mapModel-DQFYmk3e.js";var i=`./reports/cape-cod-pfas-2022/`,c=a(r),d=[`PFOS`,`PFOA`,`PFHxS`],f=`<svg aria-hidden="true"><use href="#arrow"/></svg>`,p=r.map(t=>{let n=d.map(n=>e(t,n)[0]),r=[...new Set(n)];return r.length===1&&r.push(t.profile.find(e=>s(e)===10)),{site:t,maxima:n,rows:r}});function m(e){let a=3,s=0,m=document.createElement(`div`);m.className=`rrExhibit`,m.innerHTML=`
 <div class="rrToolbar">
 <div class="rrLabel"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m2 6 10-4 10 4-10 4ZM2 12l10 4 10-4M2 18l10 4 10-4"/></svg>Figure 1A <span>Peak detections</span></div>
 <div class="rrChoices" role="group" aria-label="Map compound">${d.map(e=>`<button type="button">${e}</button>`).join(``)}</div>
 <a class="rrOpen" href="${i}#analytical-map">Full map <span>· 28 compounds</span> ${f}</a>
 </div>
 <div class="rrGrid">
 <div class="rrMap" role="group" aria-label="Five monitoring locations on western Cape Cod">
 <img alt="" src="/OSG/pfas/naip-aoc.jpg" decoding="async">
 <svg class="rrLeaders" aria-hidden="true">${r.map(()=>`<g><polyline/><polyline/></g>`).join(``)}</svg>
 ${r.map(e=>`<button class="rrPoint" type="button"><b>${e.number}</b></button>
 <button class="rrSlip" type="button" tabindex="-1"><strong>MA-MIW ${e.number}</strong><span></span><small></small></button>`).join(``)}
 <div class="rrNorth" aria-label="North up">N<svg viewBox="0 0 16 22" aria-hidden="true"><path fill="currentColor" stroke="none" d="M8 0 16 22 8 17 0 22Z"/></svg></div>
 <div class="rrScale"></div><div class="rrCredit">USDA NAIP · USGS The National Map</div>
 </div>
 <div class="rrSheet">
 <div class="rrLocation"><div><div class="rrKicker">Monitoring location</div><h3></h3></div>
 <div class="rrNext"><button aria-label="Previous location">${f}</button><button aria-label="Next location">${f}</button></div>
 </div>
 <div class="rrDate"></div>
 <div class="rrTable" role="group" aria-label="Compare three compounds at two measured depths">
 <div class="rrColumns"><b>ng/L</b><b></b><b></b></div>
 ${d.map(e=>`<button class="rrRow"><strong>${e}</strong><b></b><b></b></button>`).join(``)}
 </div>
 <div class="rrKey"></div>
 <div class="rrNote" role="status" aria-atomic="true"></div>
 <a class="rrBox" href="${i}#map-compounds">Customize this table ${f}</a>
 </div>
 </div>
 <div class="rrCaption"><span>USGS groundwater data · 71 samples · 5 locations</span><span>Depths below local land surface <b class="rrFlag"></b></span></div>`;let h=e=>m.querySelector(e),g=e=>Array.from(m.querySelectorAll(e)),_=g(`.rrPoint`),v=g(`.rrSlip`),y=g(`.rrLeaders g`),b=h(`.rrMap`),x=h(`.rrMap img`),S=g(`.rrChoices button`),C=g(`.rrRow`),w=(e,t)=>e.setAttribute(`aria-pressed`,t),T=(e,t,n)=>{e.style.left=t+`px`,e.style.top=n+`px`};function E(){let e=b.clientWidth,r=b.clientHeight;if(!e||!r)return;let o=e<515||r<480,s=o?e-76:Math.min(e*.7,(r-316)*t/l),i=s/t,c=(e-s)/2-u[0].x*i,d=r/2+(o?42:-10)-(u[4].y+l/2)*i;T(x,c,d),x.style.width=3e3*i+`px`;let f=s>380?100:50;h(`.rrScale`).style.width=f*i*.75/Math.cos(41.637*n)+`px`,h(`.rrScale`).textContent=f+` m`,u.forEach((t,n)=>{let l=c+t.x*i,s=d+t.y*i,u=o||n%2==0,f=o?e*.5:e*[.15,.34,.5,.7,.85][n],p=u?18:r-42;T(_[n],l,s),T(v[n],f,p),v[n].classList.toggle(`rrBelow`,!u);let m=o&&n!==a;v[n].hidden=m,y[n].style.display=m?`none`:``;let h=o?118:s+(u?-25:25),g=[l,s,l,h,f,h,f,p+(u?50:-50)];for(let e of y[n].children)e.setAttribute(`points`,g.join(` `))})}function D(){let{site:t,rows:n,maxima:r}=p[a],l=d[s];p.forEach(({site:e,maxima:t},n)=>{let r=t[s],u=r.results[l];w(v[n],n===a),w(_[n],n===a),y[n].classList.toggle(`selected`,n===a);let i=`MA-MIW ${e.number}, peak ${l} ${o(u)} ng/L at ${r.depth} feet`;for(let e of[_[n],v[n]])e.setAttribute(`aria-label`,i);v[n].querySelector(`span`).innerHTML=`${u[0]} <em>ng/L${u[2]?` (`+u[2]+`)`:``}</em>`,v[n].querySelector(`small`).textContent=r.depth+` ft`}),h(`.rrFlag`).textContent=l===`PFOS`||a===1?` · d = dilution`:``,h(`.rrSheet h3`).textContent=`MA-MIW `+t.number,h(`.rrDate`).textContent=`September `+t.day+`, 2022  ·  `+t.count+` samples`;let u=n.map(e=>e.depth);g(`.rrColumns b`).slice(1).forEach((e,t)=>e.textContent=u[t]+` ft`),d.forEach((e,t)=>{w(S[t],t===s),w(C[t],t===s);let l=C[t].querySelectorAll(`b`);n.forEach((n,a)=>{l[a].textContent=(r[t]===n?`◆ `:``)+o(n.results[e])})}),h(`.rrKey`).textContent=`◆ Peak at this location`+(n.some(e=>d.some(t=>e.results[t][1]))?`  ·  < Non-detect, upper bound`:``);let f=r[s],m=f.results[l],b=Number((f.depth-r[0].depth).toFixed(2)),x=Number((r[1].depth-f.depth).toFixed(2)),T=b?`That sample was ${b} feet deeper than the PFOS peak.`:x?`PFOA and PFHxS peaked ${x} feet deeper.`:`All three compounds peaked at the same depth.`;h(`.rrNote`).innerHTML=`At ${t.number}, ${l} peaked at <strong>${m[0]} ng/L</strong>${m[2]?` (dilution flag)`:``} at ${f.depth} feet. ${T}`,h(`.rrOpen`).href=i+c.serialize({...c.initial(),chemical:l,focus:a});let D=a===0?3:a,O={...c.initial(1),focus:a,chemical:l,pair:[0,D],step:10};e.closest(`#reporting`).querySelector(`.rrCompare`).href=i+c.serialize(O),h(`.rrBox`).href=i+c.serialize({...c.initial(2),focus:a,keys:d,depths:u}),E()}function O(e){a=e,D()}_.forEach((e,t)=>{v[t].onclick=e.onclick=()=>O(t)}),S.forEach((e,t)=>{e.onclick=C[t].onclick=()=>{s=t,D()}}),g(`.rrNext button`).forEach((e,t)=>e.onclick=()=>O((a+(t?1:-1)+r.length)%r.length)),x.onerror=()=>{x.hidden=!0,h(`.rrCredit`).textContent=`Location diagram`},e.replaceChildren(m),D(),new ResizeObserver(E).observe(b)}export{m as mountPreview};