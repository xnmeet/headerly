import {useEffect,useState} from 'react';
import {AppWindow,PanelsTopLeft,ChevronDown} from 'lucide-react';
import {t,errorText} from '@/lib/i18n';
import {installed,type Profile,type TabScope} from '@/lib/model';
import {store} from '@/lib/store';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Checkbox} from './ui/checkbox';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from './ui/dialog';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuRadioGroup,DropdownMenuRadioItem} from './ui/dropdown-menu';
type Options={tabs:{id:number;windowId:number;title:string;url:string}[];groups:{id:number;title:string;windowId:number}[];groupPermission:boolean};
const empty=():TabScope=>({mode:'selected',tabs:[],groups:[],windows:[]});
export function ScopePicker({p,perform}:{p:Profile;perform:(fn:()=>unknown)=>void}){
  const [open,setOpen]=useState(false),[section,setSection]=useState<'tabs'|'groups'|'windows'>('tabs'),[query,setQuery]=useState(''),[draft,setDraft]=useState<TabScope>(empty),[options,setOptions]=useState<Options>({tabs:[],groups:[],groupPermission:false}),[error,setError]=useState(''),[loading,setLoading]=useState(false),[boundHost,setBoundHost]=useState('');
  const load=async()=>{setLoading(true);setError('');try{if(installed){const reply=await chrome.runtime.sendMessage({type:'headerly:scope-options'});if(!reply.ok)throw Error(reply.error);setOptions(reply)}else setOptions({tabs:[{id:0,windowId:0,title:'Example',url:'https://example.com/'}],groups:[],groupPermission:false});}catch(e){setError((e as Error).message)}finally{setLoading(false)}};
  useEffect(()=>{let live=true;setBoundHost('');if(p.tabOnly&&p.tabId!==null&&installed)chrome.tabs.get(p.tabId).then((tab:{url?:string})=>{if(live&&tab.url)setBoundHost(new URL(tab.url).hostname)}).catch(()=>{});return()=>{live=false}},[p.id,p.tabOnly,p.tabId]);
  const choose=()=>{setDraft(p.tabScope&&!p.tabScope.expired?structuredClone(p.tabScope):empty());setQuery('');setOpen(true);void load()};
  const mode=p.tabScope?'selected':p.tabOnly?'current':'all';
  const label=p.tabScope?(p.tabScope.expired?'Selection expired':'Selected scope'):p.tabOnly?'Current tab only':'All tabs';
  const rows=section==='tabs'?options.tabs.map(v=>({id:v.id,title:v.title,detail:new URL(v.url).hostname})):section==='groups'?options.groups.map(v=>({id:v.id,title:v.title,detail:t('Window')+' '+v.windowId})):[...new Set(options.tabs.map(v=>v.windowId))].map(id=>({id,title:t('Window')+' '+id,detail:''}));
  const shown=new Set(rows.map(r=>r.id)),missing=draft[section].filter(id=>!shown.has(id));
  return <><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="xs" aria-label={t('Tab scope')} className="max-w-64 text-[11px] font-normal">{mode==='all'?<PanelsTopLeft/>:<AppWindow/>}<span id="profile-summary" className="truncate">{t(label)}</span><ChevronDown/></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="scope-menu w-72"><DropdownMenuRadioGroup value={mode} onValueChange={value=>{if(value===mode)return;if(value==='selected')choose();else if(value!==mode)perform(()=>value==='current'?store.toggleTab():store.change((_s,p)=>{p.tabOnly=false;p.tabId=null;delete p.tabScope}))}}>
      <DropdownMenuRadioItem value="all"><div><div>{t('All tabs')}</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t('Apply to requests matching Filters in every tab.')}</p></div></DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="current"><div><div>{t('Current tab only')}</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t('Apply to matching requests in this tab. Stays bound when you switch tabs.')}</p>{boundHost&&<p className="mt-1 truncate font-mono text-[10px]">{boundHost}</p>}</div></DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="selected" onSelect={()=>{if(mode==='selected')choose()}}><div><div>{t('Selected tabs…')}</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t('Choose tabs, tab groups or windows. Filters still apply.')}</p></div></DropdownMenuRadioItem>
    </DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="scope-dialog"><DialogHeader><DialogTitle className="text-sm">{t('Select scope')}</DialogTitle><DialogDescription className="text-xs">{t('Selections are combined. No selection means no requests are changed.')}</DialogDescription></DialogHeader>
      <div className="flex gap-1" role="group" aria-label={t('Scope type')}>{(['tabs','groups','windows'] as const).map(key=><Button key={key} variant={section===key?'secondary':'ghost'} size="sm" aria-pressed={section===key} onClick={()=>{setSection(key);setQuery('');setError('')}}>{t(key==='tabs'?'Tabs':key==='groups'?'Tab groups':'Windows')}</Button>)}</div>
      <Input aria-label={t('Search scope')} placeholder={t('Search')} value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="scope-options">{loading?<p className="p-2 text-xs text-muted-foreground">{t('Loading…')}</p>:<>
        {section==='groups'&&!options.groupPermission&&<Button variant="outline" size="sm" onClick={async()=>{try{if(installed&&await chrome.permissions.request({permissions:['tabGroups']}))await load();else setError('Tab group access was not granted.')}catch(e){setError((e as Error).message)}}}>{t('Allow tab groups')}</Button>}
        {rows.filter(r=>(r.title+' '+r.detail).toLowerCase().includes(query.toLowerCase())).map(r=><label key={r.id} className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"><Checkbox aria-label={r.title} checked={draft[section].includes(r.id)} onCheckedChange={checked=>setDraft(v=>({...v,[section]:checked?[...v[section],r.id]:v[section].filter(id=>id!==r.id)}))}/><span className="min-w-0 flex-1 truncate text-xs">{r.title}</span><span className="max-w-28 truncate text-[10px] text-muted-foreground">{r.detail}</span></label>)}
        {missing.map(id=><label key={id} className="flex items-center gap-2 p-2 text-xs text-muted-foreground"><Checkbox checked onCheckedChange={()=>setDraft(v=>({...v,[section]:v[section].filter(n=>n!==id)}))}/>{t('Unavailable')} · {id}</label>)}
        {!rows.length&&section!=='groups'&&<p className="p-2 text-xs text-muted-foreground">{t('No open pages')}</p>}
      </>}</div>
      {error&&<p role="alert" className="text-xs text-destructive">{errorText(error)}</p>}
      <DialogFooter className="flex-row justify-end"><Button variant="outline" size="sm" onClick={()=>setOpen(false)}>{t('Cancel')}</Button><Button size="sm" disabled={loading||!!error} onClick={()=>{perform(()=>store.change((_s,p)=>{p.tabOnly=false;p.tabId=null;p.tabScope={...draft,expired:false}}));setOpen(false)}}>{t('Apply')}</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}
