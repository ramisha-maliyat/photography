'use strict';
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)], root=document.documentElement;
const da=()=>root.lang==='da', l=(en,d)=>da()?d:en, save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}, read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const drawer=$('#drawer'), menu=$('.menu-toggle'), theme=$('.theme-toggle'), breakpoint=matchMedia('(max-width:1000px)');
function updateLabels(){theme.setAttribute('aria-label',l('Switch color theme','Skift farvetema'));theme.setAttribute('aria-pressed',String(root.dataset.theme==='dark'));menu.setAttribute('aria-label',l('Open navigation','Åbn navigation'));$('.drawer-close').setAttribute('aria-label',l('Close navigation','Luk navigation'));drawer.setAttribute('aria-label',l('Navigation','Navigation'));$$('.desktop-nav,.drawer-nav').forEach(n=>n.setAttribute('aria-label',l('Main navigation','Hovednavigation')));$$('.languages').forEach(n=>n.setAttribute('aria-label',l('Language','Sprog')))}
function paintPrices(){const select=$('#currency');if(!select)return;const code=select.value, rate=STUDIO.rates[code];$$('[data-usd]').forEach(el=>el.textContent=new Intl.NumberFormat(da()?'da-DK':'en-GB',{style:'currency',currency:code,currencyDisplay:'code',maximumFractionDigits:0}).format(Number(el.dataset.usd)*rate))}
function language(lang){root.lang=lang;$$('[data-en][data-da]').forEach(el=>el.textContent=da()?el.dataset.da:el.dataset.en);$$('[data-alt-en]').forEach(el=>el.alt=da()?el.dataset.altDa:el.dataset.altEn);$$('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));$$('.photo.loaded[data-zoom]').forEach(el=>el.setAttribute('aria-label',l('View photograph: ','Se fotografi: ')+$('img',el).alt));const unsure=$('#package option[value=unsure]');if(unsure)unsure.textContent=l('Not sure yet','Ikke sikker endnu');updateLabels();paintPrices()}
$$('[data-lang]').forEach(b=>b.addEventListener('click',()=>{save('aunim-lang',b.dataset.lang);language(b.dataset.lang)}));theme.addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';save('aunim-theme',root.dataset.theme);updateLabels()});
menu.addEventListener('click',()=>{if(!drawer.open){drawer.showModal();menu.setAttribute('aria-expanded','true');$('.drawer-close').focus()}});$('.drawer-close').addEventListener('click',()=>drawer.close());drawer.addEventListener('close',()=>{menu.setAttribute('aria-expanded','false');if(breakpoint.matches)menu.focus()});drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close()}});breakpoint.addEventListener('change',()=>{if(!breakpoint.matches&&drawer.open)drawer.close()});
$$('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
// Try each configured image directly; the CSS fallback stays visible until it loads.
const photos = $$('.photo');
function loadPhoto(fig) {
    const img = $('img', fig);
    if (!img || !img.dataset.src || img.dataset.requested) return;
    img.dataset.requested = 'true';

    function loaded() {
        fig.classList.add('loaded');
        if (fig.hasAttribute('data-zoom')) {
            fig.tabIndex = 0;
            fig.setAttribute('role', 'button');
            fig.setAttribute('aria-label', l('View photograph: ', 'Se fotografi: ') + img.alt);
        }
    }

    function failed() {
        fig.classList.remove('loaded');
        fig.removeAttribute('tabindex');
        fig.removeAttribute('role');
        fig.removeAttribute('aria-label');
        img.removeAttribute('src');
    }

    img.addEventListener('load', loaded, { once: true });
    img.addEventListener('error', failed, { once: true });
    img.src = img.dataset.src;
    if (img.complete && img.naturalWidth > 0) loaded();
}

const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                loadPhoto(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '250px' })
    : null;

photos.forEach(fig => {
    if (fig.classList.contains('hero-image') || !observer) loadPhoto(fig);
    else observer.observe(fig);
});
const zooms=$$('[data-zoom]');if(zooms.length){const box=document.createElement('dialog');box.className='lightbox';box.setAttribute('aria-label',l('Photograph viewer','Billedvisning'));box.innerHTML='<div class="lightbox-head"><span class="micro count"></span><button type="button" class="icon-btn close" aria-label="Close">×</button></div><figure><img alt=""><figcaption></figcaption></figure><div class="lightbox-controls"><button type="button" class="icon-btn prev" aria-label="Previous">←</button><button type="button" class="icon-btn next" aria-label="Next">→</button></div>';document.body.append(box);let current=[],index=0,trigger;function show(i){index=(i+current.length)%current.length;const img=$('img',current[index]);$('img',box).src=img.src;$('img',box).alt=img.alt;$('figcaption',box).textContent=img.alt;$('.count',box).textContent=`${index+1} / ${current.length}`;$('.prev',box).disabled=$('.next',box).disabled=current.length<2}function open(fig){if(!fig.classList.contains('loaded'))return;current=zooms.filter(z=>z.classList.contains('loaded'));trigger=fig;show(current.indexOf(fig));box.showModal();$('.close',box).focus()}zooms.forEach(fig=>{fig.addEventListener('click',()=>open(fig));fig.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(fig)}})});$('.close',box).onclick=()=>box.close();$('.prev',box).onclick=()=>show(index-1);$('.next',box).onclick=()=>show(index+1);box.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1)});box.addEventListener('close',()=>trigger?.focus());box.addEventListener('click',e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}})}
const currency=$('#currency');if(currency){const old=read('aunim-currency');if(Object.hasOwn(STUDIO.rates,old))currency.value=old;currency.addEventListener('change',()=>{save('aunim-currency',currency.value);paintPrices()})}

// Only verified, owner-supplied destinations are activated. No invented accounts.
const cfg=window.STUDIO?.contact||{};
const email=typeof cfg.email==='string'&&/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(cfg.email.trim())?cfg.email.trim():'';
const whatsapp=typeof cfg.whatsapp==='string'&&/^[1-9]\d{6,14}$/.test(cfg.whatsapp.trim())?cfg.whatsapp.trim():'';
const instagram=typeof cfg.instagram==='string'&&/^[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/.test(cfg.instagram.trim().replace(/^@/,''))?cfg.instagram.trim().replace(/^@/,''):'';
const endpoint=typeof cfg.inquiryEndpoint==='string'&&(/^(https:\/\/[^\s]+|\/(?!\/)[^\s]+)$/.test(cfg.inquiryEndpoint.trim()))?cfg.inquiryEndpoint.trim():'';
const destinations={email:email?'mailto:'+email:'',whatsapp:whatsapp?'https://wa.me/'+whatsapp:'',instagram:instagram?'https://www.instagram.com/'+instagram+'/':''};
$$('[data-contact]').forEach(a=>{const key=a.dataset.contact,url=destinations[key];if(!url)return;a.href=url;a.hidden=false;if(key!=='email'){a.target='_blank';a.rel='noopener noreferrer'}const value=$('[data-contact-value]',a);if(value)value.textContent=key==='email'?email:key==='whatsapp'?'+'+whatsapp:'@'+instagram});
$$('[data-contact-empty]').forEach(el=>el.hidden=!!(email||whatsapp||instagram||endpoint));

const form=$('#booking');
if(form){
 const modal=$('#inquiry'),summary=$('#summary'),select=$('#package'),status=$('#download-status');
 const param=new URLSearchParams(location.search).get('package');if([...select.options].some(o=>o.value===param))select.value=param;
 let rows=[],trigger,payload={},messageText='',sending=false,submitted=false;
 const deliveryHelp=$('#delivery-help'),deliveryStatus=$('#delivery-status'),send=$('#send-inquiry'),copyFallback=$('#copy-fallback');
 function configureDelivery(){
 const emailLink=$('#email-inquiry'),waLink=$('#whatsapp-inquiry'),igLink=$('#instagram-inquiry');
 send.hidden=!endpoint;send.disabled=sending||submitted;
 emailLink.hidden=!email;waLink.hidden=!whatsapp;igLink.hidden=!instagram;
 if(email)emailLink.href='mailto:'+email+'?subject='+encodeURIComponent('Photography inquiry | '+payload.name)+'&body='+encodeURIComponent(messageText);
 if(whatsapp)waLink.href=destinations.whatsapp+'?text='+encodeURIComponent(messageText);
 if(instagram)igLink.href=destinations.instagram;
 deliveryHelp.textContent=!(email||whatsapp||instagram||endpoint)?l('Contact details have not been configured. Save or copy your inquiry for now.','Kontaktoplysninger er ikke konfigureret. Gem eller kopiér jeres forespørgsel indtil videre.'):l('Email and WhatsApp open a prepared message for you to send. For Instagram, copy your details and paste them into a DM.','E-mail og WhatsApp åbner en kladde, som I selv sender. Kopiér oplysningerne til en Instagram-besked.');
 }
 send.onclick=async()=>{
 if(!endpoint||sending||submitted)return;sending=true;send.disabled=true;deliveryStatus.textContent=l('Sending your inquiry…','Sender jeres forespørgsel…');
 try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),credentials:'omit',redirect:'error'});const result=await response.json();if(!response.ok||result.success!==true)throw new Error('No acceptance confirmation');submitted=true;deliveryStatus.textContent=l('Your inquiry was accepted by the contact service. This is not a confirmed booking.','Jeres forespørgsel er modtaget af kontakttjenesten. Dette er ikke en bekræftet booking.');$('.inquiry-note span').textContent=deliveryStatus.textContent;$('.draft-chip').textContent=l('INQUIRY RECEIVED','FORESPØRGSEL MODTAGET');}catch(error){deliveryStatus.textContent=l('Delivery could not be confirmed. Please check before retrying, or contact Aunim directly.','Leveringen kunne ikke bekræftes. Kontrollér før et nyt forsøg, eller kontakt Aunim direkte.')}finally{sending=false;send.disabled=submitted}
 };
 $('#copy-inquiry').onclick=async()=>{try{await navigator.clipboard.writeText(messageText);status.textContent=l('Inquiry copied. You can paste it into a message.','Forespørgslen er kopieret. I kan indsætte den i en besked.')}catch{copyFallback.hidden=false;copyFallback.value=messageText;copyFallback.focus();copyFallback.select();status.textContent=l('Select and copy the text below.','Markér og kopiér teksten nedenfor.')}};
 [$('#email-inquiry'),$('#whatsapp-inquiry'),$('#instagram-inquiry')].forEach(a=>a.addEventListener('click',()=>{deliveryStatus.textContent=l('Complete sending in the app you opened. This website cannot confirm delivery.','Send beskeden i den app, I har åbnet. Hjemmesiden kan ikke bekræfte leveringen.')}));
 form.addEventListener('submit',e=>{e.preventDefault();const name=form.elements.name;if(!name.value.trim()){name.setCustomValidity(l('Enter your names.','Indtast jeres navne.'));name.reportValidity();name.setCustomValidity('');return}if(!form.reportValidity())return;
 const entries=[...new FormData(form)].filter(([key,value])=>value.trim()!==''||key==='package');
 rows=entries.map(([key,value])=>[$(`label[for="${key}"]`,form).textContent,key==='package'?select.selectedOptions[0].textContent:value.trim()]);
 summary.replaceChildren(...rows.map(([k,v],i)=>{const row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('span');row.className='summary-row'+(entries[i][0]==='message'?' wide':'');a.textContent=k;b.textContent=v;row.append(a,b);return row}));
 payload=Object.fromEntries(entries.map(([k,v])=>[k,v.trim()]));payload.session=select.selectedOptions[0].textContent;payload.language=root.lang;messageText=l('Hello Aunim, I would like to inquire about photography.','Hej Aunim, jeg vil gerne høre om fotografering.')+'\n\n'+rows.map(([k,v])=>k+': '+v).join('\n')+'\n\n'+l('Thank you!','Tak!');submitted=false;deliveryStatus.textContent='';copyFallback.hidden=true;$('.draft-chip').textContent=l('DRAFT / NOT SENT','KLADDE / IKKE SENDT');const note=$('.inquiry-note span');if(note)note.textContent=l('Nothing has been sent yet. Choose a contact method below, or keep a copy for yourself.','Intet er sendt endnu. Vælg en kontaktmetode nedenfor, eller gem en kopi.');configureDelivery();status.textContent='';trigger=document.activeElement;modal.showModal();$('.modal-close').focus();});
 $('.modal-close').onclick=$('#edit-inquiry').onclick=()=>{if(!sending)modal.close()};modal.addEventListener('cancel',e=>{if(sending)e.preventDefault()});modal.addEventListener('close',()=>trigger?.focus());
 $('#download').onclick=()=>{try{const blob=window.AunimInquiryPDF.create(rows,da());const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='aunim-photography-inquiry.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent=l('PDF prepared. Check your downloads.','PDF klar. Se dine downloads.')}catch(err){status.textContent=l('Could not prepare the PDF. Please try again.','PDF kunne ikke oprettes. Prøv igen.');console.error(err)}};
}
language(root.lang);
