import {t,errorText,useLocale,useLanguagePreference,setLanguage} from '@/lib/i18n';
import {useTheme,setTheme,type Theme} from '@/lib/theme';
import {useEffect,useState,useRef,useId,type ReactNode,type FocusEvent,type KeyboardEvent,type ClipboardEventHandler} from 'react';
import {Maximize2,Minimize2,Plus,MoreHorizontal,ChevronDown,PanelsTopLeft,AppWindow,Eye,EyeOff,Trash2,ArrowLeft,ArrowUp,ArrowDown,Copy,Pencil,Download,Upload,HelpCircle,RotateCcw,Loader2,X} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {IconButton} from '@/components/icon-button';
import {Input} from '@/components/ui/input';
import {HeaderNameInput} from '@/components/header-name-input';
import {ScopePicker} from '@/components/scope-picker';
import {ProfileRail} from '@/components/profile-rail';
import {AdvancedRules,PasteHeaders} from '@/components/advanced-rules';
import {ConfigGroup} from '@/components/config-group';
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
import {ShareButton} from '@/components/share';
import {OpeningModeMenu,OverlayClose} from '@/components/opening-mode';
import {cn} from '@/lib/utils';
import {isWorkspace,openWorkspace,returnToPage} from '@/lib/workspace';

import {Wordmark,SectionTitle} from "@/components/brand";
function LocalizedMessage({message,error=false}:{message:string;error?:boolean}){useLocale();return <>{error?errorText(message):t(message)}</>}
function notify(message:string,error=false){return error?toast.error(<LocalizedMessage message={message} error/>):toast(<LocalizedMessage message={message}/>)}
function perform(fn:()=>unknown){try{const result=fn();if(result instanceof Promise)result.catch(error=>notify(error.message,true))}catch(error){notify((error as Error).message,true)}}
function focusRow(id:string){requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-row-id="${id}"] input[data-field="name"]`)?.focus())}
function RowBoundary({children,className,headerId,onPaste}:{children:ReactNode;className?:string;headerId?:string;onPaste?:ClipboardEventHandler<HTMLDivElement>}){
  const blur=(e:FocusEvent<HTMLDivElement>)=>{if(!e.currentTarget.contains(e.relatedTarget as Node))store.commit()};
  const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.target instanceof HTMLInputElement){e.preventDefault();store.commit();e.target.blur()}};
  return <div className={className} data-row-id={headerId} onBlur={blur} onKeyDown={key} onPaste={onPaste}>{children}</div>;
}
function FilterItems({onAdd}:{onAdd:(type:FilterType,value?:string)=>void}){return <>{(Object.keys(filterLabels) as FilterType[]).map(type=><DropdownMenuItem key={type} onSelect={()=>onAdd(type)}>{t(filterLabels[type])}</DropdownMenuItem>)}<DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>perform(async()=>{const tab=await store.currentPage();onAdd('pageDomain',new URL(tab.url).hostname)})}>{t('Use current page domain')}</DropdownMenuItem></>}

function HeaderEditor({section,h,index,p}:{section:Section;h:HeaderRow;index:number;p:Profile}){
  const {headerNames}=useStore();
  const [open,setOpen]=useState(new URLSearchParams(location.search).get('stage')==='details'&&index===0);
  const [revealed,setRevealed]=useState(false);
  const label=(section==='cookie'?'Cookie':section==='request'?'Request header':'Response header')+` ${index+1}`;
  const sensitive=section==='cookie'||C.sensitive(h.name);
  const overridden=section!=='cookie'&&h.enabled&&!!h.name.trim()&&p[section].slice(index+1).some(row=>row.enabled&&row.name.trim().toLowerCase()===h.name.trim().toLowerCase());
  const invalid=!!p.error&&h.enabled&&!!(h.name||h.value)&&(!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(h.name.trim())||(section==='cookie'&&p.cookie.filter(r=>r.enabled&&r.name.trim()===h.name.trim()).length>1));
  const update=(field:'name'|'value'|'comment',value:string)=>store.editHeader(section,h.id,field,value);
  const remove=()=>perform(()=>{
    store.change((_s,p)=>{p[section]=p[section].filter(r=>r.id!==h.id);if(section==='request'&&!p.request.length)p.request=[C.row()]});
  });
  return <RowBoundary headerId={h.id} className="header-row py-px" onPaste={e=>{const text=e.clipboardData.getData('text');if(section!=='cookie'&&(e.target as HTMLElement).getAttribute('data-field')==='name'&&(/\r?\n/.test(text.trim())||/^\s*curl\b/.test(text))){e.preventDefault();perform(()=>store.pasteHeaders(text,section))}}}>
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
    {overridden&&<p className="ml-6 mt-0.5 text-[10px] text-muted-foreground">{t('Overridden by a later row')}</p>}
    {open&&<div className="row-tools ml-5 mt-1 rounded-lg border bg-muted/50 p-2">
      <div className="flex items-center gap-1">{section==='cookie'?<span className="flex-1 text-[11px] text-muted-foreground">{t("Note")}</span>:<Select value={h.op} onValueChange={value=>perform(()=>store.change((_s,p)=>{p[section].find(r=>r.id===h.id)!.op=value as Operation}))}>
        <SelectTrigger aria-label={t(label+' operation')} size="sm" className="h-7 flex-1 bg-field text-xs"><SelectValue>{t(h.op==='set'?'Set':h.op==='append'?'Append':'Remove')}</SelectValue></SelectTrigger>
        <SelectContent position="popper" sideOffset={4}>
          {([['set','Set','Add or replace'],['append','Append','Append where supported'],['remove','Remove','Remove this header']] as const).map(([value,title,description])=><SelectItem key={value} value={value} textValue={t(title)}><span className="flex items-center gap-2 whitespace-nowrap"><span>{t(title)}</span><span className="text-[10px] text-muted-foreground">{t(description)}</span></span></SelectItem>)}
        </SelectContent>
      </Select>}<Button variant="ghost" size="icon-xs" aria-label={t("Close row actions")} onClick={()=>setOpen(false)}><X/></Button></div>
      <Input aria-label={t(label+' note')} value={h.comment} onChange={e=>update('comment',e.target.value)} placeholder={t("Note (optional)")} maxLength={200} className="mt-1.5 h-7 bg-field text-xs"/>
      <div className="mt-1 flex justify-end gap-1"><IconButton tip={t('Duplicate row')} aria-label={t('Duplicate row')} variant="ghost" size="icon-xs" onClick={()=>perform(()=>store.duplicateHeader(section,h.id))}><Copy/></IconButton><IconButton tip={t('Move up')} aria-label={t('Move up')} variant="ghost" size="icon-xs" disabled={index===0} onClick={()=>perform(()=>store.moveHeader(section,h.id,-1))}><ArrowUp/></IconButton><IconButton tip={t('Move down')} aria-label={t('Move down')} variant="ghost" size="icon-xs" disabled={index===p[section].length-1} onClick={()=>perform(()=>store.moveHeader(section,h.id,1))}><ArrowDown/></IconButton></div>
    </div>}
  </RowBoundary>;
}
function selection(rows:{enabled:boolean}[],enabled:boolean):boolean|'indeterminate'{
  const count=enabled?rows.filter(row=>row.enabled).length:0;
  return !count?false:count===rows.length?true:'indeterminate';
}
type GroupKey=Section|FilterType|'filters'|'query'|'redirects'|'csp';
type GroupDisplay={isCollapsed:(key:GroupKey)=>boolean;toggle:(key:GroupKey)=>void};
function HeaderSection({section,p,onAdd,display}:{section:Section;p:Profile;onAdd:(section:Section)=>void;display:GroupDisplay}){
  const title=section==='cookie'?'Cookie':section==='request'?'Request header':'Response header',group=section+'On' as 'requestOn'|'responseOn'|'cookieOn';
  return <div data-rule-section={section}><ConfigGroup label={title} title={<SectionTitle text={section==='cookie'?'Cookie':section==='request'?'Request':'Response'}/>} selectionLabel={'Select all '+title} checked={selection(p[section],p[group])} onSelect={value=>perform(()=>store.setAll(section,value))} collapsed={display.isCollapsed(section)} onToggle={()=>display.toggle(section)} summary={p[section].map(row=>row.name.trim()).filter(Boolean).join(' · ')} action={<IconButton tip={section==='cookie'?'Add cookie':section==='request'?'Add request':'Add response'} variant="ghost" size="icon-xs" aria-label={t(section==='cookie'?'Add cookie':section==='request'?'Add request header':'Add response header')} className="text-muted-foreground" onClick={()=>onAdd(section)}><Plus className="size-3.5"/></IconButton>}>
    <>{section==='cookie'&&<div className="mb-2 flex items-center gap-2"><Select value={p.cookieMode||'replace'} onValueChange={value=>perform(()=>store.change((_s,p)=>{p.cookieMode=value as 'replace'|'append'}))}><SelectTrigger aria-label={t('Cookie mode')} className="bg-field"><SelectValue>{t(p.cookieMode==='append'?'Append':'Replace all')}</SelectValue></SelectTrigger><SelectContent position="popper"><SelectItem value="append" textValue={t('Append')}>{t('Append')}<span className="ml-2 text-[10px] text-muted-foreground">{t('Keep existing cookies; duplicate names may coexist')}</span></SelectItem><SelectItem value="replace" textValue={t('Replace all')}>{t('Replace all')}<span className="ml-2 text-[10px] text-muted-foreground">{t('Only these cookies are sent')}</span></SelectItem></SelectContent></Select></div>}{isWorkspace&&<div className="workspace-column-labels"><span/><span>{t('Name')}</span><span>{t('Value')}</span><span/></div>}<div className="space-y-0.5">{p[section].map((h,index)=><HeaderEditor key={h.id} {...{h,index,p,section}}/>)}</div></>
  </ConfigGroup></div>;
}
function Filters({p,onAdd,display}:{p:Profile;onAdd:(type:FilterType,value?:string)=>void;display:GroupDisplay}){
  const id=useId(),collapsed=display.isCollapsed('filters');
  return <section className="filter-sections">
  <div className="config-filter-heading"><div className="flex items-center gap-2 text-xs font-medium"><Checkbox aria-label={t("Select all Filter")} checked={selection(p.filters,p.filtersOn)} onCheckedChange={checked=>perform(()=>store.setAll('filters',checked===true))}/><h2><button type="button" className="config-group-toggle" aria-expanded={!collapsed} aria-controls={id} aria-label={`${t(collapsed?'Expand':'Collapse')} ${t('Filters')}`} onClick={()=>display.toggle('filters')}><SectionTitle text="Filters"/><ChevronDown className="size-3 shrink-0 text-muted-foreground transition-transform" style={{transform:collapsed?'rotate(-90deg)':undefined}}/></button></h2></div><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Add filter")} variant="ghost" size="icon-xs" aria-label={t("Add filter")}><Plus/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4}><FilterItems onAdd={onAdd}/></DropdownMenuContent></DropdownMenu></div>
  <div id={id} className="config-filter-groups" hidden={collapsed}>
  {(Object.keys(filterLabels) as FilterType[]).map(type=>{
    const rows=p.filters.filter(f=>f.type===type);if(!rows.length)return null;
    const title=filterLabels[type];
    return <ConfigGroup key={type} label={title} title={<span className={cn('text-[11px] font-medium',['exclude','excludeRegex','excludeDomain'].includes(type)&&'text-destructive')}>{t(title)}</span>} selectionLabel={'Select all '+title} checked={selection(rows,p.filtersOn)} onSelect={enabled=>perform(()=>store.change((_s,p)=>{
      if(!p.filtersOn){p.filters.forEach(f=>{f.enabled=false});p.filtersOn=true}
      p.filters.filter(f=>f.type===type).forEach(f=>{f.enabled=enabled});
    }))} collapsed={display.isCollapsed(type)} onToggle={()=>display.toggle(type)} summary={rows.map(f=>t(resourceLabels[f.value]||f.value)).filter(Boolean).join(' · ')} action={<IconButton tip={`${t('Add')} ${t(title)}`} variant="ghost" size="icon-xs" aria-label={`${t('Add')} ${t(title)}`} className="text-muted-foreground" onClick={()=>onAdd(type)}><Plus className="size-3.5"/></IconButton>}>
  {rows.map(f=>{const i=p.filters.findIndex(row=>row.id===f.id);return <RowBoundary key={f.id} className="config-filter-grid py-px">
    <Checkbox aria-label={t(`Enable Filter ${i+1}`)} checked={p.filtersOn&&f.enabled} onCheckedChange={checked=>perform(()=>store.setRowEnabled('filters',f.id,checked===true))}/>
    {!['method','resource'].includes(f.type)?<Input data-filter-id={f.id} aria-label={t(`Filter ${i+1} content`)} value={f.value} placeholder={t(['pageDomain','initiatorDomain','requestDomain','excludeDomain'].includes(f.type)?"Domain only · example.com":['regex','excludeRegex'].includes(f.type)?"RE2 · ^https?://example[.]com/api/":"* matches any characters · *://example.com/*")} className={cn('h-7 bg-field px-2.5 text-[11px]',(!f.enabled||!p.filtersOn)&&'bg-muted text-muted-foreground')} spellCheck={false} onChange={e=>store.change((_s,p)=>{p.filters.find(row=>row.id===f.id)!.value=e.target.value},'draft')}/>:<Select value={f.value} onValueChange={value=>perform(()=>store.change((_s,p)=>{p.filters.find(row=>row.id===f.id)!.value=value}))}><SelectTrigger data-filter-id={f.id} aria-label={t(`Filter ${i+1} content`)} size="sm" className="h-7 w-full bg-field text-xs"><SelectValue/></SelectTrigger><SelectContent position="popper">{(f.type==='method'?C.METHODS:C.RESOURCES).map(v=><SelectItem key={v} value={v}>{t(resourceLabels[v]||v)}</SelectItem>)}</SelectContent></Select>}
    <IconButton tip={t("Delete filter")} variant="ghost" size="icon-xs" aria-label={t(`Delete Filter ${i+1}`)} className="text-muted-foreground" onClick={()=>perform(()=>store.change((_s,p)=>{p.filters=p.filters.filter(row=>row.id!==f.id)}))}><X/></IconButton>
  </RowBoundary>})}
  </ConfigGroup>})}
  </div>
</section>}

type Screen='main'|'import'|'export'|'help';
type Modal='rename'|'delete'|'reset'|null;
export function App(){
  useLocale();const language=useLanguagePreference(),theme=useTheme();
  const view=useStore(),{state,editing,applying,error}=view,p=current(state);
  const [screen,setScreen]=useState<Screen>('main'),[modal,setModal]=useState<Modal>(null),[name,setName]=useState(''),[data,setData]=useState(''),[formError,setFormError]=useState('');
  const [collapsed,setCollapsed]=useState<Record<string,boolean>>(()=>{try{return JSON.parse(localStorage.getItem('headerly.folded')||'{}')}catch{return {}}});
  useEffect(()=>{try{localStorage.setItem('headerly.folded',JSON.stringify(collapsed))}catch{}},[collapsed]);
  const [pasteOpen,setPasteOpen]=useState(false);
  const groupId=(key:GroupKey)=>`${p.id}:${key}`;
  const expand=(key:GroupKey)=>setCollapsed(previous=>({...previous,[groupId(key)]:false}));
  const display:GroupDisplay={isCollapsed:key=>!!collapsed[groupId(key)],toggle:key=>setCollapsed(previous=>({...previous,[groupId(key)]:!previous[groupId(key)]}))};
  const textarea=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{void store.init()},[]);
  const count=p.committed.request.length+p.committed.response.length+(p.committed.query?.length||0)+(p.committed.redirects?.length||0);
  const status=error||(applying?'Applying…':editing?'Editing · press Enter to apply':p.error?'Not applied · previous rules retained':state.paused?'Paused · edits are still saved':count?`${count} changes applied`:'');
  const add=(section:Section)=>perform(()=>{expand(section);focusRow(store.addHeader(section))});
  const addFilter=(type:FilterType,value?:string)=>perform(()=>{
    expand('filters');
    expand(type);
    const id=C.id();store.change((_s,p)=>{if(p.filters.length>=50)throw Error('Up to 50 filters per profile.');p.filters.push({id,type,value:value??(type==='method'?'GET':type==='resource'?'xmlhttprequest':''),enabled:true})});
    requestAnimationFrame(()=>document.querySelector<HTMLElement>(`[data-filter-id="${id}"]`)?.focus());
  });
  const addAdvanced=(section:'query'|'redirects'|'csp')=>perform(async()=>{expand(section);if(section==='csp'){store.change((_s,p)=>{if(p.csp.length>=100)throw Error('Up to 100 rows per section.');p.csp.push(C.row())},'save')}else if(section==='query'){const id=await store.addQuery();expand('filters');expand('include');requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-row-id="${id}"] input`)?.focus())}else store.change((_s,p)=>{if(p.redirects.length>=50)throw Error('Up to 50 redirect rules.');p.redirects.push({id:C.id(),from:'',to:'',mode:'text',comment:'',enabled:true})},'save')});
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
    <OverlayClose/>
    {screen==='main'?<>
      <header className="head flex h-11 shrink-0 items-center justify-between px-4"><div className="flex items-center gap-4"><Wordmark/></div><div className="flex items-center gap-2.5"><IconButton tip={t(isWorkspace?'Return to page':'Open fullscreen workspace')} aria-label={t(isWorkspace?'Return to page':'Open fullscreen workspace')} variant="ghost" size="icon-sm" className="size-6 text-muted-foreground" onClick={()=>perform(isWorkspace?returnToPage:openWorkspace)}>{isWorkspace?<Minimize2 className="size-3.5"/>:<Maximize2 className="size-3.5"/>}</IconButton><span id="head-state" className="sr-only">{t(applying?'Updating':state.paused?'Paused':'Enabled')}</span><Switch aria-label={t(state.paused?'Resume all changes':'Pause all changes')} checked={!state.paused} onCheckedChange={value=>perform(()=>store.change(s=>{s.paused=!value}))} className="data-[state=checked]:bg-primary"/><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Import, export & help")} variant="ghost" size="icon-sm" aria-label={t("More actions")} className="size-6 text-muted-foreground"><MoreHorizontal className="size-3.5"/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={8} className="w-48">
        <OpeningModeMenu onError={error=>notify(error.message,true)}/>
        <DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>go('export')}><Download/>{t("Export profile…")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>go('import')}><Upload/>{t("Import profiles…")}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuSub><DropdownMenuSubTrigger>{t("Theme")}</DropdownMenuSubTrigger><DropdownMenuSubContent><DropdownMenuRadioGroup value={theme} onValueChange={value=>perform(()=>setTheme(value as Theme))}><DropdownMenuRadioItem value="light">{t("Light")}</DropdownMenuRadioItem><DropdownMenuRadioItem value="dark">{t("Dark")}</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuSubContent></DropdownMenuSub><DropdownMenuSub><DropdownMenuSubTrigger>{t('Language')}</DropdownMenuSubTrigger><DropdownMenuSubContent><DropdownMenuRadioGroup value={language} onValueChange={value=>perform(()=>setLanguage(value as 'auto'|'zh'|'en'))}><DropdownMenuRadioItem value="auto">{t('Follow browser')}</DropdownMenuRadioItem><DropdownMenuRadioItem value="zh">中文</DropdownMenuRadioItem><DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuSubContent></DropdownMenuSub><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>openModal('reset')}><RotateCcw/>{t("Reset all profiles")}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>go('help')}><HelpCircle/>{t("Help")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></header>
      <div className="workspace flex min-h-0 flex-1"><div className="ticket">
        <ProfileRail expanded={isWorkspace} profiles={state.profiles} active={state.active} onSelect={id=>{if(id!==state.active){store.commit();perform(()=>store.change(s=>{s.active=id}))}}} onNew={()=>perform(()=>focusRow(store.newProfile()))} onDelete={id=>{let next:string|undefined;perform(()=>{next=store.deleteSelectedProfile(id)});return next}}/>
        <div className="editor-pane flex min-w-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pb-2 pt-2"><div className="flex min-h-7 items-center justify-between gap-2"><h1 className="truncate text-[13px] font-semibold" title={p.name}>{p.name}</h1>
<div className="flex shrink-0 items-center gap-1.5">
        <span className="text-[11px] text-muted-foreground">{t('Applies to')}</span>
        <ScopePicker p={p} perform={perform}/>
      </div>
<div className="flex shrink-0 items-center gap-1"><ShareButton/><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Add rule")} variant="ghost" size="icon-xs" aria-label={t("Add rule")} className="text-muted-foreground"><Plus className="size-3.5"/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" side="bottom" sideOffset={6} className="w-44"><DropdownMenuItem onSelect={()=>add('request')}>{t("Request")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>add('response')}>{t("Response")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>add('cookie')}>{t("Cookie")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>addAdvanced('csp')}>{t('CSP')}</DropdownMenuItem><DropdownMenuItem onSelect={()=>addAdvanced('query')}>{t("Query")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>addAdvanced('redirects')}>{t("Redirect")}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>setPasteOpen(true)}>{t("Paste headers")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu><DropdownMenu><DropdownMenuTrigger asChild><IconButton tip={t("Profile settings")} variant="ghost" size="icon-xs" aria-label={t("Profile actions")} className="text-muted-foreground"><MoreHorizontal/></IconButton></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4} className="w-48"><DropdownMenuItem onSelect={()=>openModal('rename')}><Pencil/>{t("Rename…")}</DropdownMenuItem><DropdownMenuItem onSelect={()=>perform(()=>store.change((s,p)=>{if(s.profiles.length>=20)throw Error('Up to 20 profiles');const next=C.clone(p);next.id=C.id();next.name=next.name.slice(0,47)+t(' copy');for(const section of ['request','response','cookie','query','csp','redirects','filters'] as const)next[section].forEach(h=>h.id=C.id());s.profiles.push(next);s.active=next.id}))}><Copy/>{t("Duplicate profile")}</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>openModal('delete')}><Trash2/>{t("Delete profile…")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div>
      </div>
      {isWorkspace&&<nav className="workspace-section-nav" aria-label={t('Rule sections')}>{([['request','Request'],['response','Response'],['cookie','Cookie'],['query','Query'],['redirects','Redirect'],['csp','CSP'],['filters','Filters']] as const).filter(([key])=>key==='request'||key==='filters'||p[key].length>0).map(([key,label])=><button key={key} onClick={()=>{expand(key);requestAnimationFrame(()=>document.querySelector(key==='filters'?'.filter-sections':`[data-rule-section="${key}"]`)?.scrollIntoView({block:'start'}))}}>{t(label)}</button>)}</nav>}
      <main id="scroll" className="popup-scroll min-h-0 flex-1 overflow-y-auto px-3 pt-2 pb-2">
        <HeaderSection section="request" p={p} onAdd={add} display={display}/>{p.response.length>0&&<HeaderSection section="response" p={p} onAdd={add} display={display}/>} {p.cookie.length>0&&<HeaderSection section="cookie" p={p} onAdd={add} display={display}/>} {(['query','redirects','csp'] as const).map(section=>p[section].length>0&&<AdvancedRules key={section} p={p} section={section} collapsed={display.isCollapsed(section)} onToggle={()=>display.toggle(section)} onAdd={()=>addAdvanced(section)} perform={perform}/>)}<Filters p={p} onAdd={addFilter} display={display}/>
      </main>
      {(p.error||error)&&<div id="error" role="alert" className="mx-3 mb-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-[11px] leading-relaxed text-destructive">{errorText(error||p.error)}</div>}
      <span id="status" role="status" className="sr-only">{error?errorText(error):t(status)}</span>
        </div>
      </div></div>
    </>:<>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3"><Button variant="ghost" size="icon-sm" aria-label={t("Back to editor")} onClick={()=>go('main')}><ArrowLeft/></Button><h1 className="text-sm font-semibold">{t(screen==='help'?'Help':screen==='import'?'Import profiles':'Export profile')}</h1></header>
      <main className="popup-scroll min-h-0 flex-1 overflow-y-auto p-4">{screen==='help'?<Help/>:<>
        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">{t(screen==='import'?'Paste Headerly, Env or ModHeader JSON. Imported profiles stay paused; tab selections must be rebound.':'Sensitive values are removed and their rows disabled. Select the JSON to copy a backup.')}</p>
        <label className="mb-2 block text-xs font-medium" htmlFor="data-json">{t(screen==='import'?'JSON / JSON5':'JSON · Headerly schema 4')}</label><Textarea ref={textarea} id="data-json" aria-label={t("Profile JSON")} value={data} readOnly={screen==='export'} onChange={e=>setData(e.target.value)} className="h-72 resize-none bg-field font-mono text-xs leading-relaxed"/>
        {formError&&<p role="alert" className="mt-2 text-xs text-destructive">{errorText(formError)}</p>}
      </>}</main>
      <footer className="flex shrink-0 justify-end gap-2 border-t p-4"><Button variant="outline" size="sm" onClick={()=>go('main')}>{t("Back")}</Button>{screen!=='help'&&(screen==='export'?<Button size="sm" onClick={()=>{textarea.current?.focus();textarea.current?.select();notify('Selected. Press Ctrl / Cmd + C to copy.')}}>{t("Select JSON")}</Button>:<Button size="sm" onClick={async()=>{try{await store.import(data);go('main');notify('Imported. All changes are paused.')}catch(error){setFormError((error as Error).message)}}}>{t("Import and pause")}</Button>)}</footer>
    </>}
    <PasteHeaders open={pasteOpen} onOpenChange={setPasteOpen} onDone={()=>{expand('request');expand('response')}}/>
    <Dialog open={modal!==null} onOpenChange={open=>{if(!open)setModal(null)}}><DialogContent className="max-w-[392px] gap-5 p-5"><DialogHeader className="text-left"><DialogTitle className="text-base">{t(modal==='rename'?'Rename profile':modal==='delete'?'Delete profile?':'Reset all profiles?')}</DialogTitle><DialogDescription className="text-xs leading-relaxed">{t(modal==='rename'?'Used to identify this profile. Header rules stay unchanged.':modal==='delete'?'Switches to another profile. Deleting the last profile creates an empty default.':'Removes all profiles and rules, then creates an empty default.')}</DialogDescription></DialogHeader>{modal==='rename'&&<Input aria-label={t("Profile name")} value={name} maxLength={50} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)confirm()}} className="text-sm"/>}{formError&&<p className="text-xs text-destructive">{errorText(formError)}</p>}<DialogFooter className="flex-row justify-end"><Button variant="outline" size="sm" onClick={()=>setModal(null)}>{t("Cancel")}</Button><Button size="sm" variant={modal==='rename'?'default':'destructive'} onClick={confirm}>{t(modal==='rename'?'Save name':modal==='reset'?'Reset':'Delete')}</Button></DialogFooter></DialogContent></Dialog>
  </div><Toaster position="bottom-center" offset={16} mobileOffset={16} closeButton containerAriaLabel={t("Notifications")} toastOptions={{closeButtonAriaLabel:t("Close notification")}}/></TooltipProvider>;
}
function Help(){return <div className="space-y-5 text-xs leading-relaxed">
  {[['Editing','Enter a name and value, then press Enter or leave the row. Changes affect new requests; refresh existing pages manually.'],['Selection and scope','Only the active profile runs. Choose all tabs, the current tab, or selected tabs/groups/windows. Selections are combined and Filters still apply. Empty selection changes no requests.'],['Cookie','Cookie Append keeps existing cookies and may produce duplicate names. Replace all sends only configured cookies. Browser cookie storage is unchanged.'],['Row actions','Set, append or remove a header. Empty values are valid. Unsupported append operations keep the last valid configuration.'],[installed?'Storage and privacy':'Web preview',installed?'Profiles stay on this device. Authorization, Cookie, and values with Token / API Key / Secret in their names last only for this browser session. Restarting clears those values and disables their rows. No configuration or request data is uploaded.':'This preview simulates interactions. Install the extension to modify real requests.'],['Network scope','Supports HTTP and HTTPS, except protected pages. Cached and service-worker responses may bypass the network. Filters match request URLs, not the address bar.']].map(([title,body])=><section key={title}><h2 className="mb-1.5 font-medium">{t(title)}</h2><p className="text-muted-foreground">{t(body)}</p></section>)}
</div>}
