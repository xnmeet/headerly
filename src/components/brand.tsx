import {t} from "@/lib/i18n";
const glyphs:Record<string,string[]>={H:['10001','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],Y:['10001','10001','01010','00100','00100','00100','00100']};
export function Wordmark(){return <svg className="wordmark" viewBox="0 0 190 28" fill="currentColor" role="img" aria-label={t("Headerly")}>{[...'HEADERLY'].flatMap((l,i)=>glyphs[l].flatMap((line,y)=>[...line].flatMap((v,x)=>v==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r={1.2}/>]:[])))}</svg>}
export function SectionTitle({text}:{text:'Request'|'Response'|'Cookie'|'Filters'|'Query'|'Redirect'|'CSP'}){
  return <span data-text-title={text} className="font-sans text-xs font-semibold leading-5">{t(text)}</span>;
}
