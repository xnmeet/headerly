import {Plus,Trash2,MoreHorizontal,Copy,ArrowUp,ArrowDown,ArrowRight,X} from 'lucide-react';
import {useState} from 'react';
import {C,type Profile} from '@/lib/model';
import {store} from '@/lib/store';
import {t,errorText} from '@/lib/i18n';
import {ConfigGroup} from './config-group';
import {SectionTitle} from './brand';
import {Input} from './ui/input';
import {Checkbox} from './ui/checkbox';
import {IconButton} from './icon-button';
import {Button} from './ui/button';
import {Textarea} from './ui/textarea';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from './ui/select';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter} from './ui/dialog';

type Props={p:Profile;section:'query'|'redirects'|'csp';collapsed:boolean;onToggle:()=>void;onAdd:()=>void;perform:(fn:()=>unknown)=>void};
export function AdvancedRules({p,section,collapsed,onToggle,onAdd,perform}:Props){
  const label=section==='query'?'Query':section==='csp'?'CSP':'Redirect',rows=p[section],on=p[(section+'On') as 'queryOn'|'redirectsOn'|'cspOn'];
  const enabled=on?rows.filter(r=>r.enabled).length:0;
  const [opened,setOpened]=useState<string|null>(null);
  const commit=(event:React.FocusEvent<HTMLDivElement>)=>{if(!event.currentTarget.contains(event.relatedTarget as Node))store.commit()};
  const edit=(id:string,field:string,value:string)=>store.change((_s,p)=>{const row=p[section].find(r=>r.id===id)!;Object.assign(row,{[field]:value})},'draft');
  const buttons=(id:string,index:number)=><div className="flex"><IconButton tip={t('Row actions')} aria-label={t(`${label} ${index+1} actions`)} variant="ghost" size="icon-xs" aria-expanded={opened===id} className={opened===id?'bg-accent':''} onClick={()=>setOpened(opened===id?null:id)}><MoreHorizontal/></IconButton><IconButton tip={t('Delete row')} aria-label={t(`Delete ${label} ${index+1}`)} variant="ghost" size="icon-xs" onClick={()=>perform(()=>store.change((_s,p)=>{if(section==='redirects')p.redirects=p.redirects.filter(r=>r.id!==id);else p[section]=p[section].filter(r=>r.id!==id)}))}><Trash2/></IconButton></div>;
  const tools=(id:string,index:number,comment:string)=><div className="row-tools ml-5 mt-1 rounded-lg border bg-muted/50 p-2">
    {section==='query'&&<Select value={p.query[index].op} onValueChange={value=>perform(()=>store.change((_s,p)=>{p.query.find(r=>r.id===id)!.op=value as 'set'|'remove'}))}><SelectTrigger aria-label={t(`Query ${index+1} operation`)} className="w-full bg-field"><SelectValue>{t(p.query[index].op==='remove'?'Remove':'Set')}</SelectValue></SelectTrigger><SelectContent position="popper">{([['set','Set','Add or replace'],['remove','Remove','Remove this parameter']] as const).map(([value,title,description])=><SelectItem key={value} value={value} textValue={t(title)}><span>{t(title)}</span><span className="ml-2 text-[10px] text-muted-foreground">{t(description)}</span></SelectItem>)}</SelectContent></Select>}
    <Input aria-label={t(`${label} ${index+1} note`)} placeholder={t('Note (optional)')} value={comment} maxLength={200} className="mt-1 bg-field" onChange={e=>edit(id,'comment',e.target.value)}/>
    <div className="mt-1 flex justify-end gap-1"><IconButton tip={t('Duplicate row')} aria-label={t('Duplicate row')} size="icon-xs" variant="ghost" onClick={()=>perform(()=>store.duplicateHeader(section,id))}><Copy/></IconButton><IconButton tip={t('Move up')} aria-label={t('Move up')} size="icon-xs" variant="ghost" disabled={index===0} onClick={()=>perform(()=>store.moveHeader(section,id,-1))}><ArrowUp/></IconButton><IconButton tip={t('Move down')} aria-label={t('Move down')} size="icon-xs" variant="ghost" disabled={index===rows.length-1} onClick={()=>perform(()=>store.moveHeader(section,id,1))}><ArrowDown/></IconButton><IconButton tip={t('Close row actions')} aria-label={t('Close row actions')} size="icon-xs" variant="ghost" onClick={()=>setOpened(null)}><X/></IconButton></div>
  </div>;
  return <div data-rule-section={section}><ConfigGroup label={label} title={<SectionTitle text={label}/>} selectionLabel={'Select all '+label} checked={!enabled?false:enabled===rows.length?true:'indeterminate'} onSelect={value=>perform(()=>store.setAll(section,value))} collapsed={collapsed} onToggle={onToggle} action={<IconButton tip={t('Add')+' '+t(label)} aria-label={t('Add')+' '+t(label)} variant="ghost" size="icon-xs" onClick={onAdd}><Plus/></IconButton>}>
    {section==='csp'&&<p className="mb-2 text-[10px] text-muted-foreground">{t('Replaces the complete response CSP policy.')}</p>}
    <div className="space-y-1">
      {rows.map((r,index)=><div key={r.id} data-row-id={r.id} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'&&e.target instanceof HTMLInputElement&&!e.nativeEvent.isComposing){store.commit();e.target.blur()}}}>
        {section!=='redirects'&&'name' in r?<div className="header-grid">
          <Checkbox checked={on&&r.enabled} aria-label={t(`Enable ${label} ${index+1}`)} onCheckedChange={v=>perform(()=>store.setRowEnabled(section,r.id,v===true))}/>
          <Input aria-label={t(`${label} ${index+1} name`)} placeholder={t(section==='csp'?'Directive · default-src':'Name')} value={r.name} className={!on||!r.enabled?'bg-muted':''} onChange={e=>edit(r.id,'name',e.target.value)}/>
          <Input aria-label={t(`${label} ${index+1} value`)} placeholder={t(r.op==='remove'?'Not required':section==='csp'?"Sources · 'self' https:":'Value')} value={r.op==='remove'?'':r.value} disabled={r.op==='remove'} className={!on||!r.enabled?'bg-muted':''} onChange={e=>edit(r.id,'value',e.target.value)}/>
          {buttons(r.id,index)}
        </div>:'from' in r&&<div className="redirect-main">
          <Checkbox checked={on&&r.enabled} aria-label={t(`Enable Redirect ${index+1}`)} onCheckedChange={v=>perform(()=>store.setRowEnabled('redirects',r.id,v===true))}/>
          <Select value={r.mode||'exact'} onValueChange={value=>perform(()=>store.change((_s,p)=>{p.redirects.find(row=>row.id===r.id)!.mode=value as 'text'|'regex'|'exact'}))}><SelectTrigger aria-label={t(`Redirect ${index+1} match mode`)} className="bg-field w-full px-2 gap-1"><SelectValue>{t(r.mode==='text'?'Text':r.mode==='regex'?'Regex':'Exact')}</SelectValue></SelectTrigger><SelectContent position="popper">{([['text','Text','Replace literal text'],['regex','Regex','RE2 with capture groups'],['exact','Exact','Match the complete URL']] as const).map(([value,title,description])=><SelectItem key={value} value={value} textValue={t(title)}><span>{t(title)}</span><span className="ml-2 text-[10px] text-muted-foreground">{t(description)}</span></SelectItem>)}</SelectContent></Select>
          <Input aria-label={t(`Redirect ${index+1} from`)} placeholder={t(r.mode==='regex'?'From · RE2 pattern':r.mode==='text'?'From · literal text':'Exact source URL (including query)')} value={r.from} className={!on||!r.enabled?'bg-muted':''} onChange={e=>edit(r.id,'from',e.target.value)}/>
          <ArrowRight className="size-3 text-muted-foreground"/>
          <Input aria-label={t(`Redirect ${index+1} to`)} placeholder={t(r.mode==='regex'?'To · use \\1 for group 1':'To · replacement')} value={r.to} className={!on||!r.enabled?'bg-muted':''} onChange={e=>edit(r.id,'to',e.target.value)}/>
          {buttons(r.id,index)}
        </div>}
        {(r.comment||'op' in r&&r.op==='remove')&&<p className="ml-5 mt-1 truncate text-[11px] text-muted-foreground">{'op' in r&&r.op==='remove'?t('Remove')+' · ':''}{r.comment}</p>}
        {opened===r.id&&tools(r.id,index,r.comment||'')}
      </div>)}
    </div>
  </ConfigGroup></div>;
}

export function PasteHeaders({open,onOpenChange,onDone}:{open:boolean;onOpenChange:(value:boolean)=>void;onDone:()=>void}){
  const [text,setText]=useState(''),[section,setSection]=useState<'request'|'response'>('request'),[error,setError]=useState('');
  return <Dialog open={open} onOpenChange={value=>{onOpenChange(value);if(!value){setText('');setError('')}}}><DialogContent className="paste-dialog"><DialogHeader className="gap-1 text-left pr-6"><DialogTitle className="text-sm leading-5">{t('Paste headers')}</DialogTitle><DialogDescription className="text-[11px] leading-4">{t('Name: Value lines or cURL (-H).')}</DialogDescription></DialogHeader>
    <Select value={section} onValueChange={value=>setSection(value as 'request'|'response')}><SelectTrigger aria-label={t('Header direction')} className="bg-field"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="request">{t('Request')}</SelectItem><SelectItem value="response">{t('Response')}</SelectItem></SelectContent></Select>
    <Textarea aria-label={t('Headers to import')} value={text} onChange={e=>setText(e.target.value)} className="paste-editor bg-field font-mono text-xs" placeholder={'X-Environment: staging\nX-Debug: true'}/>
    {error&&<p role="alert" className="text-xs text-destructive">{errorText(error)}</p>}
    <DialogFooter className="flex-row justify-end"><Button size="sm" variant="outline" onClick={()=>onOpenChange(false)}>{t('Cancel')}</Button><Button size="sm" disabled={!text.trim()} onClick={()=>{try{store.pasteHeaders(text,section);setText('');setError('');onOpenChange(false);onDone()}catch(e){setError((e as Error).message)}}}>{t('Add')}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
