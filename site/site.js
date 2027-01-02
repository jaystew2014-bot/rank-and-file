'use strict';
const menu=document.querySelector('.mobile-menu'),nav=document.querySelector('#navigation');
function menuState(expanded){nav.classList.toggle('open',expanded);menu.setAttribute('aria-expanded',String(expanded));menu.setAttribute('aria-label',expanded?'Close navigation':'Open navigation');}
menu.addEventListener('click',()=>menuState(!nav.classList.contains('open')));nav.addEventListener('click',e=>{if(e.target.closest('a'))menuState(false)});
const dialog=document.querySelector('#request-dialog'),form=document.querySelector('#request-form'),success=document.querySelector('#request-success'),exportLink=document.querySelector('#download-request'),copyStatus=document.querySelector('#copy-status'),fallback=document.querySelector('#copy-fallback');let requestText='',exportUrl='';
function clearExport(){if(exportUrl){URL.revokeObjectURL(exportUrl);exportUrl='';}exportLink.removeAttribute('href');copyStatus.hidden=true;fallback.hidden=true;fallback.value='';requestText='';}
document.querySelectorAll('.request').forEach(el=>el.addEventListener('click',()=>{form.reset();success.hidden=true;clearExport();document.querySelector('#intent').value=el.dataset.intent||'School quote';dialog.showModal()}));
document.querySelector('.close').addEventListener('click',()=>dialog.close());document.querySelector('#done').addEventListener('click',()=>dialog.close());
form.addEventListener('input',e=>{if(!e.target.closest('#request-success')){success.hidden=true;clearExport();}});
form.addEventListener('submit',e=>{
 e.preventDefault();const data=new FormData(form);const summary=document.querySelector('#quote-summary');summary.replaceChildren();
 const fields=[['Request',data.get('intent')],['School',data.get('school').trim()],['Director',data.get('name').trim()],['School email',data.get('email').trim()],['Estimated annual license','$299 per school'],['Notes',data.get('questions').trim()||'None']];
 fields.forEach(([key,val])=>{const row=document.createElement('p'),b=document.createElement('b');b.textContent=key+': ';row.append(b,document.createTextNode(val));summary.append(row)});
 requestText='RANK & FILE — SCHOOL PURCHASING REQUEST\n\n'+fields.map(([key,val])=>key+': '+val).join('\n')+'\n\nProposed annual price; not an invoice or official quotation. Submit to Rank & File once its purchasing process is available.\n';
 if(exportUrl)URL.revokeObjectURL(exportUrl);exportUrl=URL.createObjectURL(new Blob([requestText],{type:'text/plain;charset=utf-8'}));exportLink.href=exportUrl;copyStatus.hidden=true;fallback.hidden=true;success.hidden=false;success.scrollIntoView({block:'nearest',behavior:'instant'});document.querySelector('#download-request').focus();
});
document.querySelector('#copy-request').addEventListener('click',async()=>{
 if(!requestText)return;
 try{await navigator.clipboard.writeText(requestText);copyStatus.textContent='Request copied.';copyStatus.hidden=false;}
 catch{fallback.value=requestText;fallback.hidden=false;fallback.focus();fallback.select();copyStatus.textContent='Select and copy the request text below.';copyStatus.hidden=false;}
});
dialog.addEventListener('close',()=>{form.reset();success.hidden=true;clearExport()});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
const screenTabs=[...document.querySelectorAll('[data-screen]')],screenPanels=[...document.querySelectorAll('[data-panel]')],screenCaption=document.querySelector('#screen-caption');
screenTabs.forEach(button=>button.addEventListener('click',()=>{screenTabs.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));screenPanels.forEach(p=>p.hidden=p.dataset.panel!==button.dataset.screen);screenCaption.textContent=button.dataset.screen==='editor'?'Actual drill editor · 3D and chart views':'Actual app screenshot · 3D stadium renderer'}));
const guideTabs=[...document.querySelectorAll('[data-guide]')];guideTabs.forEach(button=>button.addEventListener('click',()=>{guideTabs.forEach(b=>{b.setAttribute('aria-pressed',String(b===button));b.querySelector('span').textContent=b===button?'−':'+'});document.querySelectorAll('[data-guide-panel]').forEach(p=>p.hidden=p.dataset.guidePanel!==button.dataset.guide);}));
guideTabs[0].querySelector('span').textContent='−';
document.querySelectorAll('#print-sample,#print-guide').forEach(el=>el.addEventListener('click',()=>window.print()));
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{const id=link.getAttribute('href').slice(1);e.preventDefault();if(id==='top'||!id)window.scrollTo({top:0,behavior:'instant'});else{const target=document.getElementById(id);if(target)target.scrollIntoView({behavior:'instant',block:'start'});}}));
