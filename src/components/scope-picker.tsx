import {useEffect,useState} from 'react';
import {AppWindow,PanelsTopLeft,ChevronDown,LoaderCircle} from 'lucide-react';
import {t,errorText} from '@/lib/i18n';
import {installed,type Profile,type TabScope} from '@/lib/model';
import {store} from '@/lib/store';
import {Button} from './ui/button';
import {Input} from './ui/input';
import {Checkbox} from './ui/checkbox';
import {TabIcon} from './tab-icon';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from './ui/dialog';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuRadioGroup,DropdownMenuRadioItem} from './ui/dropdown-menu';
type Options={tabs:{id:number;windowId:number;title:string;url:string;favIconUrl?:string}[];groups:{id:number;title:string;windowId:number}[];groupPermission:boolean};
type ScopeRow={id:number;title:string;detail:string;favIconUrl?:string;url?:string};
const hasGroupIcon=(title:string)=>/(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]\uFE0F?\u20E3)/u.test(title);
const empty=():TabScope=>({mode:'selected',tabs:[],groups:[],windows:[]});
export function ScopePicker({p,perform}:{p:Profile;perform:(fn:()=>unknown)=>void}){
  const [open,setOpen]=useState(false),[section,setSection]=useState<'tabs'|'groups'|'windows'>('tabs'),[query,setQuery]=useState(''),[draft,setDraft]=useState<TabScope>(empty),[options,setOptions]=useState<Options>({tabs:[],groups:[],groupPermission:false}),[error,setError]=useState(''),[loading,setLoading]=useState(false),[requesting,setRequesting]=useState(false),[boundTab,setBoundTab]=useState<{host:string;url:string;favIconUrl?:string}>();
  const load=async()=>{setLoading(true);setError('');try{if(installed){const reply=await chrome.runtime.sendMessage({type:'headerly:scope-options'});if(!reply.ok)throw Error(reply.error);setOptions(reply)}else setOptions({tabs:[{id:0,windowId:0,title:'Example',url:'https://example.com/'}],groups:[],groupPermission:false});}catch(e){setError((e as Error).message)}finally{setLoading(false)}};
  useEffect(()=>{let live=true;setBoundTab(undefined);if(p.tabOnly&&p.tabId!==null&&installed)chrome.tabs.get(p.tabId).then((tab:{url?:string;favIconUrl?:string})=>{if(live&&tab.url)setBoundTab({host:new URL(tab.url).hostname,url:tab.url,favIconUrl:tab.favIconUrl})}).catch(()=>{});return()=>{live=false}},[p.id,p.tabOnly,p.tabId]);
  const authorize=async()=>{
    setRequesting(true);setError('');
    try{
      // Keep the permission request in the click gesture, before any await.
      if(installed&&await chrome.permissions.request({permissions:['tabGroups']}))await load();
      else setError('Tab group access was not granted.');
    }catch(e){setError((e as Error).message)}finally{setRequesting(false)}
  };
  const choose=()=>{setDraft(p.tabScope&&!p.tabScope.expired?structuredClone(p.tabScope):empty());setQuery('');setOpen(true);void load()};
  const mode=p.tabScope?'selected':p.tabOnly?'current':'all';
  const label=p.tabScope?(p.tabScope.expired?'Selection expired':'Selected scope'):p.tabOnly?'Current tab only':'All tabs';
  const permissionNeeded=section==='groups'&&!options.groupPermission;
  const rows:ScopeRow[]=section==='tabs'?options.tabs.map(v=>({id:v.id,title:v.title,detail:new URL(v.url).hostname,url:v.url,favIconUrl:v.favIconUrl})):section==='groups'?options.groups.map(v=>({id:v.id,title:v.title,detail:t('Window')+' '+v.windowId})):[...new Set(options.tabs.map(v=>v.windowId))].map(id=>({id,title:t('Window')+' '+id,detail:''}));
  const filtered=rows.filter(r=>(r.title+' '+r.detail).toLowerCase().includes(query.toLowerCase()));
  const shown=new Set(rows.map(r=>r.id)),missing=draft[section].filter(id=>!shown.has(id));
  return <><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="xs" aria-label={t('Tab scope')} className="max-w-64 text-[11px] font-normal">{mode==='all'?<PanelsTopLeft/>:mode==='current'?<TabIcon pageUrl={boundTab?.url} src={boundTab?.favIconUrl}/>:<AppWindow/>}<span id="profile-summary" className="truncate">{t(label)}</span><ChevronDown/></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="scope-menu w-72"><DropdownMenuRadioGroup value={mode} onValueChange={value=>{if(value===mode)return;if(value==='selected')choose();else if(value!==mode)perform(()=>value==='current'?store.toggleTab():store.change((_s,p)=>{p.tabOnly=false;p.tabId=null;delete p.tabScope}))}}>
      <DropdownMenuRadioItem value="all"><div><div>{t('All tabs')}</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t('Apply to requests matching Filters in every tab.')}</p></div></DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="current"><div><div>{t('Current tab only')}</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t('Apply to matching requests in this tab. Stays bound when you switch tabs.')}</p>{boundTab&&<p className="mt-1 flex items-center gap-1.5 font-mono text-[10px]"><TabIcon pageUrl={boundTab.url} src={boundTab.favIconUrl}/><span className="truncate">{boundTab.host}</span></p>}</div></DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="selected" onSelect={()=>{if(mode==='selected')choose()}}><div><div>{t('Selected tabs…')}</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{t('Choose tabs, tab groups or windows. Filters still apply.')}</p></div></DropdownMenuRadioItem>
    </DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="scope-dialog"><DialogHeader><DialogTitle className="text-sm">{t('Select scope')}</DialogTitle><DialogDescription className="text-xs">{t('Selections are combined. No selection means no requests are changed.')}</DialogDescription></DialogHeader>
      <div className="flex gap-1" role="group" aria-label={t('Scope type')}>{(['tabs','groups','windows'] as const).map(key=><Button key={key} variant={section===key?'secondary':'ghost'} size="sm" aria-pressed={section===key} onClick={()=>{setSection(key);setQuery('');setError('')}}>{t(key==='tabs'?'Tabs':key==='groups'?'Tab groups':'Windows')}</Button>)}</div>
      {!loading&&!permissionNeeded&&<Input aria-label={t('Search scope')} placeholder={t('Search')} value={query} onChange={e=>setQuery(e.target.value)}/>}
      <div className="scope-options">{loading?<p role="status" className="p-2 text-xs text-muted-foreground">{t('Loading…')}</p>:permissionNeeded?
        <div className="flex flex-col items-center gap-3 rounded-xl bg-secondary/50 px-5 py-5 text-center">
          <p className="text-xs leading-5 text-muted-foreground">{t('Allow Headerly to read tab groups so you can choose where these rules apply.')}</p>
          <Button size="sm" onClick={()=>void authorize()} disabled={requesting}>{requesting&&<LoaderCircle aria-hidden="true" className="size-4 animate-spin"/>}{t(requesting?'Waiting for permission…':'Allow tab groups')}</Button>
        </div>:<>
        {filtered.map(r=><label key={r.id} className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"><Checkbox aria-label={r.title} checked={draft[section].includes(r.id)} onCheckedChange={checked=>setDraft(v=>({...v,[section]:checked?[...v[section],r.id]:v[section].filter(id=>id!==r.id)}))}/>{section==='tabs'?<TabIcon pageUrl={r.url} src={r.favIconUrl}/>:section==='groups'?(hasGroupIcon(r.title)?null:<PanelsTopLeft aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/>):<AppWindow aria-hidden="true" className="size-4 shrink-0 text-muted-foreground"/>}<span className="min-w-0 flex-1 truncate text-xs">{r.title}</span><span className="max-w-28 truncate text-[10px] text-muted-foreground">{r.detail}</span></label>)}
        {missing.map(id=><label key={id} className="flex items-center gap-2 p-2 text-xs text-muted-foreground"><Checkbox checked onCheckedChange={()=>setDraft(v=>({...v,[section]:v[section].filter(n=>n!==id)}))}/>{section==='tabs'?<TabIcon/>:<AppWindow aria-hidden="true" className="size-4 shrink-0"/>}{t('Unavailable')} · {id}</label>)}
        {!filtered.length&&<p className="p-2 text-xs text-muted-foreground">{t(query?'No matching results':section==='groups'?'No tab groups':'No open pages')}</p>}
      </>}</div>
      {error&&<p role="alert" className="text-xs text-destructive">{errorText(error)}</p>}
      <DialogFooter className="flex-row justify-end"><Button variant="outline" size="sm" onClick={()=>setOpen(false)}>{t('Cancel')}</Button><Button size="sm" disabled={loading||requesting||permissionNeeded||!!error} onClick={()=>{perform(()=>store.change((_s,p)=>{p.tabOnly=false;p.tabId=null;p.tabScope={...draft,expired:false}}));setOpen(false)}}>{t('Apply')}</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}
