import { APPLICATION_ROLES, COMMON_QUESTIONS, FINAL_QUESTIONS, roleFromHash, publicFormUrl } from './application-data.js';
import { APPLICATION_FORMS } from './applications-config.js';
const tabs=[...document.querySelectorAll('[data-role]')],panel=document.querySelector('#application-panel'),area=document.querySelector('#application-form-area');
function el(tag,cls='',text=''){const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;}
function render(){
 const key=roleFromHash(location.hash),role=APPLICATION_ROLES[key];
 panel.style.setProperty('--role-color',role.color);panel.setAttribute('aria-labelledby',`tab-${key}`);
 tabs.forEach(tab=>{const active=tab.dataset.role===key;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
 document.querySelector('#application-title').textContent=role.label;
 document.querySelector('#application-description').textContent=role.description;
 document.querySelector('#application-focus').replaceChildren(...role.focus.map(text=>el('li','',text)));
 document.querySelector('#application-requirements').replaceChildren(...role.requirements.map(text=>el('li','',text)));
 area.replaceChildren();const url=publicFormUrl(APPLICATION_FORMS[key]);
 if(url){
  const top=el('div','form-topline');top.append(el('span','form-provider','GOOGLE FORMS'));const link=el('a','text-link','Åbn i et nyt vindue ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';top.append(link);area.append(top);
  const iframe=el('iframe','google-application');const embed=new URL(url);embed.searchParams.set('embedded','true');iframe.src=embed.href;iframe.title=role.label;iframe.loading='lazy';iframe.referrerPolicy='strict-origin-when-cross-origin';area.append(iframe);
  const note=el('p','form-delivery-note','Du udfylder ansøgningen hos Google. Når du sender, bliver den gemt i formularen og sendt videre til AuraMCs ansøgningsmail.');area.append(note);return;
 }
 const pending=el('div','application-pending');pending.append(el('span','pending-label','FORMULAREN ER PÅ VEJ'),el('h3','','Ansøgninger åbner snart.'),el('p','','Vi er ved at gøre formularen klar. Du kan se spørgsmålene herunder. Der kan ikke sendes en ansøgning herfra endnu.'));
 const details=el('details','question-preview'),summary=el('summary','','Se spørgsmålene'),list=el('ol');
 for(const q of [...COMMON_QUESTIONS,...role.questions,...FINAL_QUESTIONS]){const li=el('li'),title=el('strong','',q.title);li.append(title);if(q.help)li.append(el('span','',q.help));if(q.choices)q.choices.forEach(choice=>li.append(el('span','question-choice',`□ ${choice}`)));list.append(li);}
 details.append(summary,list);pending.append(details);area.append(pending);
}
tabs.forEach((tab,index)=>{
 tab.addEventListener('click',()=>{history.replaceState(null,'',`#${tab.dataset.role}`);render();});
 tab.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();tabs[next].click();tabs[next].focus();});
});
addEventListener('hashchange',render);render();
