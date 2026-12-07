import {useState} from 'react';
import {Globe2} from 'lucide-react';

/** Prefer Chrome's favicon cache, including when an older worker omits favIconUrl. */
export function TabIcon({src,pageUrl}:{src?:string;pageUrl?:string}){
  const [failed,setFailed]=useState<string[]>([]);
  let cached:string|undefined;
  if(pageUrl&&/^https?:\/\//i.test(pageUrl)&&typeof chrome!=='undefined'&&chrome.runtime?.id&&chrome.runtime.getManifest().permissions?.includes('favicon')){
    const url=new URL(chrome.runtime.getURL('/_favicon/'));
    url.searchParams.set('pageUrl',pageUrl);
    url.searchParams.set('size','32');
    cached=url.href;
  }
  const direct=src&&/^(https?:\/\/|data:image\/)/i.test(src)?src:undefined;
  const selected=[cached,direct].find(url=>url&&!failed.includes(url));
  return selected
    ?<img src={selected} alt="" aria-hidden="true" className="size-4 shrink-0 object-contain" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(previous=>[...previous,selected])}/>
    :<Globe2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/>;
}
