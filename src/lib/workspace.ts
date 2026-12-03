import {installed} from './model';
import {store} from './store';

export const isWorkspace=new URLSearchParams(location.search).get('view')==='workspace';

export async function openWorkspace(){
  await store.flush();
  const url=new URL(installed?chrome.runtime.getURL('popup.html'):location.href);
  url.searchParams.set('view','workspace');
  if(installed){
    // Capture the page before activating the workbench tab. Scope and sharing
    // must never start targeting the extension page itself.
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(tab&&/^https?:/.test(tab.url||''))url.searchParams.set('sourceTab',String(tab.id));
    await chrome.tabs.create({url:url.href});
    if(!location.pathname.endsWith('/overlay.html'))window.close();
  }else{
    url.searchParams.delete('stage');
    window.open(url.href,'_blank');
  }
}

export async function returnToPage(){
  await store.flush();
  if(installed){
    const tab=await store.currentPage();
    await chrome.tabs.update(tab.id,{active:true});
    const own=await chrome.tabs.getCurrent();
    if(own)await chrome.tabs.remove(own.id);
  }else{
    const url=new URL(location.href);url.searchParams.delete('view');location.assign(url.href);
  }
}
