(()=>{
'use strict';
const tabs = Array.from(document.querySelectorAll('.view-tab'));
const img = document.getElementById('dashboard');
const open = document.getElementById('gallery-open');
const caption = document.getElementById('gallery-caption');
const count = document.getElementById('gallery-count');
const error = document.getElementById('gallery-error');
let active = tabs[0], triedFile = false;
function recoverImage() {
  if (!triedFile) {
    triedFile = true;
    img.src = active.dataset.image;
  } else {
    open.hidden = true;
    error.hidden = false;
  }
}
img.addEventListener('error', recoverImage);
img.addEventListener('load',()=>{ open.hidden=false; error.hidden=true; });
function show(tab,index) {
  active = tab; triedFile = false;
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));
  open.hidden=false; error.hidden=true;
  open.href=tab.dataset.image;
  img.alt=tab.dataset.caption+' — exported Power BI report';
  caption.textContent=tab.dataset.caption;
  count.textContent=String(index+1).padStart(2,'0')+' / '+String(tabs.length).padStart(2,'0');
  img.src=tab.dataset.preview;
}
tabs.forEach((tab,index)=>tab.addEventListener('click',()=>show(tab,index)));
if (img.complete && !img.naturalWidth) recoverImage();

// Poultry model: synthetic inputs from reviewed workbook, Farm inputs / Cycle results / Investment.
const P = Object.freeze({"placed":12000.0,"heavyShare":0.14,"standardKg":1.85,"heavyKg":2.25,"standardPrice":132.0,"heavyPrice":157.0,"cycles":5.0,"baseCost":1924790.0,"feedCost":786010.0,"baseChickEGP":835199.9999999999,"baseVaccineEGP":31200.0,"chickUSD":1.45,"vaccineUSD":650.0,"baseFX":48.0,"priceGrowth":0.06,"localGrowth":0.095,"vaccineGrowth":0.04,"fxGrowth":0.07,"maintenance":55000.0,"adjustment":45000.0,"investment":119857.14285714286});

const scenarios = Array.from(document.querySelectorAll('.scenario-btn'));
const number = new Intl.NumberFormat('en-GB');
const set = (id,text) => { document.getElementById(id).textContent=text; };
const usd = value => '$'+number.format(Math.round(value));
const calc = (mortality,feedShock) => {
  const birds=P.placed-Math.round(P.placed*mortality);
  const heavy=Math.round(birds*P.heavyShare), standard=birds-heavy;
  const dressedKg=standard*P.standardKg+heavy*P.heavyKg;
  const cycleRevenue=standard*P.standardKg*P.standardPrice+heavy*P.heavyKg*P.heavyPrice;
  const cycleCost=P.baseCost+P.feedCost*feedShock;
  const surplus=cycleRevenue-cycleCost;
  let cumulativeUSD=0,payback=null;
  const annual=Array.from({length:7},(_,i)=>{
    const fx=P.baseFX*(1+P.fxGrowth)**i;
    const revenue=cycleRevenue*P.cycles*(1+P.priceGrowth)**i;
    const local=(cycleCost-P.baseChickEGP-P.baseVaccineEGP)*P.cycles*(1+P.localGrowth)**i;
    const imported=(P.placed*P.chickUSD+P.vaccineUSD*(1+P.vaccineGrowth)**i)*P.cycles*fx;
    const cost=local+imported;
    const usdCash=(revenue-cost-P.maintenance-P.adjustment)/fx;
    if(payback===null&&usdCash>0&&cumulativeUSD+usdCash>=P.investment)payback=i+(P.investment-cumulativeUSD)/usdCash;
    cumulativeUSD+=usdCash;
    return {year:i+1,revenue,cost,usdCash,cumulativeUSD,fx};
  });
  return {birds,cycleRevenue,cycleCost,surplus,margin:surplus/cycleRevenue,breakEven:cycleCost/dressedKg,payback,cumulativeUSD,annual};
};
const base=calc(.09,0);
const chart=document.getElementById('scenario-forecast');
const ns='http://www.w3.org/2000/svg';
function drawForecast(rows){
  chart.replaceChildren();
  const x=i=>64+i*77, y=v=>238-v/1e6*9;
  const node=(tag,attrs,text)=>{const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));if(text!==undefined)el.textContent=text;chart.appendChild(el);return el;};
  for(const tick of [0,5,10,15,20,25]){
    const yy=y(tick*1e6);node('line',{x1:64,x2:526,y1:yy,y2:yy,stroke:'#dee5ed'});node('text',{x:51,y:yy+4,'text-anchor':'end','font-size':11,fill:'#67778d'},String(tick));
  }
  const points=key=>rows.map((r,i)=>`${x(i)},${y(r[key])}`).join(' ');
  node('polygon',{points:points('revenue')+' '+rows.map((r,i)=>`${x(i)},${y(r.cost)}`).reverse().join(' '),fill:'#dce6f2'});
  for(const [key,color,label] of [['revenue','#163559','Revenue'],['cost','#8594a8','Operating costs']]){
    node('polyline',{points:points(key),stroke:color,'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'});
    rows.forEach((r,i)=>{const c=node('circle',{cx:x(i),cy:y(r[key]),r:3.5,fill:color});const t=document.createElementNS(ns,'title');t.textContent=`Year ${i+1}: ${label} EGP ${number.format(Math.round(r[key]))}`;c.appendChild(t);});
    for(const i of [0,6])node('text',{x:x(i),y:y(rows[i][key])+(key==='revenue'?-11:17),'text-anchor':'middle','font-size':12,'font-weight':700,fill:key==='revenue'?'#163559':'#52647a'},(rows[i][key]/1e6).toFixed(2));
  }
  rows.forEach((r,i)=>node('text',{x:x(i),y:258,'text-anchor':'middle','font-size':11,fill:'#67778d'},'Y'+r.year));
  const a=rows[0],b=rows[6];chart.setAttribute('aria-label',`Selected scenario: revenue EGP ${(a.revenue/1e6).toFixed(2)}m to ${(b.revenue/1e6).toFixed(2)}m, operating costs ${(a.cost/1e6).toFixed(2)}m to ${(b.cost/1e6).toFixed(2)}m over seven years.`);
}
function renderScenario(btn){
  const selected=calc(Number(btn.dataset.mortality),Number(btn.dataset.feedShock));
  scenarios.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  const delta=(selected.surplus/base.surplus-1)*100;
  set('scenario-value','EGP '+number.format(Math.round(selected.surplus)));
  set('scenario-desc',btn.dataset.desc);set('scenario-change',(delta>0?'+':'')+delta.toFixed(1)+'%');
  set('scenario-birds',number.format(selected.birds));set('scenario-usd',usd(selected.cumulativeUSD));
  set('scenario-payback',selected.payback===null?'Not recovered':selected.payback.toFixed(2)+' yrs');
  set('scenario-breakeven','EGP '+selected.breakEven.toFixed(2));set('scenario-margin',(selected.margin*100).toFixed(1)+'%');
  set('scenario-metric-label',btn===scenarios[0]?'Synthetic base case':'Synthetic scenario: '+btn.textContent.trim());
  set('forecast-context',btn.textContent.trim()+' · '+btn.dataset.desc);
  drawForecast(selected.annual);
  const tbody=document.getElementById('scenario-annual');tbody.replaceChildren();
  selected.annual.forEach(row=>{const tr=document.createElement('tr');[String(row.year),(row.revenue/1e6).toFixed(2),(row.cost/1e6).toFixed(2),number.format(Math.round(row.usdCash))].forEach((v,i)=>{const cell=document.createElement(i===0?'th':'td');if(i===0)cell.scope='row';cell.textContent=v;tr.appendChild(cell);});tbody.appendChild(tr);});
}
scenarios.forEach(btn=>btn.addEventListener('click',()=>renderScenario(btn)));
renderScenario(scenarios[0]);
})();
