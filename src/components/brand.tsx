import {t} from "@/lib/i18n";
const glyphs:Record<string,string[]>={H:['10001','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],Y:['10001','10001','01010','00100','00100','00100','00100']};
export function Wordmark(){return <svg className="wordmark" viewBox="0 0 190 28" fill="currentColor" role="img" aria-label={t("Headerly")}>{[...'HEADERLY'].flatMap((l,i)=>glyphs[l].flatMap((line,y)=>[...line].flatMap((v,x)=>v==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r={1.2}/>]:[])))}</svg>}
const sectionGlyphs:Record<string,string[]>={...glyphs,
  F:['11111','10000','10000','11110','10000','10000','10000'],
  C:['01111','10000','10000','10000','10000','10000','01111'],
  K:['10001','10010','10100','11000','10100','10010','10001'],
  I:['11111','00100','00100','00100','00100','00100','11111'],
  Q:['01110','10001','10001','10001','10101','10010','01101'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  S:['01111','10000','10000','01110','00001','00001','11110'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  P:['11110','10001','10001','11110','10000','10000','10000'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  N:['10001','11001','11001','10101','10011','10011','10001'],
};
export function SectionTitle({text}:{text:'Request'|'Response'|'Cookie'|'Filters'}){
  const localized=t(text);
  if(/[^\x00-\x7f]/.test(localized))return <span data-text-title={text} className="font-sans text-xs font-medium leading-5">{localized}</span>;
  const letters=[...text.toUpperCase()],width=letters.length*24-4;
  return <span className="inline-flex items-center"><span className="sr-only">{text}</span><svg aria-hidden="true" data-dot-title={text} width={width*12/28} height={12} viewBox={`0 0 ${width} 28`} fill="currentColor" className="shrink-0">{letters.flatMap((letter,i)=>sectionGlyphs[letter].flatMap((line,y)=>[...line].flatMap((dot,x)=>dot==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r={1.35}/>]:[])))}</svg></span>;
}
