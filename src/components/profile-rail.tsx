import {useEffect,useRef} from 'react';
import {Plus} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Tooltip,TooltipTrigger,TooltipContent} from '@/components/ui/tooltip';
import {cn} from '@/lib/utils';
import type {Profile} from '@/lib/model';

type Props={profiles:Profile[];active:string;onSelect:(id:string)=>void;onNew:()=>void};
export function ProfileRail({profiles,active,onSelect,onNew}:Props){
  const nav=useRef<HTMLElement>(null);
  useEffect(()=>{nav.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'})},[active]);
  return <aside className="flex w-14 shrink-0 flex-col items-center justify-center px-2">
    <div className="profile-rail flex max-h-full w-11 flex-col gap-1 rounded-full border bg-white p-1 shadow-sm">
      <nav ref={nav} aria-label="配置" className="min-h-0 overflow-y-auto [scrollbar-width:none]" onKeyDown={e=>{
        if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        const buttons=[...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')],index=buttons.indexOf(document.activeElement as HTMLButtonElement);
        if(index<0)return;e.preventDefault();
        buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
      }}>
        <div className="flex flex-col items-center gap-1">{profiles.map((profile,index)=><Tooltip key={profile.id}>
          <TooltipTrigger asChild><Button variant="ghost" size="icon-sm" data-profile-id={profile.id} aria-label={`切换配置：${profile.name}`} aria-pressed={profile.id===active}
            className={cn('size-8 shrink-0 text-[10px] font-medium',profile.id===active?'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground':'text-muted-foreground')}
            onClick={()=>onSelect(profile.id)}>{/^配置 \d+$/.test(profile.name)?`P${index+1}`:[...profile.name].slice(0,2).join('')}</Button></TooltipTrigger>
          <TooltipContent side="right" sideOffset={8}>{profile.name}</TooltipContent>
        </Tooltip>)}</div>
      </nav>
      <div className="mx-1 border-t"/>
      <Button variant="ghost" size="icon-sm" aria-label="新建配置" className="size-8 shrink-0 self-center text-muted-foreground" onClick={onNew}><Plus className="size-4"/></Button>
    </div>
  </aside>;
}
