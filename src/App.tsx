import {useEffect,useState,useRef,type ReactNode,type FocusEvent,type KeyboardEvent} from 'react';
import {Plus,MoreHorizontal,ChevronDown,Globe2,PanelTop,Eye,EyeOff,Trash2,ArrowLeft,Check,Copy,Pencil,Download,Upload,HelpCircle,RotateCcw,Loader2,X} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {HeaderNameInput} from '@/components/header-name-input';
import {ProfileRail} from '@/components/profile-rail';
import {Checkbox} from '@/components/ui/checkbox';
import {Switch} from '@/components/ui/switch';
import {Badge} from '@/components/ui/badge';
import {Textarea} from '@/components/ui/textarea';
import {TooltipProvider} from '@/components/ui/tooltip';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator,DropdownMenuSub,DropdownMenuSubTrigger,DropdownMenuSubContent} from '@/components/ui/dropdown-menu';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from '@/components/ui/dialog';
import {Toaster} from '@/components/ui/sonner';
import {C,current,installed,filterLabels,resourceLabels,type Profile,type HeaderRow,type Section,type FilterType,type Operation} from '@/lib/model';
import {store,useStore} from '@/lib/store';
import {cn} from '@/lib/utils';

const glyphs:Record<string,string[]>={H:['10001','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],Y:['10001','10001','01010','00100','00100','00100','00100']};
function Wordmark(){return <svg className="wordmark" viewBox="0 0 190 28" fill="currentColor" role="img" aria-label="Headerly">{[...'HEADERLY'].flatMap((l,i)=>glyphs[l].flatMap((line,y)=>[...line].flatMap((v,x)=>v==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r={1.2}/>]:[])))}</svg>}
function perform(fn:()=>unknown){try{const result=fn();if(result instanceof Promise)result.catch(error=>toast.error(error.message))}catch(error){toast.error((error as Error).message)}}
function focusRow(id:string){requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-row-id="${id}"] input[data-field="name"]`)?.focus())}
function RowBoundary({children,className,headerId}:{children:ReactNode;className?:string;headerId?:string}){
  const blur=(e:FocusEvent<HTMLDivElement>)=>{if(!e.currentTarget.contains(e.relatedTarget as Node))store.commit()};
  const key=(e:KeyboardEvent<HTMLDivElement>)=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.target instanceof HTMLInputElement){e.preventDefault();store.commit();e.target.blur()}};
  return <div className={className} data-row-id={headerId} onBlur={blur} onKeyDown={key}>{children}</div>;
}
function FilterItems({onAdd}:{onAdd:(type:FilterType)=>void}){return <>{(Object.keys(filterLabels) as FilterType[]).map(t=><DropdownMenuItem key={t} onSelect={()=>onAdd(t)}>{filterLabels[t]}</DropdownMenuItem>)}</>}

function HeaderEditor({section,h,index,p}:{section:Section;h:HeaderRow;index:number;p:Profile}){
  const {headerNames}=useStore();
  const [open,setOpen]=useState(new URLSearchParams(location.search).get('stage')==='details'&&index===0);
  const [revealed,setRevealed]=useState(false);
  const label=(section==='request'?'请求头':'响应头')+`第 ${index+1} 行`;
  const sensitive=C.sensitive(h.name);
  const invalid=!!p.error&&h.enabled&&!!(h.name||h.value)&&(!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(h.name.trim())||p[section].filter(r=>r.enabled&&r.name.toLowerCase()===h.name.toLowerCase()).length>1);
  const update=(field:'name'|'value'|'comment',value:string)=>store.editHeader(section,h.id,field,value);
  const remove=()=>perform(()=>{
    const row=C.clone(h),profileId=p.id;
    store.change((_s,p)=>{p[section]=p[section].filter(r=>r.id!==h.id);if(section==='request'&&!p.request.length)p.request=[C.row()]});
    toast('已删除这一行',{duration:7000,action:{label:'撤销',onClick:()=>perform(()=>store.change(s=>{const p=s.profiles.find(p=>p.id===profileId);if(!p)return;const rows=p[section];if(rows.length===1&&!rows[0].name&&!rows[0].value)rows.pop();rows.splice(index,0,row)}))}});
  });
  return <RowBoundary headerId={h.id} className="header-row py-0.5">
    <div className="header-grid header-main">
      <Checkbox aria-label={'启用'+label} checked={p[section+'On' as 'requestOn'|'responseOn']&&h.enabled} onCheckedChange={value=>perform(()=>store.setRowEnabled(section,h.id,value===true))}/>
      <HeaderNameInput label={label+'名称'} value={h.name} names={headerNames} invalid={invalid} muted={!h.enabled||!p[section+'On' as 'requestOn'|'responseOn']} onChange={value=>update('name',value)} onComplete={store.rememberName}/>
      <div className="relative min-w-0">
        <Input aria-label={label+'值'} type={sensitive&&!revealed?'password':'text'} value={h.op==='remove'?'':h.value} disabled={h.op==='remove'} placeholder={h.op==='remove'?'无需填写':'Header 值'} autoComplete="off" spellCheck={false} className={cn('h-8 bg-white px-2.5 font-mono text-xs',sensitive&&'pr-8',!h.enabled&&'bg-muted text-muted-foreground')} onChange={e=>update('value',e.target.value)}/>
        {sensitive&&h.op!=='remove'&&<Button type="button" variant="ghost" size="icon-xs" className="absolute right-1 top-1 text-muted-foreground" aria-label={(revealed?'隐藏':'显示')+label+'值'} onClick={()=>setRevealed(!revealed)}>{revealed?<EyeOff/>:<Eye/>}</Button>}
      </div>
      <Button variant="ghost" size="icon-xs" aria-label={label+'更多操作'} aria-expanded={open} className={cn('text-muted-foreground',open&&'bg-accent text-foreground')} onClick={()=>setOpen(!open)}><MoreHorizontal/></Button>
    </div>
    {(h.comment||h.op!=='set')&&<div className="ml-6 mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">{h.op!=='set'&&<Badge variant="outline" className="rounded-sm px-1.5 py-0 font-mono text-[9px] uppercase">{h.op}</Badge>}{h.comment&&<span className="truncate">{h.comment}</span>}</div>}
    {open&&<div className="row-tools ml-6 mt-2 rounded-lg border bg-muted/50 p-3">
      <div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">操作</span><Select value={h.op} onValueChange={value=>perform(()=>store.change((_s,p)=>{p[section].find(r=>r.id===h.id)!.op=value as Operation}))}>
        <SelectTrigger aria-label={label+'操作'} size="sm" className="h-8 flex-1 bg-white text-xs"><SelectValue/></SelectTrigger>
        <SelectContent position="popper" sideOffset={4}><SelectItem value="set">设置 / 覆盖</SelectItem><SelectItem value="append">追加</SelectItem><SelectItem value="remove">移除字段</SelectItem></SelectContent>
      </Select><Button variant="ghost" size="icon-xs" aria-label="收起行操作" onClick={()=>setOpen(false)}><X/></Button></div>
      <Input aria-label={label+'备注'} value={h.comment} onChange={e=>update('comment',e.target.value)} placeholder="添加备注（可选）" maxLength={200} className="mt-2.5 h-8 bg-white text-xs"/>
      <Button variant="ghost" size="sm" className="mt-2 -ml-2 h-7 text-xs text-destructive hover:bg-destructive/5 hover:text-destructive" aria-label={'删除'+label} onClick={remove}><Trash2 className="size-3.5"/>删除这一行</Button>
    </div>}
  </RowBoundary>;
}
function selection(rows:{enabled:boolean}[],enabled:boolean):boolean|'indeterminate'{
  const count=enabled?rows.filter(row=>row.enabled).length:0;
  return !count?false:count===rows.length?true:'indeterminate';
}
function HeaderSection({section,p}:{section:Section;p:Profile}){
  const title=section==='request'?'请求头':'响应头',group=section+'On' as 'requestOn'|'responseOn';
  return <section className="section mb-4">
    <div className="mb-3 flex items-center justify-between"><label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium"><Checkbox aria-label={'全选'+title} checked={selection(p[section],p[group])} onCheckedChange={value=>perform(()=>store.setAll(section,value===true))}/>{title}<Badge variant="secondary" className="h-4.5 min-w-4.5 justify-center rounded-sm px-1 font-mono text-[10px] font-normal">{p[section].filter(h=>h.name).length}</Badge></label></div>
    <div className="header-grid mb-1 text-[11px] text-muted-foreground"><span/><span>名称</span><span>值</span><span/></div>
    <div className="space-y-0.5">{p[section].map((h,index)=><HeaderEditor key={h.id} {...{h,index,p,section}}/>)}</div>
  </section>;
}
function Filters({p,onAdd}:{p:Profile;onAdd:(type:FilterType)=>void}){return <section className="section mb-3">
  <div className="mb-2 flex items-center justify-between"><label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium"><Checkbox aria-label="全选过滤器" checked={selection(p.filters,p.filtersOn)} onCheckedChange={checked=>perform(()=>store.setAll('filters',checked===true))}/>过滤器<Badge variant="secondary" className="h-4.5 rounded-sm px-1 font-mono text-[10px] font-normal">{p.filters.length}</Badge></label><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-xs" aria-label="添加过滤器"><Plus/></Button></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4}><FilterItems onAdd={onAdd}/></DropdownMenuContent></DropdownMenu></div>
  {p.filters.map((f,i)=><RowBoundary key={f.id} className="filter-grid py-1">
    <Checkbox aria-label={`启用过滤器 ${i+1}`} checked={p.filtersOn&&f.enabled} onCheckedChange={checked=>perform(()=>store.setRowEnabled('filters',f.id,checked===true))}/>
    <span className={cn('text-[10px] text-muted-foreground',f.type==='exclude'&&'text-destructive')}>{filterLabels[f.type]}</span>
    {f.type==='include'||f.type==='exclude'?<Input aria-label={`过滤器 ${i+1} 内容`} value={f.value} placeholder="https://api.example.com/*" className="h-8 bg-white px-2 text-[11px]" spellCheck={false} onChange={e=>store.change((_s,p)=>{p.filters.find(row=>row.id===f.id)!.value=e.target.value},'draft')}/>:<Select value={f.value} onValueChange={value=>perform(()=>store.change((_s,p)=>{p.filters.find(row=>row.id===f.id)!.value=value}))}><SelectTrigger aria-label={`过滤器 ${i+1} 内容`} size="sm" className="h-8 w-full bg-white text-xs"><SelectValue/></SelectTrigger><SelectContent position="popper">{(f.type==='method'?C.METHODS:C.RESOURCES).map(v=><SelectItem key={v} value={v}>{resourceLabels[v]||v}</SelectItem>)}</SelectContent></Select>}
    <Button variant="ghost" size="icon-xs" aria-label={`删除过滤器 ${i+1}`} className="text-muted-foreground" onClick={()=>perform(()=>store.change((_s,p)=>{p.filters=p.filters.filter(row=>row.id!==f.id)}))}><X/></Button>
  </RowBoundary>)}
</section>}

type Screen='main'|'import'|'export'|'help';
type Modal='rename'|'delete'|'reset'|null;
export function App(){
  const view=useStore(),{state,editing,applying,error}=view,p=current(state);
  const [screen,setScreen]=useState<Screen>('main'),[modal,setModal]=useState<Modal>(null),[name,setName]=useState(''),[data,setData]=useState(''),[formError,setFormError]=useState('');
  const textarea=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{void store.init()},[]);
  const count=p.committed.request.length+p.committed.response.length;
  const status=error||(applying?'正在应用到浏览器…':editing?'编辑中 · 按 Enter 应用':p.error?'更改未应用 · 已保留上次有效配置':state.paused?'已暂停 · 编辑仍会保存':count?`${count} 项修改已应用`:'');
  const scope=p.tabOnly?`仅当前标签页${p.committed.filters.length?' · '+p.committed.filters.length+' 条过滤':''}`:p.committed.filters.length?`${p.committed.filters.length} 条过滤条件`:'所有网站';
  const add=(section:Section)=>perform(()=>focusRow(store.addHeader(section)));
  const addFilter=(type:FilterType)=>perform(()=>{
    const id=C.id();store.change((_s,p)=>{if(p.filters.length>=50)throw Error('最多 50 条过滤条件。');p.filters.push({id,type,value:type==='method'?'GET':type==='resource'?'xmlhttprequest':'',enabled:true})});
    requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[aria-label="过滤器 ${current(store.snapshot().state).filters.length} 内容"]`)?.focus());
  });
  const go=(screen:Screen)=>{store.commit();setFormError('');setScreen(screen);if(screen==='export')setData(store.export());if(screen==='import')setData('')};
  const openModal=(value:Modal)=>{store.commit();setName(p.name);setFormError('');setModal(value)};
  const confirm=()=>perform(()=>{
    if(modal==='rename'){if(!name.trim()){setFormError('请输入配置名称。');return}store.change((_s,p)=>{p.name=name.trim()},'save')}
    if(modal==='delete')store.change(s=>{s.profiles=s.profiles.filter(x=>x.id!==s.active);if(!s.profiles.length)s.profiles=[C.profile('默认配置')];s.active=s.profiles[0].id});
    if(modal==='reset')store.change(s=>{Object.assign(s,C.fresh())});
    setModal(null);
  });
  if(!view.ready)return <div className="flex h-full items-center justify-center gap-2 p-6 text-sm text-muted-foreground">{error||<><Loader2 className="size-4 animate-spin"/>正在载入配置…</>}</div>;
  return <TooltipProvider delayDuration={500}><div id="app" className="flex h-full flex-col">
    {screen==='main'?<>
      <header className="head flex h-14 shrink-0 items-center justify-between border-b px-4"><Wordmark/><div className="flex items-center gap-2.5"><span id="head-state" className="text-[11px] text-muted-foreground">{applying?'更新中':state.paused?'已暂停':'已开启'}</span><Switch aria-label={state.paused?'恢复全部修改':'暂停全部修改'} checked={!state.paused} onCheckedChange={value=>perform(()=>store.change(s=>{s.paused=!value}))} className="data-[state=checked]:bg-destructive"/><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="更多操作" className="text-muted-foreground"><MoreHorizontal/></Button></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={8} className="w-48"><DropdownMenuItem onSelect={()=>go('export')}><Download/>导出当前配置…</DropdownMenuItem><DropdownMenuItem onSelect={()=>go('import')}><Upload/>导入配置…</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>go('help')}><HelpCircle/>使用说明</DropdownMenuItem><DropdownMenuItem variant="destructive" onSelect={()=>openModal('reset')}><RotateCcw/>重置全部配置</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></header>
      <div className="workspace flex min-h-0 flex-1">
        <ProfileRail profiles={state.profiles} active={state.active} onSelect={id=>{if(id!==state.active){store.commit();perform(()=>store.change(s=>{s.active=id}))}}} onNew={()=>perform(()=>focusRow(store.newProfile()))}/>
        <div className="editor-pane flex min-w-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pb-3 pt-3"><div className="mb-2 flex h-8 items-center justify-between gap-2"><h1 className="truncate text-sm font-semibold" title={p.name}>{p.name}</h1><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-xs" aria-label="配置操作" className="text-muted-foreground"><MoreHorizontal/></Button></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={4} className="w-48"><DropdownMenuItem onSelect={()=>openModal('rename')}><Pencil/>重命名…</DropdownMenuItem><DropdownMenuItem onSelect={()=>perform(()=>store.change((s,p)=>{if(s.profiles.length>=20)throw Error('最多 20 份配置');const next=C.clone(p);next.id=C.id();next.name=next.name.slice(0,47)+' 副本';for(const section of ['request','response','filters'] as const)next[section].forEach(h=>h.id=C.id());s.profiles.push(next);s.active=next.id}))}><Copy/>复制当前配置</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" onSelect={()=>openModal('delete')}><Trash2/>删除当前配置…</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
      <div className="flex items-center justify-between gap-2"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="secondary" size="xs" className="max-w-64 text-[11px] font-normal"><Globe2/><span id="profile-summary" className="truncate">{scope}</span><ChevronDown/></Button></DropdownMenuTrigger><DropdownMenuContent align="start" sideOffset={6}><DropdownMenuLabel>添加过滤条件</DropdownMenuLabel><FilterItems onAdd={addFilter}/></DropdownMenuContent></DropdownMenu><Button variant={p.tabOnly?'secondary':'ghost'} size="xs" aria-label={p.tabOnly?'取消当前标签页限定':'仅当前标签页'} aria-pressed={p.tabOnly} className={cn('text-[11px] font-normal',p.tabOnly?'text-foreground':'text-muted-foreground')} onClick={()=>perform(()=>store.toggleTab())}><PanelTop/>当前标签页{p.tabOnly&&<Check/>}</Button></div></div>
      <div className="mx-3 border-t"/>
      <main id="scroll" className="popup-scroll min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-2">
        <HeaderSection section="request" p={p}/>{p.response.length>0&&<HeaderSection section="response" p={p}/>} {p.filters.length>0&&<Filters p={p} onAdd={addFilter}/>}
      </main>
      {(p.error||error)&&<div id="error" role="alert" className="mx-3 mb-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-[11px] leading-relaxed text-destructive">{error||p.error}</div>}
      <div className="action-dock flex shrink-0 items-center gap-2 border-t px-3 py-3"><Button size="sm" aria-label="＋ 添加请求头" onClick={()=>add('request')} className="text-xs"><Plus className="size-3.5"/>添加请求头</Button><DropdownMenu><DropdownMenuTrigger asChild><Button size="sm" variant="outline" className="bg-background text-xs" aria-label="更多添加 ⌄">更多添加<ChevronDown className="size-3.5"/></Button></DropdownMenuTrigger><DropdownMenuContent align="start" side="top" sideOffset={6} className="w-44"><DropdownMenuItem onSelect={()=>add('response')}>响应头</DropdownMenuItem><DropdownMenuSub><DropdownMenuSubTrigger>过滤条件</DropdownMenuSubTrigger><DropdownMenuSubContent><FilterItems onAdd={addFilter}/></DropdownMenuSubContent></DropdownMenuSub></DropdownMenuContent></DropdownMenu></div>
      <span id="status" role="status" className="sr-only">{status}</span>
        </div>
      </div>
    </>:<>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3"><Button variant="ghost" size="icon-sm" aria-label="返回编辑器" onClick={()=>go('main')}><ArrowLeft/></Button><h1 className="text-sm font-semibold">{screen==='help'?'使用说明':screen==='import'?'导入配置':'导出当前配置'}</h1></header>
      <main className="popup-scroll min-h-0 flex-1 overflow-y-auto p-4">{screen==='help'?<Help/>:<>
        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">{screen==='import'?'粘贴 Headerly JSON。导入后全局暂停，确认内容后恢复。':'敏感值已移除，对应行已停用。选中下方文本后复制备份。'}</p>
        <label className="mb-2 block text-xs font-medium" htmlFor="data-json">JSON · Headerly schema 4</label><Textarea ref={textarea} id="data-json" aria-label="配置 JSON" value={data} readOnly={screen==='export'} onChange={e=>setData(e.target.value)} className="h-72 resize-none bg-white font-mono text-xs leading-relaxed"/>
        {formError&&<p role="alert" className="mt-2 text-xs text-destructive">{formError}</p>}<p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">标签页绑定不会导出。暂不支持 ModHeader JSON 格式。</p>
      </>}</main>
      <footer className="flex shrink-0 justify-end gap-2 border-t p-4"><Button variant="outline" size="sm" onClick={()=>go('main')}>返回</Button>{screen!=='help'&&(screen==='export'?<Button size="sm" onClick={()=>{textarea.current?.focus();textarea.current?.select();toast('已选中，按 Ctrl / Cmd + C 复制')}}>选中 JSON</Button>:<Button size="sm" onClick={()=>{try{store.import(data);go('main');toast('已导入，全部修改保持暂停')}catch(error){setFormError((error as Error).message)}}}>导入并暂停</Button>)}</footer>
    </>}
    <Dialog open={modal!==null} onOpenChange={open=>{if(!open)setModal(null)}}><DialogContent className="max-w-[392px] gap-5 p-5"><DialogHeader className="text-left"><DialogTitle className="text-base">{modal==='rename'?'重命名配置':modal==='delete'?'删除当前配置？':'重置全部配置？'}</DialogTitle><DialogDescription className="text-xs leading-relaxed">{modal==='rename'?'名称只用于识别和切换，不影响 Header。':modal==='delete'?'删除后切换到剩余配置。删除最后一份会恢复空白默认配置。':'全部配置与当前修改将清空，回到默认配置。'}</DialogDescription></DialogHeader>{modal==='rename'&&<Input aria-label="配置名称" value={name} maxLength={50} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)confirm()}} className="text-sm"/>}{formError&&<p className="text-xs text-destructive">{formError}</p>}<DialogFooter className="flex-row justify-end"><Button variant="outline" size="sm" onClick={()=>setModal(null)}>取消</Button><Button size="sm" variant={modal==='rename'?'default':'destructive'} onClick={confirm}>{modal==='rename'?'保存名称':modal==='reset'?'确认重置':'确认删除'}</Button></DialogFooter></DialogContent></Dialog>
  </div><Toaster position="bottom-center" offset={92} closeButton toastOptions={{className:'!text-xs',style:{width:400}}}/></TooltipProvider>;
}
function Help(){return <div className="space-y-5 text-xs leading-relaxed">
  {[['直接编辑','填写名称和值，按 Enter 或离开整行自动应用。仅影响后续网络请求；已有页面请手动刷新。'],['开关与范围','分区勾选用于全选或取消全选，部分选中显示半选。当前标签页绑定真实网页；关闭该标签页自动暂停。包含条件满足任一项，排除优先。'],['行操作','设置 / 覆盖、追加或移除字段。空值表示空字符串；不支持的追加会报错并保留旧配置。'],[installed?'保存与隐私':'网页预览',installed?'普通配置只保存在本机。Authorization、Cookie、名称含 Token / API Key / Secret 的值仅保留当前浏览器会话，重启后清空并停用对应行。不上传配置和请求数据。':'当前网页只模拟交互。安装扩展后才能修改真实请求。'],['生效边界','支持 HTTP / HTTPS，受保护页面不生效。缓存与网页 Service Worker 直接返回的内容不一定经过网络。过滤的是请求地址，不是地址栏。']].map(([title,body])=><section key={title}><h2 className="mb-1.5 font-medium">{title}</h2><p className="text-muted-foreground">{body}</p></section>)}
</div>}
