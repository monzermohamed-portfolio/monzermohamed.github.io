(()=>{
'use strict';
const tabs = Array.from(document.querySelectorAll('.view-tab'));
const img = document.getElementById('dashboard');
const open = document.getElementById('gallery-open');
const caption = document.getElementById('gallery-caption');
const count = document.getElementById('gallery-count');
tabs.forEach((tab,index)=>tab.addEventListener('click',()=>{
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));
  img.src=tab.dataset.preview || tab.dataset.image; img.alt=tab.dataset.caption+' — exported Power BI report';
  open.href=tab.dataset.image; caption.textContent=tab.dataset.caption;
  count.textContent=String(index+1).padStart(2,'0')+' / '+String(tabs.length).padStart(2,'0');
}));
const scenarios=Array.from(document.querySelectorAll('.scenario-btn'));
const number=new Intl.NumberFormat('en-GB');
scenarios.forEach(btn=>btn.addEventListener('click',()=>{
  scenarios.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  const value=Number(btn.dataset.value), delta=(value/908611-1)*100;
  document.getElementById('scenario-value').textContent='EGP '+number.format(value);
  document.getElementById('scenario-desc').textContent=btn.dataset.desc;
  document.getElementById('scenario-change').textContent=(delta>0?'+':'')+delta.toFixed(1)+'%';
}));

})();
