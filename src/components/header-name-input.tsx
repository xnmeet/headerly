import {t} from '@/lib/i18n';
import {useId,useRef,useState,useEffect} from 'react';
import {Popover} from 'radix-ui';
import {Check} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {cn} from '@/lib/utils';
import {floatingLayout} from './ui/floating-layout';

type Props={value:string;names:string[];label:string;invalid:boolean;muted:boolean;onChange:(value:string)=>void;onComplete:(value:string)=>void};
export function HeaderNameInput({value,names,label,invalid,muted,onChange,onComplete}:Props){
  const id=useId(),input=useRef<HTMLInputElement>(null),anchor=useRef<HTMLDivElement>(null);
  const completed=useRef<string|null>(null);
  const complete=(name:string)=>{if(completed.current!==name){completed.current=name;onComplete(name)}};
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(-1);
  const matches=names.filter(name=>name.toLowerCase().includes(query.trim().toLowerCase()));
  const visible=open&&matches.length>0;
  const show=()=>{setQuery('');setActive(-1);setOpen(names.length>0)};
  const select=(name:string)=>{onChange(name);complete(name);setOpen(false);setActive(-1);input.current?.focus()};
  useEffect(()=>{if(visible&&active>=0)document.getElementById(`${id}-${active}`)?.scrollIntoView({block:'nearest'})},[active,id,visible]);
  return <Popover.Root open={visible} onOpenChange={setOpen}>
    <Popover.Anchor asChild><div ref={anchor} className="relative min-w-0">
      <Input ref={input} data-field="name" role="combobox" aria-label={t(label)} aria-invalid={invalid} aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={visible} aria-controls={visible?id:undefined} aria-activedescendant={visible&&active>=0&&matches[active]?`${id}-${active}`:undefined}
        value={value} placeholder={t("Name")} autoComplete="off" autoCapitalize="none" spellCheck={false}
        className={cn('h-7 bg-field px-2.5 font-mono text-xs',muted&&'bg-muted text-muted-foreground')}
        onFocus={()=>{completed.current=null;if(names.length)show()}}
        onClick={()=>{if(!open)show()}}
        onChange={e=>{completed.current=null;onChange(e.target.value);setQuery(e.target.value);setActive(-1);setOpen(names.length>0)}}
        onBlur={()=>{complete(value);setOpen(false)}}
        onKeyDown={e=>{
          if(e.nativeEvent.isComposing)return;
          if(e.key==='ArrowDown'||e.key==='ArrowUp'){
            if(!names.length)return;
            e.preventDefault();e.stopPropagation();
            if(!open){show();if(names.length)setActive(e.key==='ArrowDown'?0:names.length-1);return}
            if(matches.length)setActive(i=>e.key==='ArrowDown'?(i+1)%matches.length:(i<=0?matches.length:i)-1);
          }else if(e.key==='Enter'&&open&&active>=0&&matches[active]){e.preventDefault();e.stopPropagation();select(matches[active])}
          else if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false)}
          else if(e.key==='Tab'||e.key==='Enter'){if(e.key==='Enter')complete(value);setOpen(false)}
        }}/>
    </div></Popover.Anchor>
    <Popover.Portal><Popover.Content data-slot="header-history-content" align="start" sideOffset={floatingLayout.triggerGap} collisionPadding={floatingLayout.collisionPadding}
      onOpenAutoFocus={e=>e.preventDefault()} onCloseAutoFocus={e=>e.preventDefault()}
      onInteractOutside={e=>{if(anchor.current?.contains(e.target as Node))e.preventDefault()}}
      className="z-50 w-[max(12.5rem,var(--radix-popover-trigger-width))] max-w-[calc(100vw-24px)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none">
      <div className="px-2 py-1 text-[10px] text-muted-foreground">{t("Recent")}</div>
      <div id={id} role="listbox" aria-label={t("Recent header names")} className="max-h-[168px] overflow-y-auto">
        {matches.map((name,i)=><div data-slot="header-history-item" key={name.toLowerCase()} id={`${id}-${i}`} role="option" aria-selected={i===active} title={name}
          className={cn('flex h-[26px] cursor-pointer items-center gap-1.5 rounded-sm px-2 font-mono text-[11px]',i===active&&'bg-accent')}
          onMouseEnter={()=>setActive(i)} onMouseDown={e=>e.preventDefault()} onClick={()=>select(name)}>
          <span className="flex-1 truncate">{name}</span>{name.toLowerCase()===value.trim().toLowerCase()&&<Check className="size-3 shrink-0"/>}
        </div>)}
      </div>
    </Popover.Content></Popover.Portal>
  </Popover.Root>;
}
