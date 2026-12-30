import { API_ORIGIN } from './community-config.js';
export const API = API_ORIGIN.replace(/\/$/,'');
export function el(tag, className='', text='') { const node=document.createElement(tag); node.className=className; if(text) node.textContent=text; return node; }
export function empty(title, detail, icon='✦') { const box=el('div','hub-empty');box.append(el('span','empty-symbol',icon),el('h3','',title),el('p','',detail));return box; }
export async function request(path, { method='GET', body, csrf }={}) {
  if (!API) throw new Error('Tilkoblingen er ikke klar endnu.');
  const response=await fetch(`${API}/api${path}`,{method,credentials:'include',headers:{...(body?{'Content-Type':'application/json'}:{}),...(csrf?{'X-CSRF-Token':csrf}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000),cache:'no-store'});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error || 'Kunne ikke hente data. Prøv igen om lidt.');
  return data;
}
export const number=value=>new Intl.NumberFormat('da-DK').format(value);
