import {t} from '@/lib/i18n';
import {useEffect,useRef,useState} from 'react';
import {Plus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {IconButton} from '@/components/icon-button';
import {Tooltip,TooltipTrigger,TooltipContent} from '@/components/ui/tooltip';
import {cn} from '@/lib/utils';
import {Input} from './ui/input';
import type {Profile} from '@/lib/model';

type Props={profiles:Profile[];active:string;onSelect:(id:string)=>void;onNew:()=>void;onDelete:(id:string)=>string|undefined;expanded?:boolean};
function profileLabel(name:string){
  const latin=name.match(/^([a-z][a-z0-9]{0,3})(?=\s|$)/i);
  const words=name.trim().split(/\s+/),last=words[words.length-1];
  const initials=words.length>1?words[0][0]+(/^\d+$/.test(last)?last:last[0]):[...name].slice(0,2).join('');
  return {mark:(latin?latin[1]:initials).slice(0,4).toUpperCase(),caption:latin?name.slice(latin[0].length).trim()||name:name};
}
export function ProfileRail({profiles,active,onSelect,onNew,onDelete,expanded=false}:Props){
  const [search,setSearch]=useState('');
  const visible=expanded?profiles.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())):profiles;
  const nav=useRef<HTMLElement>(null);
  const pendingFocus=useRef<string|undefined>(undefined);
  useEffect(()=>{nav.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'})},[active]);
  useEffect(()=>{
    if(!pendingFocus.current)return;
    const button=[...nav.current!.querySelectorAll<HTMLButtonElement>('[data-profile-id]')].find(el=>el.dataset.profileId===pendingFocus.current);
    pendingFocus.current=undefined;button?.focus({preventScroll:true});button?.scrollIntoView({block:'nearest'});
  },[profiles]);
  return <aside className="profile-stub flex shrink-0 flex-col items-center justify-center">
    {expanded&&<div className="workspace-profile-heading"><div><h2>{t('Profiles')}</h2><IconButton tip={t('New profile')} variant="ghost" size="icon-sm" aria-label={t('New profile')} className="size-6 text-muted-foreground" onClick={onNew}><Plus className="size-3.5"/></IconButton></div><Input aria-label={t('Search profiles')} placeholder={t('Search profiles')} value={search} onChange={e=>setSearch(e.target.value)}/></div>}
    <div className="profile-rail flex min-h-0 max-h-full w-full flex-col items-center">
      <nav ref={nav} aria-label={t("Profiles")} className="min-h-0 overflow-y-auto [scrollbar-width:none]" onKeyDown={e=>{
        if(e.key==='Delete'||e.key==='Backspace'){
          const target=e.target;
          if(!(target instanceof HTMLButtonElement)||!target.dataset.profileId||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.nativeEvent.isComposing)return;
          e.preventDefault();e.stopPropagation();
          // Arrow-key focus alone does not change the selected profile. Never delete a different item.
          if(e.repeat||target.dataset.profileId!==active||profiles.length<=1)return;
          pendingFocus.current=onDelete(active);return;
        }
        if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        const buttons=[...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);
        if(index<0)return;e.preventDefault();
        buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
      }}>
        <div className="flex flex-col items-center gap-2.5">{visible.map(profile=><Tooltip key={profile.id}>
          <TooltipTrigger asChild><Button variant="ghost" size="icon-sm" data-profile-id={profile.id} aria-label={t(`Switch profile: ${profile.name}`)} aria-pressed={profile.id===active} aria-keyshortcuts={profile.id===active&&profiles.length>1?'Delete Backspace':undefined}
            className={cn('profile-choice',profile.id===active&&'is-active')}
            onClick={()=>onSelect(profile.id)}>{!expanded&&<span className="profile-mark">{profileLabel(profile.name).mark}</span>}<span className="profile-caption">{expanded?profile.name:profileLabel(profile.name).caption}</span></Button></TooltipTrigger>
          <TooltipContent side="right" align={expanded?'start':'center'} sideOffset={expanded?4:8} className={expanded?'profile-hover-card':undefined}>
            {expanded?<><span className="profile-hover-name">{profile.name}</span><span className="profile-hover-scope">{t(profile.tabScope?(profile.tabScope.expired?'Selection expired':'Selected scope'):profile.tabOnly?'Current tab only':'All tabs')}</span></>:profile.name}
          </TooltipContent>
        </Tooltip>)}{expanded&&!visible.length&&<p className="p-2 text-xs text-muted-foreground">{t('No matching profiles')}</p>}</div>
      </nav>
      {!expanded&&<><div className="my-3 w-5 shrink-0 border-t"/>
      <IconButton tip={t("New profile")} variant="outline" size="icon-sm" aria-label={t("New profile")} className="size-6 shrink-0 bg-transparent text-muted-foreground shadow-none" onClick={onNew}><Plus className="size-3.5"/></IconButton></>}
    </div>
  </aside>;
}
