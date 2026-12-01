import type {ComponentProps} from 'react';
import {t} from '@/lib/i18n';
import {Button} from '@/components/ui/button';
import {Tooltip,TooltipTrigger,TooltipContent} from '@/components/ui/tooltip';

type Props=ComponentProps<typeof Button>&{tip:string};
export function IconButton({tip,...props}:Props){
  return <Tooltip><TooltipTrigger asChild><Button {...props}/></TooltipTrigger>
    <TooltipContent sideOffset={5} collisionPadding={8} className="max-w-48 px-2 py-1 text-[10px] leading-4">{t(tip)}</TooltipContent>
  </Tooltip>;
}
