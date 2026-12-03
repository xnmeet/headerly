import {useEffect,useRef,useState} from 'react';
import {Check,ChevronDown,Globe2,Share2,LockKeyhole,PanelsTopLeft,MousePointer2,Maximize2,SlidersHorizontal,ArrowRight,AppWindow} from 'lucide-react';
import './sharing-preview.css';

export function RuleStories({zh}:{zh:boolean}){
 const [environment,setEnvironment]=useState('staging'),[path,setPath]=useState('checkout');
 const tr=(en:string,cn:string)=>zh?cn:en;
 const match=path==='checkout';
 return <section className="stories wrap" id="workflow">
  <div className="chapter-heading"><span className="chapter-kicker">{tr('A LITTLE MORE CONTROL','让调试更从容')}</span><h2>{tr('Your environment.','你的环境，')}<br/><span>{tr('One switch away.','随手切换。')}</span></h2><p>{tr('Keep the setup. Change the context. Give each request just the rules it needs.','保存常用配置，按需切换环境。让每条请求只应用它需要的规则。')}</p></div>
  <div className="story-grid">
   <article className="story-card environment-story"><div className="story-copy"><h3>{tr('Less editing. More building.','少些重复，多些专注。')}</h3><p>{tr('Local, staging, QA. Switch profiles without rewriting your headers. Only the selected profile runs.','本地、预发、测试，一键切换，无需重写 Header。始终只有选中的配置生效。')}</p></div>
    <div className="environment-art"><div className="environment-tabs" role="group" aria-label={tr('Demo environment','演示环境')}>{['local','staging','qa'].map(p=><button key={p} aria-pressed={environment===p} onClick={()=>setEnvironment(p)}>{p==='qa'?'QA':p[0].toUpperCase()+p.slice(1)}{environment===p&&<Check size={14}/>}</button>)}</div>
     <div className="sample-rule" key={environment}><div className="sample-rule-heading"><span className="sample-check"><Check size={13}/></span><strong>{tr('Request','请求')}</strong><ChevronDown size={13}/></div><div className="sample-kv"><span>X-Environment</span><span>{environment}</span></div><div className="sample-kv"><span>X-Feature-Flag</span><span>{environment==='local'?'debug':environment==='qa'?'regression':'new-checkout'}</span></div></div>
     <div className="request-receipt" aria-live="polite"><span>GET /api/checkout</span><code>X-Environment: <b>{environment}</b></code></div>
    </div>
   </article>
   <article className="story-card scope-story"><div className="story-copy"><h3>{tr('A precise change.','改动，恰到好处。')}</h3><p>{tr('Include what matters. Exclude the rest. URL patterns and regex work alongside your tab scope.','包含需要的请求，排除其他请求。URL 通配符与正则，与标签页范围共同限定生效位置。')}</p></div>
    <div className="scope-art"><div className="scope-rule"><SlidersHorizontal size={16}/><span>{tr('Include URL','包含 URL')}</span><code>*/api/*</code></div><div className="scope-branch" aria-hidden="true"/><div className="request-choice" role="group" aria-label={tr('Example request','示例请求')}>{[['checkout','/api/checkout'],['image','/assets/image.webp']].map(([id,label])=><button key={id} aria-pressed={path===id} onClick={()=>setPath(id)}><Globe2 size={15}/><code>{label}</code></button>)}</div><div className={`scope-result ${match?'matched':''}`} aria-live="polite"><span className="result-orbit">{match?<Check size={20}/>:<ArrowRight size={20}/>}</span><strong>{match?tr('Rule applied','规则生效'):tr('Passes through','原样通过')}</strong><code>{match?'X-Environment: staging':tr('No changes to this request','此请求不做修改')}</code></div></div>
   </article>
  </div>
  <p className="scene-disclaimer">{tr('Interactive examples. Your actual requests stay untouched.','交互示例，不修改实际网络请求。')}</p>
  <div className="rule-details"><div><h3>{tr('Paste. Edit. Done.','粘贴，修改，完成。')}</h3><p>{tr('Paste headers or cURL. Set, append, or remove. The last enabled duplicate header wins.','批量粘贴 Header 或 cURL，支持设置、追加与移除；同名 Header 以后面启用的行为准。')}</p></div><div><h3>{tr('Reroute a request.','给请求换条路。')}</h3><p>{tr('Redirect by exact URL, text, or RE2 regex. Add or remove query parameters.','通过完整 URL、字符或 RE2 正则重定向，添加或移除 Query 参数。')}</p></div><div><h3>{tr('Fine-tune the details.','细节，也能掌控。')}</h3><p>{tr('Edit Cookie and CSP rules. Filter by domains, methods, resource types, and selected tabs.','编辑 Cookie 与 CSP，按域名、方法、资源类型与选定标签页限定范围。')}</p></div></div>
 </section>
}

export function WorkspaceStory({zh}:{zh:boolean}){
 const tr=(en:string,cn:string)=>zh?cn:en;
 const [mode,setMode]=useState('workspace'),[width,setWidth]=useState(1120);
 const container=useRef<HTMLDivElement>(null);
 useEffect(()=>{const observer=new ResizeObserver(([entry])=>setWidth(entry.contentRect.width));if(container.current)observer.observe(container.current);return ()=>observer.disconnect()},[]);
 const scale=Math.min(1,Math.max(740,width)/1120);
 const options=[{id:'popup',label:tr('Popup','Popup'),icon:PanelsTopLeft},{id:'overlay',label:tr('Page overlay','页面浮层'),icon:MousePointer2},{id:'workspace',label:tr('Workspace','工作台'),icon:Maximize2}];
 return <section className="workspace-showcase wrap" id="workspace">
  <div className="chapter-heading"><span className="chapter-kicker">{tr('ROOM TO THINK','留出专注的空间')}</span><h2>{tr('Small when you need it.','随手时，小巧。')}<br/><span>{tr('Open when you want it.','专注时，展开。')}</span></h2><p>{tr('A quick change beside your page. A full workspace for the bigger picture. Your configuration comes with you.','在页面旁快速修改，也能展开工作台整理规则。不同打开方式，同一份配置。')}</p></div>
  <div className="display-tabs" role="group" aria-label={tr('Display mode preview','打开方式预览')}>{options.map(({id,label,icon:Icon})=><button key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={16}/>{label}</button>)}</div>
  <div className="workspace-theater" ref={container}>
   <div className="theater-scroll" style={{height:620*scale}}><div style={{width:1120*scale,height:620*scale,overflow:'hidden',position:'relative'}}><div className={`browser-scene scene-${mode}`} style={{width:1120,height:620,transform:`scale(${scale})`}}>
    <div className="scene-browserbar"><span className="window-dots" aria-hidden="true"><i/><i/><i/></span><span><LockKeyhole size={12}/>{mode==='workspace'?'Headerly': 'example.com / workspace'}</span><PanelsTopLeft size={15}/></div>
    {mode!=='workspace'&&<div className="example-document" aria-hidden="true"><div className="example-nav">EXAMPLE / WORKSPACE</div><h3>{tr('Keep your page.','留在当前页面。')}<br/><span>{tr('Change your context.','切换调试环境。')}</span></h3><p>{tr('A place for your next idea.','让下一个想法，在这里发生。')}</p><div className="example-lines"><i/><i/><i/></div><div className="example-doc-bottom">{tr('Illustrative webpage','示例网页')}<span>example.com</span></div></div>}
    <div className="scene-editor" key={mode}><iframe loading="lazy" title={tr(`${mode} editor preview`,`${options.find(o=>o.id===mode)!.label}编辑器预览`)} src={`./demo/popup.html?preview=showcase-${mode}&stage=filters${mode==='workspace'?'&view=workspace':''}`}/></div>
   </div></div></div>
  </div>
  <div className="theater-caption"><p>{mode==='workspace'?tr('Search profiles. Jump between groups. Give long values the space they need.','搜索配置，跳转分组，让长参数也有足够的编辑空间。'):mode==='overlay'?tr('An isolated editor over your page. Page styles stay on their side.','编辑器悬浮于页面上，样式相互隔离。'):tr('The familiar toolbar popup, ready for a quick change.','熟悉的工具栏 Popup，随时快速修改。')}</p><a href="./demo/popup.html?preview=landing-workspace&stage=filters&view=workspace" target="_blank" rel="noreferrer">{tr('Open interactive workspace','打开交互工作台')}<Maximize2 size={14}/></a></div>
 </section>
}

export function SharingStory({zh,onPreview}:{zh:boolean;onPreview:()=>void}){
 const tr=(en:string,cn:string)=>zh?cn:en;
 return <section className="handoff wrap" id="sharing"><div className="handoff-copy"><span className="chapter-kicker">{tr('TAKE THE SETUP WITH YOU','让配置随链接同行')}</span><h2>{tr('Send a link.','发出链接，')}<br/><span>{tr('Skip the setup.','省下重复配置。')}</span></h2><p>{tr('Share a page and its rules. Your teammate previews the configuration, then enables it for a new tab.','分享页面与规则，对方预览配置后，一键在新标签页启用。')}</p><button className="button secondary" onClick={onPreview}>{tr('Try the receiving experience','体验接收流程')}</button><small>{tr('Both browsers need Headerly. Cookies and recognized sensitive headers are excluded.','双方需安装 Headerly。Cookie 和已识别的敏感 Header 不参与分享。')}</small></div>
  <div className="handoff-stage share-sample">
   <header className="share-sample-heading"><h3>{tr('Shared configuration','分享的配置')}</h3><Share2 size={18} aria-hidden="true"/></header>
   <div className="share-sample-target"><strong>Checkout staging</strong><span><Globe2 size={15} aria-hidden="true"/><code>example.com/checkout</code></span></div>
   <div className="share-sample-section"><h4>{tr('Request','请求')}</h4><span>2</span></div>
   <div className="share-sample-rules" role="table" aria-label={tr('Shared request headers','分享的请求头')}>
    {['X-Environment','X-Feature-Flag'].map((name,i)=><div className="share-sample-row" role="row" key={name}><code role="cell">{name}</code><code role="cell">{i===0?'staging':'new-checkout'}</code><span role="cell">{tr('Set','设置')}</span></div>)}
   </div>
   <footer className="share-sample-footer"><span><AppWindow size={15} aria-hidden="true"/>{tr('Receiving tab only','仅接收标签页')}</span><button onClick={onPreview}>{tr('Preview setup','预览配置')}<ArrowRight size={15} aria-hidden="true"/></button></footer>
  </div>
 </section>
}

export function MigrationStory({zh}:{zh:boolean}){const tr=(en:string,cn:string)=>zh?cn:en;return <section className="migration wrap"><div><span className="chapter-kicker">{tr('PICK UP WHERE YOU LEFT OFF','从已有配置继续')}</span><h2>{tr('Bring your rules along.','已有规则，也能带过来。')}</h2><p>{tr('Import supported Headerly, Env, and ModHeader configurations. Review them paused, then choose what to enable.','导入支持的 Headerly、Env 与 ModHeader 配置。导入后暂停，检查后再启用。')}</p></div><div className="migration-formats"><span>Headerly <code>JSON</code></span><span>Env <code>JSON / JSON5</code></span><span>ModHeader <code>JSON</code></span><a href="#questions">{tr('Import compatibility','查看兼容范围')}</a></div></section>}
