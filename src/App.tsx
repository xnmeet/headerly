import {t,errorText,useLocale,useLanguagePreference,setLanguage} from '@/lib/i18n';
import {useTheme,setTheme,type Theme} from '@/lib/theme';
import {useEffect,useState,useRef,type ReactNode,type FocusEvent,type KeyboardEvent} from 'react';
import {Plus,MoreHorizontal,ChevronDown,Globe2,PanelTop,Eye,EyeOff,Trash2,ArrowLeft,Copy,Pencil,Download,Upload,HelpCircle,RotateCcw,Loader2,X} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {IconButton} from '@/components/icon-button';
import {Input} from '@/components/ui/input';
import {HeaderNameInput} from '@/components/header-name-input';
import {ProfileRail} from '@/components/profile-rail';
import {Checkbox} from '@/components/ui/checkbox';
import {Switch} from '@/components/ui/switch';
import {Badge} from '@/components/ui/badge';
import {Textarea} from '@/components/ui/textarea';
import {TooltipProvider} from '@/components/ui/tooltip';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator,DropdownMenuSub,DropdownMenuSubTrigger,DropdownMenuSubContent,DropdownMenuRadioGroup,DropdownMenuRadioItem} from '@/components/ui/dropdown-menu';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from '@/components/ui/dialog';
import {Toaster} from '@/components/ui/sonner';
import {C,current,installed,filterLabels,resourceLabels,type Profile,type HeaderRow,type Section,type FilterType,type Operation} from '@/lib/model';
import {store,useStore} from '@/lib/store';
import {cn} from '@/lib/utils';

const glyphs:Record<string,string[]>={H:['10001','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],Y:['10001','10001','01010','00100','00100','00100','00100']};
function Wordmark(){return <svg className="wordmark" viewBox="0 0 190 28" fill="currentColor" role="img" aria-label={t("Headerly")}>{[...'HEADERLY'].flatMap((l,i)=>glyphs[l].flatMap((line,y)=>[...line].flatMap((v,x)=>v==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r={1.2}/>]:[])))}</svg>}
const sectionGlyphs:Record<string,string[]>={...glyphs,
  F:['11111','10000','10000','11110','10000','10000','10000'],
  C:['01111','10000','10000','10000','10000','10000','01111'],
  K:['10001','10010','10100','11000','10100','10010','10001'],
  I:['11111','00100','00100','00100','00100','00100','11111'],
  Q:['01110','10001','10001','10001','10101','10010','01101'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  S:['01111','10000','10000','01110','00001','00001','11110'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  P:['11110','10001','10001','11110','10000','10000','10000'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  N:['10001','11001','11001','10101','10011','10011','10001'],
};
function SectionTitle({text}:{text:'Request'|'Response'|'Cookie'|'Filters'}){
  const localized=t(text);
  if(/[^\x00-\x7f]/.test(localized))return <span data-text-title={text} className="font-sans text-xs font-medium leading-5">{localized}</span>;
  const letters=[...text.toUpperCase()],width=letters.length*24-4;
  return <span className="inline-flex items-center"><span className="sr-only">{text}</span><svg aria-hidden="true" data-dot-title={text} width={width*12/28} height={12} viewBox={`0 0 ${width} 28`} fill="currentColor" className="shrink-0">{letters.flatMap((letter,i)=>sectionGlyphs[letter].flatMap((line,y)=>[...line].flatMap((dot,x)=>dot==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r={1.35}/>]:[])))}</svg></span>;
}
function LocalizedMessage({message,error=false}:{message:string;error?:boolean}){useLocale();return <>{error?errorText(message):t(message)}</>}
function notify(message:string,error=false){return error?toast.error(<LocalizedMessage message={message} error/>):toast(<LocalizedMessage message={message}/>)}
function perform(fn:()=>unknown){try{const result=fn();if(result instanceof Promise)result.catch(error=>notify(error.message,true))}catch(error){notify((error as Error).message,true)}}
function focusRow(id:string){requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-row-id="${id}"] input[data-field="name"]`)?.focus())}
function RowBoundary({children,className,headerId}:{children:ReactNode;className?:string;headerId?:string}){
  const blur=(e:FocusEvent<HTMLDivElement>)=>{if(!e.currentTarget.contains(e.relatedTarget as Node))store.commit()};
  const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.target instanceof HTMLInputElement){e.preventDefault();store.commit();e.target.blur()}};
  return <div className={className} data-row-id={headerId} onBlur={blur} onKeyDown={key}>{children}</div>;
}
function FilterItems({onAdd}:{onAdd:(type:FilterType)=>void}){return <>{(Object.keys(filterLabels) as FilterType[]).map(type=><DropdownMenuItem key={type} onSelect={()=>onAdd(type)}>{t(filterLabels[type])}</DropdownMenuItem>)}</>}

function HeaderEditor({section,h,index,p}:{section:Section;h:HeaderRow;index:number;p:Profile}){
  const {headerNames}=useStore();
  const [open,setOpen]=useState(new URLSearchParams(location.search).get('stage')==='details'&&index===0);
  const [revealed,setRevealed]=useState(false);
  const label=(section==='cookie'?'Cookie':section==='request'?'Request header':'Response header')+` ${index+1}`;
  const sensitive=section==='cookie'||C.sensitive(h.name);
  const invalid=!!p.error&&h.enabled&&!!(h.name||h.value)&&(!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(h.name.trim())||p[section].filter(r=>r.enabled&&(section==='cookie'?r.name.trim()===h.name.trim():r.name.toLowerCase()===h.name.toLowerCase())).length>1);
  const update=(field:'name'|'value'|'comment',value:string)=>store.editHeader(section,h.id,field,value);
  const remove=()=>perform(()=>{
    store.change((_s,p)=>{p[section]=p[section].filter(r=>r.id!==h.id);if(section==='request'&&!p.request.length)p.request=[C.row()]});
  });
  return <RowBoundary headerId={h.id} className="header-row py-px">
    <div className="header-grid header-main">
      <Checkbox aria-label={t('Enable '+label)} checked={p[section+'On' as 'requestOn'|'responseOn'|'cookieOn']&&h.enabled} onCheckedChange={value=>perform(()=>store.setRowEnabled(section,h.id,value===true))}/>
      {section==='cookie'?<Input data-field="name" aria-label={t(label+' name')} value={h.name} placeholder={t("Name")} autoComplete="off" spellCheck={false} className={cn('h-7 bg-field px-2.5 font-mono text-xs',(!h.enabled||!p.cookieOn)&&'bg-muted text-muted-foreground')} onChange={e=>update('name',e.target.value)}/>:<HeaderNameInput label={label+' name'} value={h.name} names={headerNames} invalid={invalid} muted={!h.enabled||!p[section+'On' as 'requestOn'|'responseOn'|'cookieOn']} onChange={value=>update('name',value)} onComplete={store.rememberName}/>}
      <div className="relative min-w-0">
        <Input aria-label={t(label+' value')} type={sensitive&&!revealed?'password':'text'} value={h.op==='remove'?'':h.value} disabled={h.op==='remove'} placeholder={t(h.op==='remove'?'Not required':'Value')} autoComplete="off" spellCheck={false} className={cn('h-7 bg-field px-2.5 font-mono text-xs',sensitive&&'pr-8',!h.enabled&&'bg-muted text-muted-foreground')} onChange={e=>update('value',e.target.value)}/>
        {sensitive&&h.op!=='remove'&&<IconButton tip={revealed?'Hide value':'Show value'} type="button" variant="ghost" size="icon-xs" className="absolute right-1 top-0.5 text-muted-foreground" aria-label={t((revealed?'Hide ':'Show ')+label+' value')} onClick={()=>setRevealed(!revealed)}>{revealed?<EyeOff/>:<Eye/>}</IconButton>}
      </div>
      <div className="flex items-center"><IconButton tip={section==='cookie'?'Edit note':'Edit operation & note'} variant="ghost" size="icon-xs" aria-label={t(label+' actions')} aria-expanded={open} className={cn('text-muted-foreground',open&&'bg-accent text-foreground')} onClick={()=>setOpen(!open)}><MoreHorizontal/></IconButton><IconButton tip={t("Delete row")} variant="ghost" size="icon-xs" className="text-muted-foreground hover:bg-destructive/5 hover:text-destructive" aria-label={t('Delete '+label)} onClick={remove}><Trash2 className="size-3.5"/></IconButton></div>
    </div>
    {(h.comment||h.op!=='set')&&<div className="ml-6 mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">{h.op!=='set'&&<Badge variant="outline" className="rounded-sm px-1.5 py-0 font-mono text-[9px] uppercase">{t(h.op)}</Badge>}{h.comment&&<span className="truncate">{h.comment}</span>}</div>}
    {open&&<div className="row-tools ml-5 mt-1 rounded-lg border bg-muted/50 p-2">
      <div className="flex items-center gap-1">{section==='cookie'?<span className="flex-1 text-[11px] text-muted-foreground">{t("Note")}</span>:<Select value={h.op} onValueChange={value=>perform(()=>store.change((_s,p)=>{p[section].find(r=>r.id===h.id)!.op=value as Operation}))}>
        <SelectTrigger aria-label={t(label+' operation')} size="sm" className="h-7 flex-1 bg-field text-xs"><SelectValue/></SelectTrigger>
        <SelectContent position="popper" sideOffset={4}><SelectItem value="set">{t("Set")}</SelectItem><SelectItem value="append">{t("Append")}</SelectItem><SelectItem value="remove">{t("Remove")}</SelectItem></SelectContent>
      </Select>}<Button variant="ghost" size="icon-xs" aria-label={t("Close row actions")} onClick={()=>setOpen(false)}><X/></Button></div>
      <Input aria-label={t(label+' note')} value={h.comment} onChange={e=>update('comment',e.target.value)} placeholder={t("Note (optional)")} maxLength={200} className="mt-1.5 h-7 bg-field text-xs"/>
    </div>}
  </RowBoundary>;
}
function selection(rows:{enabled:boolean}[],enabled:boolean):boolean|'indeterminate'{
  const count=enabled?rows.filter(row=>row.enabled).length:0;
  return !count?false:count===rows.length?true:'indeterminate';
}
function HeaderSection({section,p,onAdd}:{section:Section;p:Profile;onAdd:(section:Section)=>void}){
  const title=section==='cookie'?'Cookie':section==='request'?'Request header':'Response header',group=section+'On' as 'requestOn'|'responseOn'|'cookieOn';
  return <section className="section mb-3">
    <div className="mb-1.5 flex items-center justify-between"><label className="flex cursor-pointer items-center gap-2 text-xs font-medium"><Checkbox aria-label={t('Select all '+title)} checked={selection(p[section],p[group])} onCheckedChange={value=>perform(()=>store.setAll(section,value===true))}/><SectionTitle text={section==='cookie'?'Cookie':section==='request'?'Request':'Response'}/></label><IconButton tip={section==='cookie'?'Add cookie':section==='request'?'Add request':'Add response'} variant="ghost" size="icon-xs" aria-label={t(section==='cookie'?'Add cookie':section==='request'?'Add request header':'Add response header')} className="text-muted-foreground" onClick={()=>onAdd(section)}><Plus className="size-3.5"/></IconButton></div>
    <div className="space-y-0.5">{p[section].map((h,index)=><HeaderEditor key={h.id} {...{h,index,p,section}}/>)}</div>
  </section>;
}
function Filters({p,onAdd}:{p:Profile;onAdd:(type:FilterType)=>void}){return <section className="section mb-3">
  <div className="mb-2 flex items-center justify-between"><label className="flex cursor-pointer items-center gap-2 text-xs font-medium"><Checkbox aria-label={t("Select all Filter")} checked={selection(p.filters,p.filtersOn)} onCheckedChange={checked=>perform(()=>store.setAll('filters',checked===true))}/><SectionTitle text="Filters"/></label><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Add filter")} variant="ghost" size="icon-xs" aria-label={t("Add filter")}><Plus/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4}><FilterItems onAdd={onAdd}/></DropdownMenuContent></DropdownMenu></div>
  {p.filters.map((f,i)=><RowBoundary key={f.id} className="filter-grid py-1">
    <Checkbox aria-label={t(`Enable Filter ${i+1}`)} checked={p.filtersOn&&f.enabled} onCheckedChange={checked=>perform(()=>store.setRowEnabled('filters',f.id,checked===true))}/>
    <span className={cn('whitespace-nowrap text-[10px] text-muted-foreground',f.type==='exclude'&&'text-destructive')}>{t(filterLabels[f.type])}</span>
    {f.type==='include'||f.type==='exclude'?<Input data-filter-id={f.id} aria-label={t(`Filter ${i+1} content`)} value={f.value} placeholder={t("https://api.example.com/*")} className="h-7 bg-field px-2 text-[11px]" spellCheck={false} onChange={e=>store.change((_s,p)=>{p.filters.find(row=>row.id===f.id)!.value=e.target.value},'draft')}/>:<Select value={f.value} onValueChange={value=>perform(()=>store.change((_s,p)=>{p.filters.find(row=>row.id===f.id)!.value=value}))}><SelectTrigger aria-label={t(`Filter ${i+1} content`)} size="sm" className="h-7 w-full bg-field text-xs"><SelectValue/></SelectTrigger><SelectContent position="popper">{(f.type==='method'?C.METHODS:C.RESOURCES).map(v=><SelectItem key={v} value={v}>{t(resourceLabels[v]||v)}</SelectItem>)}</SelectContent></Select>}
    <IconButton tip={t("Delete filter")} variant="ghost" size="icon-xs" aria-label={t(`Delete Filter ${i+1}`)} className="text-muted-foreground" onClick={()=>perform(()=>store.change((_s,p)=>{p.filters=p.filters.filter(row=>row.id!==f.id)}))}><X/></IconButton>
  </RowBoundary>)}
</section>}

type Screen='main'|'import'|'export'|'help';
type Modal='rename'|'delete'|'reset'|null;
export function App(){
  useLocale();const language=useLanguagePreference(),theme=useTheme();
  const view=useStore(),{state,editing,applying,error}=view,p=current(state);
  const [screen,setScreen]=useState<Screen>('main'),[modal,setModal]=useState<Modal>(null),[name,setName]=useState(''),[data,setData]=useState(''),[formError,setFormError]=useState('');
  const textarea=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{void store.init()},[]);
  const count=p.committed.request.length+p.committed.response.length;
  const status=error||(applying?'Applying…':editing?'Editing · press Enter to apply':p.error?'Not applied · previous rules retained':state.paused?'Paused · edits are still saved':count?`${count} changes applied`:'');
  const scope=p.tabOnly?`Current tab only${p.committed.filters.length?' · '+p.committed.filters.length+' filters':''}`:p.committed.filters.length?`${p.committed.filters.length} filters`:'All sites';
  const add=(section:Section)=>perform(()=>focusRow(store.addHeader(section)));
  const addFilter=(type:FilterType)=>perform(()=>{
    const id=C.id();store.change((_s,p)=>{if(p.filters.length>=50)throw Error('Up to 50 filters per profile.');p.filters.push({id,type,value:type==='method'?'GET':type==='resource'?'xmlhttprequest':'',enabled:true})});
    requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-filter-id="${id}"]`)?.focus());
  });
  const go=(screen:Screen)=>{store.commit();setFormError('');setScreen(screen);if(screen==='export')setData(store.export());if(screen==='import')setData('')};
  const openModal=(value:Modal)=>{store.commit();setName(p.name);setFormError('');setModal(value)};
  const confirm=()=>perform(()=>{
    if(modal==='rename'){if(!name.trim()){setFormError('Enter a profile name.');return}store.change((_s,p)=>{p.name=name.trim()},'save')}
    if(modal==='delete')store.change(s=>{s.profiles=s.profiles.filter(x=>x.id!==s.active);if(!s.profiles.length)s.profiles=[C.profile(t('Default'))];s.active=s.profiles[0].id});
    if(modal==='reset')store.change(s=>{const fresh=C.fresh();fresh.profiles[0].name=t('Default');Object.assign(s,fresh)});
    setModal(null);
  });
  if(!view.ready)return <div className="flex h-full items-center justify-center gap-2 p-6 text-sm text-muted-foreground">{errorText(error)||<><Loader2 className="size-4 animate-spin"/>{t("Loading…")}</>}</div>;
  return <TooltipProvider delayDuration={500}><div id="app" className="flex h-full flex-col">
    {screen==='main'?<>
      <header className="head flex h-11 shrink-0 items-center justify-between px-4"><Wordmark/><div className="flex items-center gap-2.5"><span id="head-state" className="sr-only">{t(applying?'Updating':state.paused?'Paused':'Enabled')}</span><Switch aria-label={t(state.paused?'Resume all changes':'Pause all changes')} checked={!state.paused} onCheckedChange={value=>perform(()=>store.change(s=>{s.paused=!value}))} className="data-[state=checked]:bg-primary"/><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Import, export & help")} variant="ghost" size="icon-sm" aria-label={t("More actions")} className="size-6 text-muted-foreground"><MoreHorizontal className="size-3.5"/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={8} className="w-48"><DropdownMenuItem onSelect={()=>go('export')}><Download/>{t("Export profile…")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>go('import')}><Upload/>{t("Import profiles…")}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>go('help')}><HelpCircle/>{t("Help")}</DropdownMenuItem><DropdownMenuSub><DropdownMenuSubTrigger>{t("Theme")}</DropdownMenuSubTrigger><DropdownMenuSubContent><DropdownMenuRadioGroup value={theme} onValueChange={value=>perform(()=>setTheme(value as Theme))}><DropdownMenuRadioItem value="light">{t("Light")}</DropdownMenuRadioItem><DropdownMenuRadioItem value="dark">{t("Dark")}</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuSubContent></DropdownMenuSub><DropdownMenuSub><DropdownMenuSubTrigger>{t('Language')}</DropdownMenuSubTrigger><DropdownMenuSubContent><DropdownMenuRadioGroup value={language} onValueChange={value=>perform(()=>setLanguage(value as 'auto'|'zh'|'en'))}><DropdownMenuRadioItem value="auto">{t('Follow browser')}</DropdownMenuRadioItem><DropdownMenuRadioItem value="zh">中文</DropdownMenuRadioItem><DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuSubContent></DropdownMenuSub><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>openModal('reset')}><RotateCcw/>{t("Reset all profiles")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></header>
      <div className="workspace flex min-h-0 flex-1"><div className="ticket">
        <ProfileRail profiles={state.profiles} active={state.active} onSelect={id=>{if(id!==state.active){store.commit();perform(()=>store.change(s=>{s.active=id}))}}} onNew={()=>perform(()=>focusRow(store.newProfile()))}/>
        <div className="editor-pane flex min-w-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pb-2 pt-2"><div className="mb-1 flex h-7 items-center justify-between gap-2"><h1 className="truncate text-[13px] font-semibold" title={p.name}>{p.name}</h1><div className="flex shrink-0 items-center gap-1"><DropdownMenu><DropdownMenuTrigger asChild><Button size="xs" variant="outline" className="h-6 shrink-0 gap-1 bg-transparent px-2 text-[11px] shadow-none" aria-label={t("Add items")}>{t("Add")}<ChevronDown className="size-3.5"/></Button></DropdownMenuTrigger><DropdownMenuContent align="end" side="bottom" sideOffset={6} className="w-44"><DropdownMenuItem onSelect={()=>add('response')}>{t("Response")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>add('cookie')}>{t("Cookie")}</DropdownMenuItem><DropdownMenuSub><DropdownMenuSubTrigger>{t("Filters")}</DropdownMenuSubTrigger><DropdownMenuSubContent><FilterItems onAdd={addFilter}/></DropdownMenuSubContent></DropdownMenuSub></DropdownMenuContent></DropdownMenu><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Profile settings")} variant="ghost" size="icon-xs" aria-label={t("Profile actions")} className="text-muted-foreground"><MoreHorizontal/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4} className="w-48"><DropdownMenuItem onSelect={()=>openModal('rename')}><Pencil/>{t("Rename…")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>perform(()=>store.change((s,p)=>{if(s.profiles.length>=20)throw Error('Up to 20 profiles');const next=C.clone(p);next.id=C.id();next.name=next.name.slice(0,47)+t(' copy');for(const section of ['request','response','cookie','filters'] as const)next[section].forEach(h=>h.id=C.id());s.profiles.push(next);s.active=next.id}))}><Copy/>{t("Duplicate profile")}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>openModal('delete')}><Trash2/>{t("Delete profile…")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div>
      <div className="flex items-center justify-between gap-2"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="xs" className="max-w-64 text-[11px] font-normal"><Globe2/><span id="profile-summary" className="truncate">{t(scope)}</span><ChevronDown/></Button></DropdownMenuTrigger><DropdownMenuContent align="start" sideOffset={6}><DropdownMenuLabel>{t("Add filter")}</DropdownMenuLabel><FilterItems onAdd={addFilter}/></DropdownMenuContent></DropdownMenu><IconButton tip={p.tabOnly?'Remove tab restriction':'Limit to current tab'} variant={p.tabOnly?'secondary':'ghost'} size="icon-xs" aria-label={t(p.tabOnly?'Remove tab restriction':'Current tab only')} aria-pressed={p.tabOnly} className={cn('text-[11px] font-normal',p.tabOnly?'text-foreground':'text-muted-foreground')} onClick={()=>perform(()=>store.toggleTab())}><PanelTop className="size-3.5"/></IconButton></div></div>
      <main id="scroll" className="popup-scroll min-h-0 flex-1 overflow-y-auto px-3 pt-2 pb-2">
        <HeaderSection section="request" p={p} onAdd={add}/>{p.response.length>0&&<HeaderSection section="response" p={p} onAdd={add}/>} {p.cookie.length>0&&<HeaderSection section="cookie" p={p} onAdd={add}/>} {p.filters.length>0&&<Filters p={p} onAdd={addFilter}/>}
      </main>
      {(p.error||error)&&<div id="error" role="alert" className="mx-3 mb-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-[11px] leading-relaxed text-destructive">{errorText(error||p.error)}</div>}
      <span id="status" role="status" className="sr-only">{error?errorText(error):t(status)}</span>
        </div>
      </div></div>
    </>:<>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3"><Button variant="ghost" size="icon-sm" aria-label={t("Back to editor")} onClick={()=>go('main')}><ArrowLeft/></Button><h1 className="text-sm font-semibold">{t(screen==='help'?'Help':screen==='import'?'Import profiles':'Export profile')}</h1></header>
      <main className="popup-scroll min-h-0 flex-1 overflow-y-auto p-4">{screen==='help'?<Help/>:<>
        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">{t(screen==='import'?'Paste Headerly JSON. Imported profiles stay paused until you enable them.':'Sensitive values are removed and their rows disabled. Select the JSON to copy a backup.')}</p>
        <label className="mb-2 block text-xs font-medium" htmlFor="data-json">{t("JSON · Headerly schema 4")}</label><Textarea ref={textarea} id="data-json" aria-label={t("Profile JSON")} value={data} readOnly={screen==='export'} onChange={e=>setData(e.target.value)} className="h-72 resize-none bg-field font-mono text-xs leading-relaxed"/>
        {formError&&<p role="alert" className="mt-2 text-xs text-destructive">{errorText(formError)}</p>}<p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{t("Tab bindings are not exported. ModHeader JSON is not supported.")}</p>
      </>}</main>
      <footer className="flex shrink-0 justify-end gap-2 border-t p-4"><Button variant="outline" size="sm" onClick={()=>go('main')}>{t("Back")}</Button>{screen!=='help'&&(screen==='export'?<Button size="sm" onClick={()=>{textarea.current?.focus();textarea.current?.select();notify('Selected. Press Ctrl / Cmd + C to copy.')}}>{t("Select JSON")}</Button>:<Button size="sm" onClick={()=>{try{store.import(data);go('main');notify('Imported. All changes are paused.')}catch(error){setFormError((error as Error).message)}}}>{t("Import and pause")}</Button>)}</footer>
    </>}
    <Dialog open={modal!==null} onOpenChange={open=>{if(!open)setModal(null)}}><DialogContent className="max-w-[392px] gap-5 p-5"><DialogHeader className="text-left"><DialogTitle className="text-base">{t(modal==='rename'?'Rename profile':modal==='delete'?'Delete profile?':'Reset all profiles?')}</DialogTitle><DialogDescription className="text-xs leading-relaxed">{t(modal==='rename'?'Used to identify this profile. Header rules stay unchanged.':modal==='delete'?'Switches to another profile. Deleting the last profile creates an empty default.':'Removes all profiles and rules, then creates an empty default.')}</DialogDescription></DialogHeader>{modal==='rename'&&<Input aria-label={t("Profile name")} value={name} maxLength={50} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)confirm()}} className="text-sm"/>}{formError&&<p className="text-xs text-destructive">{errorText(formError)}</p>}<DialogFooter className="flex-row justify-end"><Button variant="outline" size="sm" onClick={()=>setModal(null)}>{t("Cancel")}</Button><Button size="sm" variant={modal==='rename'?'default':'destructive'} onClick={confirm}>{t(modal==='rename'?'Save name':modal==='reset'?'Reset':'Delete')}</Button></DialogFooter></DialogContent></Dialog>
  </div><Toaster position="bottom-center" offset={16} mobileOffset={16} closeButton containerAriaLabel={t("Notifications")} toastOptions={{closeButtonAriaLabel:t("Close notification")}}/></TooltipProvider>;
}
function Help(){return <div className="space-y-5 text-xs leading-relaxed">
  {[['Editing','Enter a name and value, then press Enter or leave the row. Changes affect new requests; refresh existing pages manually.'],['Selection and scope','Section checkboxes select all rows and show mixed selection. Current tab binds to the active page and pauses when it closes. Include rules match any; exclusions take priority.'],['Cookie','Enabled Cookie rows replace the entire Cookie request header for matching requests. They do not change the browser cookie store. To retain an existing cookie in those requests, include it as a row.'],['Row actions','Set, append or remove a header. Empty values are valid. Unsupported append operations keep the last valid configuration.'],[installed?'Storage and privacy':'Web preview',installed?'Profiles stay on this device. Authorization, Cookie, and values with Token / API Key / Secret in their names last only for this browser session. Restarting clears those values and disables their rows. No configuration or request data is uploaded.':'This preview simulates interactions. Install the extension to modify real requests.'],['Network scope','Supports HTTP and HTTPS, except protected pages. Cached and service-worker responses may bypass the network. Filters match request URLs, not the address bar.']].map(([title,body])=><section key={title}><h2 className="mb-1.5 font-medium">{t(title)}</h2><p className="text-muted-foreground">{t(body)}</p></section>)}
</div>}
