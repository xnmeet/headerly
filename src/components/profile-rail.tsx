import {t} from '@/lib/i18n';
import {useEffect,useRef} from 'react';
import {Plus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {IconButton} from '@/components/icon-button';
import {Tooltip,TooltipTrigger,TooltipContent} from '@/components/ui/tooltip';
import {cn} from '@/lib/utils';
import type {Profile} from '@/lib/model';

type Props={profiles:Profile[];active:string;onSelect:(id:string)=>void;onNew:()=>void};
function profileLabel(name:string){
  const latin=name.match(/^([a-z][a-z0-9]{0,3})(?=\s|$)/i);
  const words=name.trim().split(/\s+/),last=words[words.length-1];
  const initials=words.length>1?words[0][0]+(/^\d+$/.test(last)?last:last[0]):[...name].slice(0,2).join('');
  return {mark:(latin?latin[1]:initials).slice(0,4).toUpperCase(),caption:latin?name.slice(latin[0].length).trim()||name:name};
}
export function ProfileRail({profiles,active,onSelect,onNew}:Props){
  const nav=useRef<HTMLElement>(null);
  useEffect(()=>{nav.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'})},[active]);
  return <aside className="profile-stub flex shrink-0 flex-col items-center justify-center">
    <div className="profile-rail flex min-h-0 max-h-full w-full flex-col items-center">
      <nav ref={nav} aria-label={t("Profiles")} className="min-h-0 overflow-y-auto [scrollbar-width:none]" onKeyDown={e=>{
        if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        const buttons=[...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);
        if(index<0)return;e.preventDefault();
        buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
      }}>
        <div className="flex flex-col items-center gap-2.5">{profiles.map(profile=><Tooltip key={profile.id}>
          <TooltipTrigger asChild><Button variant="ghost" size="icon-sm" data-profile-id={profile.id} aria-label={t(`Switch profile: ${profile.name}`)} aria-pressed={profile.id===active}
            className={cn('profile-choice',profile.id===active&&'is-active')}
            onClick={()=>onSelect(profile.id)}><span className="profile-mark">{profileLabel(profile.name).mark}</span><span className="profile-caption">{profileLabel(profile.name).caption}</span></Button></TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>{profile.name}</TooltipContent>
        </Tooltip>)}</div>
      </nav>
      <div className="my-3 w-5 shrink-0 border-t"/>
      <IconButton tip={t("New profile")} variant="outline" size="icon-sm" aria-label={t("New profile")} className="size-6 shrink-0 bg-transparent text-muted-foreground shadow-none" onClick={onNew}><Plus className="size-3.5"/></IconButton>
    </div>
  </aside>;
}
