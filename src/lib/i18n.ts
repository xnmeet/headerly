import {useSyncExternalStore} from 'react';
import '../../outputs/extension/i18n.js';

export type Locale='en'|'zh';
export type LanguagePreference=Locale|'auto';
declare global {var HeaderlyI18n:{KEY:string;detect:(value:string)=>Locale;translate:(text:string,locale:Locale)=>string;errorMessage:(text:string,locale:Locale)=>string}}
const I=globalThis.HeaderlyI18n;
const installed=location.protocol==='chrome-extension:'&&!!globalThis.chrome?.runtime?.id;
let preference:LanguagePreference='auto',initialized:Promise<void>|undefined;
const browserLocale=()=>I.detect(installed?chrome.i18n.getUILanguage():navigator.language);
const valid=(value:unknown):LanguagePreference=>value==='zh'||value==='en'?value:'auto';
const listeners=new Set<()=>void>();
const locale=()=>preference==='auto'?browserLocale():preference;
function changed(){document.documentElement.lang=locale()==='zh'?'zh-CN':'en';listeners.forEach(fn=>fn())}
const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>listeners.delete(fn)};
export const useLocale=()=>useSyncExternalStore(subscribe,locale);
export const useLanguagePreference=()=>useSyncExternalStore(subscribe,()=>preference);
export const t=(text:string)=>I.translate(text,locale());
export const errorText=(text:string)=>I.errorMessage(text,locale());
export function initLocale(){
  return initialized??=(async()=>{
    try{preference=valid(installed?(await chrome.storage.local.get(I.KEY))[I.KEY]:localStorage.getItem(I.KEY))}catch{preference='auto'}
    changed();
    if(installed)chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:unknown}>,area:string)=>{if(area==='local'&&changes[I.KEY]){preference=valid(changes[I.KEY].newValue);changed()}});
    else window.addEventListener('storage',e=>{if(e.key===I.KEY){preference=valid(e.newValue);changed()}});
  })();
}
export async function setLanguage(value:LanguagePreference){
  try{if(installed)await chrome.storage.local.set({[I.KEY]:value});else localStorage.setItem(I.KEY,value)}catch{throw Error('Could not save language preference.')}
  preference=value;changed();
}
