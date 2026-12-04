'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const root = document.documentElement;
const tr = key => TRANSLATIONS[key]?.[root.lang] ?? TRANSLATIONS[key]?.en ?? key;
const store = (key,value) => {try{localStorage.setItem(key,value)}catch{}};
const themeButton = $('.theme-toggle');
const menuButton = $('.menu-toggle');
const nav = $('#nav');
const drawerClose = $('.drawer-close');
const drawerScrim = $('.drawer-scrim');
const mobileMenu = matchMedia('(max-width:820px)');
const drawerBackground = [$('.skip'), $('.header-inner > .brand'), $('.tools'), $('main'), $('.footer')].filter(Boolean);
let rates = {...STUDIO.fallbackRates}, liveRates = false;
const currency = $('#currency');
function paintPrices(){if(!currency)return;$$('[data-usd]').forEach(el=>{const code=currency.value;el.textContent=new Intl.NumberFormat(root.lang==='da'?'da-DK':'en-GB',{style:'currency',currency:code,currencyDisplay:'code',maximumFractionDigits:0}).format(Number(el.dataset.usd)*rates[code])});$('#rate-status').textContent=tr(liveRates?'rate.live':'rate.approx')}
function applyLanguage(lang){root.lang=lang;$$('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));$$('[data-alt]').forEach(el=>el.alt=tr(el.dataset.alt));$$('[data-placeholder]').forEach(el=>el.placeholder=tr(el.dataset.placeholder));$$('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));document.title=tr('meta.'+document.body.dataset.page);$('meta[name=description]').content=tr('desc.'+document.body.dataset.page);nav.setAttribute('aria-label',tr('ui.nav'));$('.languages').setAttribute('aria-label',tr('ui.language'));$$('.close-dialog').forEach(el=>{if(el.classList.contains('icon-button'))el.setAttribute('aria-label',tr('ui.close'))});updateThemeLabel();updateMenuLabel();paintPrices();updatePhotoLabels();document.dispatchEvent(new Event('languagechange'))}
function updateThemeLabel(){themeButton.setAttribute('aria-label',tr(root.dataset.theme==='dark'?'ui.theme.light':'ui.theme.dark'));themeButton.setAttribute('aria-pressed',String(root.dataset.theme==='dark'))}
function updateMenuLabel(){menuButton.setAttribute('aria-label',tr(menuButton.getAttribute('aria-expanded')==='true'?'ui.menu.close':'ui.menu.open'));drawerClose.setAttribute('aria-label',tr('ui.menu.close'))}
function setMenu(open, restoreFocus=true){
  open = Boolean(open && mobileMenu.matches);
  const wasOpen = nav.classList.contains('open');
  nav.classList.toggle('open',open);
  document.body.classList.toggle('menu-open',open);
  menuButton.setAttribute('aria-expanded',String(open));
  nav.inert = mobileMenu.matches && !open;
  if(open){nav.setAttribute('role','dialog');nav.setAttribute('aria-modal','true');}
  else{nav.removeAttribute('role');nav.removeAttribute('aria-modal');}
  drawerBackground.forEach(el=>el.inert=open);
  updateMenuLabel();
  if(open)drawerClose.focus({preventScroll:true});
  else if(wasOpen && restoreFocus && mobileMenu.matches)menuButton.focus({preventScroll:true});
}
function handleMenuKeys(e){
  if(!nav.classList.contains('open'))return;
  if(e.key==='Escape'){e.preventDefault();setMenu(false);return;}
  if(e.key!=='Tab')return;
  const items=$$('button:not([disabled]),a[href]:not([hidden])',nav).filter(el=>el.getClientRects().length);
  const first=items[0],last=items.at(-1);
  if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus();}
}
$$('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>{store('aunim-lang',btn.dataset.lang);applyLanguage(btn.dataset.lang)}));
themeButton.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';store('aunim-theme',root.dataset.theme);updateThemeLabel()});
menuButton.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
drawerClose.addEventListener('click',()=>setMenu(false));
drawerScrim.addEventListener('click',()=>setMenu(false));
nav.addEventListener('click',e=>{if(e.target.closest('a')&&mobileMenu.matches)setMenu(false)});
document.addEventListener('keydown',handleMenuKeys);
mobileMenu.addEventListener('change',()=>setMenu(false));
setMenu(false,false);
$$('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
$$('[data-contact]').forEach(el=>{const key=el.dataset.contact;const value=STUDIO[key];if(!value){el.hidden=true;return}el.href=key==='email'?'mailto:'+value:value});
function updatePhotoLabels(){$$('[data-zoom].loaded').forEach(el=>el.setAttribute('aria-label',tr('ui.view')+': '+$('img',el).alt))}
const demoFiles=new Set(['hero.jpg','dhaka-1.jpg','denmark-1.jpg','destination-1.jpg','denmark-2.jpg']);
$$('.photo img').forEach(img=>{const fig=img.closest('.photo');const original=img.getAttribute('src');const file=original.split('/').pop();let triedDemo=false;const fallback=()=>{if(triedDemo||!demoFiles.has(file))return;triedDemo=true;img.src='images/demo/'+file;};const sync=()=>{const loaded=img.complete&&img.naturalWidth>0;fig.classList.toggle('loaded',loaded);if(loaded&&triedDemo&&!fig.querySelector('.demo-credit')){const badge=document.createElement('span');badge.className='demo-credit';badge.dataset.i18n='photo.demo';badge.textContent=tr('photo.demo');fig.append(badge)}if(fig.hasAttribute('data-zoom')){if(loaded){fig.tabIndex=0;fig.setAttribute('role','button');updatePhotoLabels()}else{fig.removeAttribute('tabindex');fig.removeAttribute('role');fig.removeAttribute('aria-label')}}};img.addEventListener('load',sync);img.addEventListener('error',()=>{sync();fallback()});sync();if(img.complete&&!img.naturalWidth)fallback()});
// Native dialog handles keyboard focus trapping and Escape.
const zoomPhotos=$$('[data-zoom]');
if(zoomPhotos.length){const dialog=document.createElement('dialog');dialog.className='lightbox';dialog.innerHTML='<div class="lightbox-top"><span class="lightbox-count"></span><button class="icon-button lightbox-close" type="button">×</button></div><div class="lightbox-body"><button class="icon-button prev" type="button">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="icon-button next" type="button">›</button></div>';document.body.append(dialog);let current=[],index=0,trigger;const label=()=>{dialog.setAttribute('aria-label',tr('ui.viewer'));$('.lightbox-close',dialog).setAttribute('aria-label',tr('ui.close'));$('.prev',dialog).setAttribute('aria-label',tr('ui.prev'));$('.next',dialog).setAttribute('aria-label',tr('ui.next'));if(dialog.open)show(index)};function show(i){if(!current.length)return;index=(i+current.length)%current.length;const img=$('img',current[index]);const displayed=$('img',dialog);displayed.src=img.currentSrc||img.src;displayed.alt=img.alt;$('figcaption',dialog).textContent=current[index].querySelector('.demo-credit')?tr('photo.demo'):img.alt;$('.lightbox-count',dialog).textContent=`${index+1} / ${current.length}`;$('.prev',dialog).disabled=$('.next',dialog).disabled=current.length<2}function open(fig){current=zoomPhotos.filter(el=>el.classList.contains('loaded')&&!el.closest('[hidden]'));if(!current.includes(fig))return;trigger=fig;show(current.indexOf(fig));dialog.showModal();document.body.style.overflow='hidden';$('.lightbox-close',dialog).focus()};zoomPhotos.forEach(fig=>{fig.addEventListener('click',()=>open(fig));fig.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(fig)}})});$('.lightbox-close',dialog).addEventListener('click',()=>dialog.close());$('.prev',dialog).addEventListener('click',()=>show(index-1));$('.next',dialog).addEventListener('click',()=>show(index+1));dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1)});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener('close',()=>{document.body.style.overflow='';trigger?.focus()});document.addEventListener('languagechange',label)}
if(currency){try{const saved=localStorage.getItem('aunim-currency');if(Object.hasOwn(rates,saved))currency.value=saved}catch{};currency.addEventListener('change',()=>{store('aunim-currency',currency.value);paintPrices()});(async()=>{try{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5000);try{const res=await fetch('https://open.er-api.com/v6/latest/USD',{signal:controller.signal});if(!res.ok)throw Error('Rate request failed');const data=await res.json();if(!Object.keys(rates).every(k=>Number.isFinite(data.rates?.[k])&&data.rates[k]>0))throw Error('Invalid rates');for(const k of Object.keys(rates))rates[k]=data.rates[k];liveRates=true}finally{clearTimeout(timer)}}catch{}paintPrices()})();}
const form=$('#booking');
if(form){const dialog=$('#inquiry-dialog'),summary=$('#inquiry-summary');const packageParam=new URLSearchParams(location.search).get('package');if([...form.elements.package.options].some(o=>o.value===packageParam))form.elements.package.value=packageParam;let inquiry,trigger;const keys=['name','email','phone','date','location','guests','package','message'];const values=()=>keys.map(key=>[tr('field.'+key),key==='package'?tr('package.'+inquiry[key]):inquiry[key]||'—']);function render(){summary.replaceChildren();values().forEach(([label,value])=>{const row=document.createElement('div');row.className='summary-row';const left=document.createElement('span'),right=document.createElement('span');left.textContent=label;right.textContent=value;row.append(left,right);summary.append(row)})}function message(){return tr('form.subject')+'\n\n'+values().map(([label,value])=>label+': '+value).join('\n')};form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;inquiry=Object.fromEntries(new FormData(form));inquiry.name=inquiry.name.trim();if(!inquiry.name){form.elements.name.setCustomValidity(root.lang==='da'?'Indtast jeres navne.':'Enter your names.');form.elements.name.reportValidity();form.elements.name.setCustomValidity('');return}trigger=document.activeElement;render();$('#form-status').textContent='';dialog.showModal();document.body.style.overflow='hidden'});$$('.close-dialog',dialog).forEach(b=>b.addEventListener('click',()=>dialog.close()));dialog.addEventListener('close',()=>{document.body.style.overflow='';trigger?.focus()});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});$('#send-email').addEventListener('click',()=>{if(!STUDIO.email){$('#form-status').textContent=tr('form.notconfigured');return}location.href=`mailto:${STUDIO.email}?subject=${encodeURIComponent(tr('form.subject')+' — '+inquiry.name)}&body=${encodeURIComponent(message())}`});$('#print-inquiry').addEventListener('click',()=>window.print());document.addEventListener('languagechange',()=>{if(dialog.open&&inquiry)render()})}
applyLanguage(root.lang);
