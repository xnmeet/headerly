import type {RefObject} from 'react';

// Original SVG illustration: shared isometric planes, extruded faces, and SVG text.
// Vite's stacked hero is a visual reference; no Vite artwork or runtime is reused.
const plane='M-12-78 Q0-85 12-78 L132-9 Q148 0 132 9 L12 78 Q0 85-12 78 L-132 9 Q-148 0-132-9 Z';
export const flowRoutes=(compact:boolean)=>compact
 ? ['M120 260 L300 364 V516 L480 620','M462 640 L264 526 V382 L102 278']
 : ['M200 290 L334 367 Q350 376 366 367 L550 261 L734 367 Q750 376 766 367 L900 290','M900 318 L766 395 Q750 404 734 395 L550 289 L366 395 Q350 404 334 395 L200 318'];

function BrowserNode(){return <g className="iso-browser">
 <g transform="translate(0 20) scale(.7)"><path d={plane} fill="#222328" stroke="#55575f"/><path d={plane} transform="translate(0 7)" fill="none" stroke="#36383f"/></g>
 <g transform="matrix(1 .55 0 1 -64 -112)">
  <rect x="6" y="7" width="128" height="100" rx="9" fill="#17181c" stroke="#565963"/>
  <rect width="128" height="100" rx="9" fill="url(#flow-window)" stroke="#9799a2"/>
  <path d="M0 23H128" stroke="#666974"/>
  {[12,21,30].map(x=><circle key={x} cx={x} cy="12" r="2" fill="#b2b4bf"/>)}
  <rect x="44" y="8" width="68" height="8" rx="4" fill="#ffffff0c"/>
  <rect x="13" y="36" width="30" height="48" rx="4" fill="#ffffff08"/>
  <path d="M54 39H109M54 50H94M54 66H109M54 77H88" stroke="#888b97" strokeWidth="2" strokeLinecap="round"/>
  <path d="M19 44H35M19 52H29" stroke="#b7bac5" strokeWidth="2" strokeLinecap="round"/>
 </g>
</g>}

function ServerNode(){return <g className="iso-server">
 <g transform="translate(0 24) scale(.7)"><path d={plane} fill="#222328" stroke="#55575f"/></g>
 <path d="M-54-62L0-93L54-62V35L0 66L-54 35Z" fill="#191a20" stroke="#777a84"/>
 <path d="M-54-62L0-31L54-62L0-93Z" fill="url(#flow-metal)" stroke="#858892"/>
 <path d="M0-31V66L54 35V-62Z" fill="#25272e" stroke="#5c5f69"/>
 {[-18,10,38].map(y=><g key={y}><path d={`M-43 ${y-27}L-10 ${y-8}V${y+7}L-43 ${y-12}Z`} fill="#30323a" stroke="#5c5e69"/><path d={`M12 ${y-7}L43 ${y-25}`} stroke="#5a5d68"/><circle cx="-36" cy={y-16} r="2" fill="#e1e2e8"/><path d={`M-28 ${y-12}L-16 ${y-5}`} stroke="#a1a4b0" strokeLinecap="round"/></g>)}
</g>}

function Payload({x,y,title,name,value,changed,compact}:{x:number;y:number;title:string;name:string;value:string;changed:boolean;compact:boolean}){
 return <g transform={`translate(${x} ${y})`} className={`iso-payload ${changed?'is-changed':''}`}>
  <rect width="280" height="112" rx="13" fill="url(#flow-payload)" stroke={changed?'#81848f':'#3a3d46'}/>
  <path d="M16 36H264" stroke="#ffffff0e"/>
  <text x="18" y="23" className="iso-eyebrow">{title}</text>
  <text x="18" y="61" className="iso-key">{name}</text>
  <text x="18" y="88" className="iso-value" fontSize={compact?19:17}>{value}</text>
  {changed&&<path d="M247 19l4 4 8-8" fill="none" stroke="#eeeef5" strokeWidth="1.5"/>}
 </g>
}

type DiagramProps={svgRef:RefObject<SVGSVGElement|null>;compact:boolean;zh:boolean;name:string;before:string;after:string;verb:string;bypass:boolean;enabled:boolean;response:boolean;mode:string};
export function FlowDiagram({svgRef,compact,zh,name,before,after,verb,bypass,enabled,response,mode}:DiagramProps){
 const tr=(en:string,cn:string)=>zh?cn:en;
 const cx=compact?300:550,cy=compact?450:300;
 const browser=compact?'translate(120 260)':'translate(200 290)';
 const server=compact?'translate(480 620)':'translate(900 290)';
 return <svg ref={svgRef} className={`iso-flow ${compact?'iso-compact':''} ${bypass?'iso-bypass':''}`} viewBox={compact?'0 0 600 850':'0 0 1100 580'} role="img" aria-labelledby="traffic-title traffic-desc">
  <title id="traffic-title">{tr('Browser, Headerly, server: request transformation','浏览器、Headerly、服务端：请求处理流程')}</title>
  <desc id="traffic-desc">{`${name}: ${before} → ${after}. ${tr('Headerly applies rules locally. Requests go to the server; responses return to the browser.','Headerly 在本地应用规则，请求发往服务端，响应返回浏览器。')}`}</desc>
  <defs>
   <linearGradient id="flow-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#555762"/><stop offset=".45" stopColor="#2a2c34"/><stop offset="1" stopColor="#17181f"/></linearGradient>
   <linearGradient id="flow-window" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#383a44"/><stop offset="1" stopColor="#202128"/></linearGradient>
   <linearGradient id="flow-rim"><stop stopColor="#42454f"/><stop offset=".5" stopColor="#e0e1eb"/><stop offset="1" stopColor="#555964"/></linearGradient>
   <linearGradient id="flow-payload" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#24252b"/><stop offset="1" stopColor="#17181d"/></linearGradient>
   <radialGradient id="flow-aura"><stop stopColor="#c8c9dd" stopOpacity=".12"/><stop offset="1" stopColor="#c8c9dd" stopOpacity="0"/></radialGradient>
  </defs>
  <ellipse cx={cx} cy={cy+70} rx="240" ry="130" fill="url(#flow-aura)"/>
  {!compact&&<g fill="none" stroke="#ffffff04">{[-2,-1,0,1,2].map(i=><g key={i}><path d={`M${cx-400+i*50} ${cy-50-i*29}l600 346`}/><path d={`M${cx+400-i*50} ${cy-50-i*29}l-600 346`}/></g>)}</g>}
  <g fill="none" strokeWidth="1.2">{flowRoutes(compact).map((d,i)=><path key={i} data-route d={d} stroke={i===(response?1:0)?'#999ba7':'#50535f'} strokeDasharray={bypass?'4 6':undefined}/>)}</g>
  <g aria-hidden="true">{[0,1].flatMap(route=>[.08,.58].map(phase=><g key={`${route}-${phase}`} data-packet data-route-index={route} data-phase={phase}><path d="M-23 0H0" stroke="currentColor" strokeWidth="2" opacity=".2"/><circle r="3"/><circle r="7" opacity=".06"/></g>))}</g>
  <g transform={browser}><BrowserNode/></g>
  <g transform={server}><ServerNode/></g>
  <g transform={`translate(${cx} ${cy})`}>
   <path d={plane} transform="translate(0 44)" fill="#111218" stroke="#343641"/>
   <path d={plane} transform="translate(0 33)" fill="url(#flow-rim)" stroke="#818591"/>
   <path d={plane} transform="translate(0 21)" fill="url(#flow-metal)" stroke="#a1a4b0"/>
   <path d={plane} transform="translate(0 13)" fill="#1d1e25" stroke="#535763"/>
   <g transform="matrix(.866 .5 -.866 .5 0 18)">
    <rect x="-38" y="-38" width="76" height="76" rx="18" fill="#30323c" stroke="#9a9eae"/>
    {Array.from({length:7},(_,y)=>Array.from({length:5},(_,x)=>(x===0||x===4||y===3)?<circle key={`${x}-${y}`} cx={x*9-18} cy={y*7-21} r="2" fill="#e5e6ee"/>:null))}
   </g>
   <g data-float="0"><path d={plane} transform="translate(0 -34)" fill="#17181d" fillOpacity=".2" stroke="#727683" strokeOpacity=".7"/><g transform="matrix(.866 .5 -.866 .5 0 -34)"><text y="38" className="iso-plane-text">{mode==='filter'?tr('URL SCOPE','URL 范围'):tr('HEADER RULE','HEADER 规则')}</text></g></g>
   <g data-float="1"><path d={plane} transform="translate(0 -100) scale(.9)" fill="#17181d" fillOpacity=".12" stroke="#8b8f9b" strokeOpacity=".4"/><g transform="matrix(.866 .5 -.866 .5 0 -100)"><text y="29" className="iso-plane-text">{bypass?tr('BYPASS','原样通过'):verb.toUpperCase()}</text></g></g>
  </g>
  <g className="iso-node-label"><text x={compact?120:200} y={compact?339:378}>{tr('Browser','浏览器')}</text><text x={compact?480:900} y={compact?699:378}>{tr('Server','服务端')}</text><text x={cx} y={cy+155} className="iso-brand">HEADERLY</text><text x={cx} y={cy+179} className="iso-status">{!enabled?tr('Paused','已暂停'):bypass?tr('Request unchanged','请求保持原样'):tr('Rules applied locally','规则在本地生效')}</text></g>
  {!compact&&<g className="iso-route-label"><text transform="translate(322 335) rotate(30)">{tr('REQUEST →','请求 →')}</text><text transform="translate(782 415) rotate(-30)">{tr('← RESPONSE','← 响应')}</text></g>}
  <Payload x={compact?18:60} y={compact?34:430} title={response?tr('BROWSER · AFTER','浏览器 · 处理后'):tr('REQUEST · BEFORE','请求 · 处理前')} name={name} value={response?after:before} changed={response&&!bypass} compact={compact}/>
  <Payload x={compact?302:760} y={compact?724:430} title={response?tr('SERVER · BEFORE','服务端 · 处理前'):tr('SERVER · AFTER','服务端 · 处理后')} name={name} value={response?before:after} changed={!response&&!bypass} compact={compact}/>
 </svg>
}
