import {useSyncExternalStore} from 'react';

export type Theme='dark'|'light';
const KEY='headerly.theme';
const installed=location.protocol==='chrome-extension:'&&!!globalThis.chrome?.runtime?.id;
const valid=(value:unknown):Theme=>value==='light'?'light':'dark';
let theme:Theme='dark';
const listeners=new Set<()=>void>();
function changed(){document.documentElement.dataset.theme=theme;listeners.forEach(fn=>fn())}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>listeners.delete(fn)};
export const useTheme=()=>useSyncExternalStore(subscribe,()=>theme);
export async function initTheme(){
  try{theme=valid(installed?(await chrome.storage.local.get(KEY))[KEY]:localStorage.getItem(KEY))}catch{theme='dark'}
  changed();
  if(installed)chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:unknown}>,area:string)=>{if(area==='local'&&changes[KEY]){theme=valid(changes[KEY].newValue);changed()}});
  else window.addEventListener('storage',e=>{if(e.key===KEY){theme=valid(e.newValue);changed()}});
}
export async function setTheme(value:Theme){
  try{if(installed)await chrome.storage.local.set({[KEY]:value});else localStorage.setItem(KEY,value)}catch{throw Error('Could not save theme preference.')}
  theme=value;changed();
}
