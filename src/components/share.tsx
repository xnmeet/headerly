import {useEffect,useState} from 'react';
import {Share2,Copy,Check,ArrowUpRight,Loader2} from 'lucide-react';
import {Button} from './ui/button';
import {IconButton} from './icon-button';
import {Textarea} from './ui/textarea';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from './ui/dialog';
import {TooltipProvider} from './ui/tooltip';
import {store} from '@/lib/store';
import {t,errorText,initLocale,useLocale} from '@/lib/i18n';
import {type Profile,filterLabels} from '@/lib/model';
import {Wordmark,SectionTitle} from './brand';

export function ShareButton(){
  const [open,setOpen]=useState(false),[link,setLink]=useState(''),[error,setError]=useState(''),[copied,setCopied]=useState(false),[busy,setBusy]=useState(false);
  const share=async()=>{setOpen(true);setBusy(true);setError('');setLink('');setCopied(false);try{setLink((await store.share()).link)}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
  return <><IconButton tip="Share page & headers" variant="ghost" size="icon-xs" aria-label={t('Share page & headers')} className="text-muted-foreground" onClick={()=>void share()}><Share2 className="size-3.5"/></IconButton>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-[440px] gap-3 p-4"><DialogHeader className="text-left"><DialogTitle className="text-sm">{t('Share page & headers')}</DialogTitle><DialogDescription className="text-xs">{t('Sensitive headers and cookies are excluded. Check the URL and remaining values before sharing.')}</DialogDescription></DialogHeader>
      {busy?<Loader2 className="size-4 animate-spin"/>:error?<p role="alert" className="text-xs text-destructive">{errorText(error)}</p>:<><Textarea aria-label={t('Share link')} value={link} readOnly onFocus={e=>e.target.select()} className="h-24 resize-none font-mono text-[10px] break-all"/><p className="text-[11px] text-muted-foreground">{t('Recipients need a version of Headerly that supports sharing. Links are not encrypted.')}</p><div className="flex justify-end"><Button size="sm" onClick={async()=>{try{await navigator.clipboard.writeText(link);setCopied(true)}catch{setError('Could not copy. Select the link and copy it manually.')}}}>{copied?<Check/>:<Copy/>}{t(copied?'Copied':'Copy link')}</Button></div></>}
    </DialogContent></Dialog></>;
}

type Shared={url:string;profile:Profile;omitted:number};
export function SharePreview({token}:{token:string}){
  useLocale();const [data,setData]=useState<Shared|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const send=(action:string)=>chrome.runtime.sendMessage({type:'headerly:share-'+action,token});
  useEffect(()=>{void(async()=>{await initLocale();try{const reply=await send('preview');if(!reply.ok||reply.error)throw Error(reply.error);setData(reply.data)}catch(e){setError((e as Error).message)}})()},[token]);
  const accept=async()=>{setBusy(true);setError('');try{const reply=await send('accept');if(!reply.ok)throw Error(reply.error)}catch(e){setError((e as Error).message);setBusy(false)}};
  return <TooltipProvider><main className="share-preview">
    <header className="mb-4"><Wordmark/></header>
    <section className="rounded-[22px] border bg-card p-5">
      <h1 className="mb-4 text-lg font-semibold">{t('Shared configuration')}</h1>
      {data?<><div className="mb-4 rounded-xl bg-secondary p-3"><p className="mb-1 text-xs font-medium">{data.profile.name}</p><p className="break-all font-mono text-xs leading-relaxed" data-testid="share-target">{data.url}</p></div>
        {(['request','response'] as const).map(section=>data.profile[section].length>0&&<section key={section} className="mb-4"><h2 className="mb-2 text-xs font-medium text-muted-foreground"><SectionTitle text={section==='request'?'Request':'Response'}/></h2><div className="overflow-hidden rounded-xl border">{data.profile[section].map(row=><div key={row.id} className="share-header-row"><span className="break-all font-mono">{row.name}</span><span className="break-all font-mono">{row.op==='remove'?t('Remove'):row.value||'""'}</span><span className="text-muted-foreground">{t(row.op==='append'?'Append':row.op==='remove'?'Remove':'Set')}</span></div>)}</div></section>)}
        {data.profile.query?.length>0&&<section className="mb-4"><h2 className="mb-2"><SectionTitle text="Query"/></h2>{data.profile.query.map(r=><p key={r.id} className="break-all font-mono text-xs">{r.name}: {r.op==='remove'?t('Remove'):r.value}</p>)}</section>}
        {data.profile.redirects?.length>0&&<section className="mb-4"><h2 className="mb-2"><SectionTitle text="Redirect"/></h2>{data.profile.redirects.map(r=><p key={r.id} className="break-all font-mono text-xs">{t(r.mode==='text'?'Text':r.mode==='regex'?'Regex':'Exact')}: {r.from} → {r.to}</p>)}</section>}
        {data.profile.filters.length>0&&<section className="mb-4"><h2 className="mb-2 text-xs text-muted-foreground"><SectionTitle text="Filters"/></h2>{data.profile.filters.map(f=><p key={f.id} className="mb-1 break-all text-xs"><span className="mr-2 text-muted-foreground">{t(filterLabels[f.type])}</span>{f.value}</p>)}</section>}
        <p className="text-xs leading-relaxed text-muted-foreground">{t('Switches to a new profile, enabled only for this tab. Your existing profiles are kept.')}</p>
      </>:!error&&<Loader2 className="size-4 animate-spin"/>}
      {error&&<p role="alert" className="mt-3 break-words text-xs text-destructive">{errorText(error)}</p>}
      <footer className="mt-5 flex justify-end gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={()=>void send('cancel').then((reply:{ok:boolean;error:string})=>{if(!reply.ok)setError(reply.error)}).catch((e:Error)=>setError(e.message))}>{t('Cancel')}</Button>{data&&<Button size="sm" disabled={busy} onClick={()=>void accept()}>{busy?<Loader2 className="animate-spin"/>:<ArrowUpRight/>}{t('Enable & open')}</Button>}</footer>
    </section>
  </main></TooltipProvider>;
}
