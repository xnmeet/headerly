import {X} from 'lucide-react';
import {t} from '@/lib/i18n';
import {useOpeningMode,setOpeningMode,closeOverlay,isOverlay,type OpeningMode} from '@/lib/opening';
import {DropdownMenuSub,DropdownMenuSubTrigger,DropdownMenuSubContent,DropdownMenuRadioGroup,DropdownMenuRadioItem} from './ui/dropdown-menu';
import {IconButton} from './icon-button';
export function OpeningModeMenu({onError}:{onError:(error:Error)=>void}){
  const mode=useOpeningMode();
  return <DropdownMenuSub><DropdownMenuSubTrigger>{t('Opening mode')}</DropdownMenuSubTrigger><DropdownMenuSubContent><DropdownMenuRadioGroup value={mode} onValueChange={value=>void setOpeningMode(value as OpeningMode).catch(onError)}><DropdownMenuRadioItem value="popup">{t('Browser popup')}</DropdownMenuRadioItem><DropdownMenuRadioItem value="overlay">{t('Page overlay')}</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuSubContent></DropdownMenuSub>;
}
export function OverlayClose(){return isOverlay?<IconButton tip={t('Close panel')} aria-label={t('Close panel')} variant="ghost" size="icon-sm" className="overlay-close size-6 text-muted-foreground" onClick={()=>void closeOverlay()}><X className="size-3.5"/></IconButton>:null}
