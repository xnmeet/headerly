import {useEffect, useRef, useState} from 'react';
import {ArrowRight, Globe2, Pause, Play, Server, SlidersHorizontal} from 'lucide-react';
import './request-flow.css';

type Mode = 'set' | 'append' | 'remove' | 'cookie' | 'response' | 'filter';
const choices: {id: Mode; en: string; zh: string}[] = [
  {id:'set',en:'Set',zh:'设置'}, {id:'append',en:'Append',zh:'追加'},
  {id:'remove',en:'Remove',zh:'移除'}, {id:'cookie',en:'Cookie',zh:'Cookie'},
  {id:'response',en:'Response',zh:'响应'}, {id:'filter',en:'Filters',zh:'过滤'},
];
// Paths are symmetric around Headerly, so the midpoint is the transformation boundary.
const outbound = 'M160 224 C270 224 285 136 380 136 S450 224 504 224 L616 224 C670 224 645 136 740 136 S850 224 960 224';
const inbound = 'M960 270 C850 270 835 358 740 358 S670 270 616 270 L504 270 C450 270 475 358 380 358 S270 270 160 270';
const backgroundPaths = [
  'M160 212 C290 212 270 94 380 94 S452 212 504 212 L616 212 C668 212 630 94 740 94 S830 212 960 212',
  'M160 236 C290 236 300 180 380 180 S455 236 504 236 L616 236 C665 236 660 180 740 180 S830 236 960 236',
  'M960 284 C830 284 850 402 740 402 S668 284 616 284 L504 284 C452 284 490 402 380 402 S290 284 160 284',
];

export function RequestFlow({zh}: {zh: boolean}) {
  const tr = (en: string, cn: string) => zh ? cn : en;
  const [mode, setMode] = useState<Mode>('set');
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [matched, setMatched] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const section = useRef<HTMLElement>(null);
  const clock = useRef(0);
  const bypass = !enabled || (mode === 'filter' && !matched);
  const response = mode === 'response';
  const name = mode === 'cookie' ? 'Cookie' : response ? 'Cache-Control' : mode === 'append' ? 'Accept-Language' : mode === 'remove' ? 'X-Debug' : 'X-Environment';
  const before = mode === 'cookie' ? 'cart=demo' : response ? 'max-age=3600' : mode === 'append' ? 'en-US' : mode === 'remove' ? 'true' : 'production';
  const after = bypass ? before : mode === 'cookie' ? 'preview=1' : response ? 'no-store' : mode === 'append' ? 'en-US, zh-CN' : mode === 'remove' ? tr('removed', '已移除') : 'staging';
  const verb = bypass ? tr('Pass through', '原样通过') : mode === 'remove' ? tr('Remove', '移除') : mode === 'append' ? tr('Append', '追加') : tr('Replace', '替换');

  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const paths = [...root.querySelectorAll<SVGPathElement>('[data-route]')];
    const packets = [...root.querySelectorAll<SVGGElement>('[data-packet]')];
    const labels = [...root.querySelectorAll<SVGGElement>('[data-payload]')];
    const lengths = paths.map(path => path.getTotalLength());
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, frame = 0, previous = 0;
    const paint = () => {
      packets.forEach(packet => {
        const route = Number(packet.dataset.routeIndex);
        const phase = Number(packet.dataset.phase);
        const progress = ((clock.current / (route < 2 ? 6400 : 9200)) + phase) % 1;
        const point = paths[route].getPointAtLength(progress * lengths[route]);
        const next = paths[route].getPointAtLength(Math.min(lengths[route], progress * lengths[route] + 1));
        const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
        packet.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
        const changed = !bypass && progress > .5 && route === (response ? 1 : 0);
        packet.setAttribute('fill', changed ? '#ffad4d' : route > 1 ? '#777773' : '#d4d3cc');
        packet.setAttribute('opacity', String(Math.min(1, progress * 15, (1 - progress) * 15)));
      });
      labels.forEach(label => {
        const route = Number(label.dataset.routeIndex);
        const progress = (clock.current / 6400 + .08) % 1;
        const point = paths[route].getPointAtLength(progress * lengths[route]);
        label.setAttribute('transform', `translate(${point.x} ${point.y + (route === 0 ? -27 : 30)})`);
        // Hide inside the processor and near endpoints; the packet remains visible.
        label.setAttribute('opacity', progress > .08 && progress < .92 && (progress < .42 || progress > .58) ? '1' : '0');
        const text = label.querySelector('text');
        if (text) {text.textContent = progress > .5 ? after : before; text.setAttribute('fill', !bypass && progress > .5 ? '#ffbd6b' : '#c6c5be');}
      });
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
  }, [playing, bypass, response, before, after]);

  return <section ref={section} id="request-flow" className="request-flow wrap" aria-labelledby="flow-title">
    <div className="flow-heading"><div><h2 id="flow-title">{zh ? <><span>让每一次请求，</span><span>如你所愿。</span></> : 'Every request. Reshaped.'}</h2><p>{tr('Your traffic moves. Your rules travel with it.', '流量向前，你的规则随行。')}</p></div><button className="flow-motion-toggle" aria-label={playing ? tr('Pause animation', '暂停动画') : tr('Play animation', '播放动画')} onClick={() => setPlaying(v => !v)}>{playing ? <Pause size={15}/> : <Play size={15}/>}</button></div>
    <div className="flow-selector" role="group" aria-label={tr('Choose a capability', '选择演示能力')}>{choices.map(choice => <button key={choice.id} aria-pressed={mode === choice.id} onClick={() => setMode(choice.id)}>{zh ? choice.zh : choice.en}</button>)}</div>
    <div className={`traffic-scene ${bypass ? 'traffic-bypass' : ''}`}>
      <div className="traffic-mobile-end browser-end" aria-hidden="true"><Globe2 size={19}/><span>{tr('Browser', '浏览器')}</span></div>
      <div className="traffic-mobile-end server-end" aria-hidden="true"><Server size={19}/><span>{tr('Server', '服务端')}</span></div>
      <svg ref={svg} className="traffic-svg" viewBox="0 0 1120 480" role="img" aria-labelledby="traffic-title traffic-desc">
        <title id="traffic-title">{tr('Browser, Headerly, server: live traffic animation', '浏览器、Headerly、服务端：流量动态演示')}</title>
        <desc id="traffic-desc">{`${name}: ${before} → ${after}. ${tr('Requests flow to the server above; responses return below.', '上方请求流向服务端，下方响应返回浏览器。')}`}</desc>
        <defs><radialGradient id="traffic-glow"><stop offset="0" stopColor="#ff8a00" stopOpacity=".1"/><stop offset="1" stopColor="#ff8a00" stopOpacity="0"/></radialGradient><filter id="traffic-blur"><feGaussianBlur stdDeviation="3"/></filter></defs>
        <ellipse cx="560" cy="245" rx="220" ry="190" fill="url(#traffic-glow)" className="traffic-glow"/>
        <g fill="none" strokeWidth="1"><path data-route="request" d={outbound} stroke="#53534e"/><path data-route="response" d={inbound} stroke="#53534e"/>{backgroundPaths.map((d,i) => <path key={i} data-route={`background-${i}`} d={d} stroke="#30302e"/>)}</g>
        <g aria-hidden="true">{[0,1,2,3,4].flatMap(route => [0,.33,.66].map(phase => <g key={`${route}-${phase}`} data-packet data-route-index={route} data-phase={phase}><circle r={route < 2 ? 7 : 4} opacity=".3" filter="url(#traffic-blur)"/><rect x="-17" y="-1" width="15" height="2" rx="1" opacity=".3"/><circle r={route < 2 ? 3 : 1.8}/></g>))}</g>
        <g className="traffic-endpoint"><rect x="28" y="183" width="132" height="126" rx="23"/><Globe2 x="80" y="205" width="28" height="28" strokeWidth="1.4"/><text x="94" y="258">{tr('Browser', '浏览器')}</text><text x="94" y="281" className="traffic-small">{tr('Your page', '当前页面')}</text></g>
        <g className="traffic-endpoint"><rect x="960" y="183" width="132" height="126" rx="23"/><Server x="1012" y="205" width="28" height="28" strokeWidth="1.4"/><text x="1026" y="258">{tr('Server', '服务端')}</text><text x="1026" y="281" className="traffic-small">example.com</text></g>
        <g className="traffic-processor"><rect x="496" y="181" width="128" height="132" rx="30" className="traffic-core-ring"/><rect x="504" y="189" width="112" height="116" rx="24"/><SlidersHorizontal x="546" y="210" width="28" height="28" strokeWidth="1.5"/><text x="560" y="264">HEADERLY</text><text x="560" y="285" className="traffic-small">{!enabled ? tr('PAUSED','已暂停') : bypass ? tr('BYPASS','直通') : tr('PROCESSING','规则生效')}</text></g>
        <g className="traffic-direction"><text x="560" y="67">{tr('REQUEST', '请求')} →</text><text x="560" y="435">← {tr('RESPONSE', '响应')}</text></g>
        <g data-payload data-route-index={response ? 1 : 0} className="traffic-payload" aria-hidden="true"><rect x="-73" y="-12" width="146" height="24" rx="12"/><text textAnchor="middle" y="4">{before}</text></g>
        <g className="traffic-annotation"><text x="94" y="150">GET /api/{mode === 'filter' && !matched ? 'health' : 'checkout'}</text><text x="1026" y="340">200 OK</text></g>
      </svg>
    </div>
    <div className="traffic-caption"><div className="traffic-change" aria-live="polite"><span className="traffic-operation">{verb}</span><code>{name}</code><span className="traffic-old">{before}</span><ArrowRight size={14}/><span className={bypass ? 'traffic-unchanged' : 'traffic-new'}>{after}</span></div><div className="traffic-settings">{mode === 'filter' && <button className="traffic-filter" aria-pressed={matched} onClick={() => setMatched(v => !v)}>{matched ? tr('Matched URL', '命中 URL') : tr('Excluded URL', '已排除 URL')}</button>}<button className={`switch ${enabled ? 'on' : ''}`} role="switch" aria-checked={enabled} aria-label={tr('Enable flow rules','启用流程演示规则')} onClick={() => setEnabled(v => !v)}><span/></button></div></div>
    <p className="traffic-note">{mode === 'cookie' ? tr('Replaces the entire Cookie request header. No cookies are stored by this demo.', '替换整个 Cookie 请求头；演示不会写入 Cookie。') : tr('Simulated traffic. Real requests stay untouched.', '模拟流量，不会修改实际请求。')}</p>
  </section>;
}
