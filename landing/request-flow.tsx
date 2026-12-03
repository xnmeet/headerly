import {useEffect, useRef, useState} from 'react';
import {Pause, Play} from 'lucide-react';
import {FlowDiagram} from './flow-diagram';
import './request-flow.css';

type Mode = 'set' | 'append' | 'remove' | 'cookie' | 'response' | 'filter';
const choices: {id: Mode; en: string; zh: string}[] = [
  {id:'set',en:'Set',zh:'设置'}, {id:'append',en:'Append',zh:'追加'},
  {id:'remove',en:'Remove',zh:'移除'}, {id:'cookie',en:'Cookie',zh:'Cookie'},
  {id:'response',en:'Response',zh:'响应'}, {id:'filter',en:'Filters',zh:'过滤'},
];

export function RequestFlow({zh}: {zh: boolean}) {
  const tr = (en: string, cn: string) => zh ? cn : en;
  const [mode, setMode] = useState<Mode>('set');
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [matched, setMatched] = useState(false);
  const [compact,setCompact]=useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const section = useRef<HTMLElement>(null);
  const clock = useRef(0);
  const bypass = !enabled || (mode === 'filter' && !matched);
  const response = mode === 'response';
  const name = mode === 'cookie' ? 'Cookie' : response ? 'Cache-Control' : mode === 'append' ? 'Accept-Language' : mode === 'remove' ? 'X-Debug' : 'X-Environment';
  const before = mode === 'cookie' ? 'cart=demo' : response ? 'max-age=3600' : mode === 'append' ? 'en-US' : mode === 'remove' ? 'true' : 'production';
  const after = bypass ? before : mode === 'cookie' ? 'cart=demo; preview=1' : response ? 'no-store' : mode === 'append' ? 'en-US, zh-CN' : mode === 'remove' ? tr('removed', '已移除') : 'staging';
  const verb = bypass ? tr('Pass through', '原样通过') : mode === 'remove' ? tr('Remove', '移除') : mode === 'append' || mode === 'cookie' ? tr('Append', '追加') : tr('Replace', '替换');

  useEffect(()=>{const media=matchMedia('(max-width: 620px)');const sync=()=>setCompact(media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync)},[]);
  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const paths = [...root.querySelectorAll<SVGPathElement>('[data-route]')];
    const packets = [...root.querySelectorAll<SVGGElement>('[data-packet]')];
    const layers=[...root.querySelectorAll<SVGGElement>('[data-float]')];
    const lengths = paths.map(path => path.getTotalLength());
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, frame = 0, previous = 0;
    const paint = () => {
      packets.forEach(packet => {
        const route = Number(packet.dataset.routeIndex);
        const phase = Number(packet.dataset.phase);
        const progress = ((clock.current / 7600) + phase) % 1;
        const point = paths[route].getPointAtLength(progress * lengths[route]);
        const next = paths[route].getPointAtLength(Math.min(lengths[route], progress * lengths[route] + 1));
        const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
        packet.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
        const changed = !bypass && progress > .5 && route === (response ? 1 : 0);
        const color=changed?'#f4f2ff':'#9d9fae';
        packet.setAttribute('fill',color);packet.style.color=color;
        packet.setAttribute('opacity', String(Math.min(1, progress * 15, (1 - progress) * 15)));
      });
      layers.forEach((layer,i)=>layer.setAttribute('transform',`translate(0 ${Math.sin(clock.current/2100+i*.9)*5})`));
    };
    const tick = (now: number) => {
      if (previous) clock.current += Math.min(now - previous, 64);
      previous = now; paint(); frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame); previous = 0;
      if (visible && playing && !motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
      else paint();
    };
    const observer = new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; sync();}, {threshold: .1});
    if (section.current) observer.observe(section.current);
    motion.addEventListener('change', sync); document.addEventListener('visibilitychange', sync); paint();
    return () => {cancelAnimationFrame(frame); observer.disconnect(); motion.removeEventListener('change', sync); document.removeEventListener('visibilitychange', sync);};
  }, [playing, bypass, response, compact]);

  return <section ref={section} id="request-flow" className="request-flow wrap" aria-labelledby="flow-title">
    <div className="flow-heading"><div><h2 id="flow-title">{zh ? <><span>让每一次请求，</span><span>如你所愿。</span></> : 'Every request. Reshaped.'}</h2><p>{tr('From the original request to exactly what you need.','从原始请求，到你需要的结果。')}</p></div><button className="flow-motion-toggle" aria-label={playing ? tr('Pause animation', '暂停动画') : tr('Play animation', '播放动画')} onClick={() => setPlaying(v => !v)}>{playing ? <Pause size={15}/> : <Play size={15}/>}</button></div>
    <div className="flow-selector" role="group" aria-label={tr('Choose a capability', '选择演示能力')}>{choices.map(choice => <button key={choice.id} aria-pressed={mode === choice.id} onClick={() => setMode(choice.id)}>{zh ? choice.zh : choice.en}</button>)}</div>
    <FlowDiagram svgRef={svg} compact={compact} zh={zh} name={name} before={before} after={after} verb={verb} bypass={bypass} enabled={enabled} response={response} mode={mode}/>
    <div className="flow-controls"><span className="flow-rule-description" aria-live="polite">{mode==='filter'?tr('Only matching requests are changed.','仅修改命中过滤条件的请求。'):response?tr('Response headers are changed on the way back.','响应返回浏览器时修改响应头。'):mode==='remove'?tr('Remove the header before the request leaves.','发送请求前移除指定 Header。'):mode==='append'?tr('Keep the original value and append another.','保留原值，追加新的内容。'):mode==='cookie'?tr('Append a Cookie to the outgoing request.','为发出的请求追加 Cookie。'):tr('Replace a header before the request leaves.','发送请求前替换指定 Header。')}</span><div className="traffic-settings">{mode==='filter'&&<button className="traffic-filter" aria-pressed={matched} onClick={()=>setMatched(v=>!v)}>{matched?tr('Matched URL','命中 URL'):tr('Excluded URL','排除 URL')}</button>}<button className={`switch ${enabled?'on':''}`} role="switch" aria-checked={enabled} aria-label={tr('Enable flow rules','启用流程演示规则')} onClick={()=>setEnabled(v=>!v)}><span/></button></div></div>
    <p className="traffic-note">{tr('Simulated traffic. Real requests stay untouched.','模拟流量，不会修改实际请求。')}</p>
  </section>;
}
