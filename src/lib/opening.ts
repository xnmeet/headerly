import {useSyncExternalStore} from 'react';
import {installed} from './model';
import {store} from './store';
export type OpeningMode='popup'|'overlay';
export const isOverlay=location.pathname.endsWith('/overlay.html');
const KEY='headerly.openMode';
let mode:OpeningMode='overlay';
const listeners=new Set<()=>void>();
const emit=()=>listeners.forEach(fn=>fn());
export const useOpeningMode=()=>useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn)},()=>mode);
export async function initOpening(){
  if(installed){
    if(isOverlay){
      const reply=await chrome.runtime.sendMessage({type:'headerly:overlay-init'});if(!reply?.ok)throw Error(reply?.error||'This panel has expired. Reopen Headerly.');
      chrome.runtime.onMessage.addListener((message:{type:string},sender:{id:string},respond:(result:{ok:boolean})=>void)=>{
        if(sender.id!==chrome.runtime.id||message.type!=='headerly:overlay-before-close')return;
        store.flush().then(()=>respond({ok:true}),()=>respond({ok:false}));return true;
      });
    }
    const reply=await chrome.runtime.sendMessage({type:'headerly:opening-get'});
    mode=reply?.mode==='popup'?'popup':'overlay';
    chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:unknown}>,area:string)=>{if(area==='local'&&changes[KEY]){mode=changes[KEY].newValue==='popup'?'popup':'overlay';emit()}});
  }else mode=localStorage.getItem(KEY)==='popup'?'popup':'overlay';
  emit();
}
export async function setOpeningMode(value:OpeningMode){
  await store.flush();
  if(installed){const reply=await chrome.runtime.sendMessage({type:'headerly:opening-set',mode:value});if(!reply?.ok)throw Error(reply?.error||'Could not save opening mode.')}else localStorage.setItem(KEY,value);
  mode=value;emit();
}
export async function closeOverlay(){await store.flush();await chrome.runtime.sendMessage({type:'headerly:overlay-close'})}
