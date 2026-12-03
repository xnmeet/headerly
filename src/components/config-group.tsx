import {useId,type ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
import {Checkbox} from '@/components/ui/checkbox';
import {t} from '@/lib/i18n';

type Props={
  title:ReactNode;label:string;selectionLabel:string;checked:boolean|'indeterminate';
  onSelect:(enabled:boolean)=>void;collapsed:boolean;onToggle:()=>void;
  action:ReactNode;summary?:string;children:ReactNode;
};

/** Folding is presentation state only; selection and rule application stay separate. */
export function ConfigGroup({title,label,selectionLabel,checked,onSelect,collapsed,onToggle,action,summary,children}:Props){
  const id=useId();
  return <section className="section config-group" aria-label={t(label)}>
    <div className="config-group-heading">
      <Checkbox aria-label={t(selectionLabel)} checked={checked} onCheckedChange={value=>onSelect(value===true)}/>
      <h2 className="min-w-0"><button type="button" className="config-group-toggle" aria-expanded={!collapsed} aria-controls={id} aria-label={`${t(collapsed?'Expand':'Collapse')} ${t(label)}`} onClick={onToggle}>{title}<ChevronDown className="size-3 shrink-0 text-muted-foreground transition-transform" style={{transform:collapsed?'rotate(-90deg)':undefined}}/></button></h2>
      {collapsed&&summary&&<span className="config-group-summary">{summary}</span>}
      <div className="ml-auto shrink-0">{action}</div>
    </div>
    <div id={id} className="config-group-content" hidden={collapsed}>{children}</div>
  </section>;
}
