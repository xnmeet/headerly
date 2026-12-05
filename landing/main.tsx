import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowUpRight, ArrowRight, Plus, Minus, Check, X, Globe2, Link2, ShieldCheck, ChevronDown, PanelsTopLeft, Maximize2, MousePointer2} from 'lucide-react';
import {Dialog} from 'radix-ui';
import './style.css';
import './product-preview.css';
import {DownloadLink, StoreEntry, InstallGuide} from './release';
import {RequestFlow} from './request-flow';
import {ProductPreview} from './product-preview';
import {RuleStories,WorkspaceStory,SharingStory,MigrationStory} from './product-stories';
import './premium.css';
import {useLandingMotion} from './scroll-motion';
import './scroll-motion.css';
import {AgentStory} from './agent-story';

const privacyUrl='https://github.com/xnmeet/headerly/blob/main/store/privacy.md';
const glyphs:Record<string,string[]>={H:['10001','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],Y:['10001','10001','01010','00100','00100','00100','00100']};
function Dots(){return <svg viewBox="0 0 188 28" fill="currentColor" role="img" aria-label="HEADERLY">{[...'HEADERLY'].flatMap((letter,i)=>glyphs[letter].flatMap((line,y)=>[...line].flatMap((v,x)=>v==='1'?[<circle key={`${i}-${x}-${y}`} cx={(i*6+x)*4+2} cy={y*4+2} r="1.25"/>]:[])))}</svg>}

function App(){
 const [zh,setZh]=useState(false),[open,setOpen]=useState(false),[applied,setApplied]=useState(false);
 useLandingMotion(zh,open);
 const tr=(en:string,cn:string)=>zh?cn:en;
 const previewShare=()=>{setApplied(false);setOpen(true)};
 const changeLanguage=()=>{document.documentElement.lang=zh?'en':'zh-CN';setZh(!zh)};
 return <>
  <a className="skip" href="#main">{tr('Skip to content','跳到正文')}</a>
  <div id="smooth-wrapper"><div id="smooth-content">
  <header className="site-header wrap">
   <a className="brand" href="#" aria-label="Headerly"><Dots/></a>
   <nav aria-label={tr('Main navigation','主导航')}><a href="#workflow">{tr('Features','功能')}</a><a href="#workspace">{tr('Workspace','工作空间')}</a><a href="#sharing">{tr('Sharing','分享')}</a><a href="#agents">Agent</a></nav>
   <div className="nav-actions"><button className="language" onClick={changeLanguage} aria-label={tr('Switch to Chinese','切换到英语')}>{zh?'EN':'中文'}</button><StoreEntry zh={zh}/></div>
  </header>
  <main id="main">
   <section className="hero wrap">
    <div className="hero-copy"><p className="eyebrow">{tr('YOUR BROWSER. YOUR RULES.','你的浏览器，你的规则。')}</p><h1>{tr('A little control.','小小改动，')}<br/><span>{tr('Every request.','掌控每次请求。')}</span></h1>
     <p className="hero-description">{tr('Start with a header. Redirect a request, adjust a query, or switch environments. Keep your setup close, from a quick edit to a full workspace.','从一条 Header 开始，重定向请求、调整参数、切换环境。从随手修改到全屏编辑，让配置始终触手可及。')}</p>
     <div className="hero-actions"><DownloadLink zh={zh}/><a className="text-link" href="#install">{tr('How to install','如何安装')}<ChevronDown size={16}/></a></div>
     <div className="hero-notes"><span>{tr('No account','无需账号')}</span><span>{tr('Local configuration','本地配置')}</span><span>Chrome · MV3</span></div>
    </div>
    <ProductPreview zh={zh}/>
   </section>
   <div className="capabilities wrap"><span>{tr('ONE PLACE FOR YOUR REQUEST RULES.','请求规则，一个地方搞定。')}</span><p>Headers <i>/</i> Cookies <i>/</i> Redirects <i>/</i> Query <i>/</i> CSP</p></div>
   <RequestFlow zh={zh}/>
   <RuleStories zh={zh}/>
   <WorkspaceStory zh={zh}/>
   <SharingStory zh={zh} onPreview={previewShare}/>
   <AgentStory zh={zh}/>
   <MigrationStory zh={zh}/>
   <section className="privacy wrap"><ShieldCheck size={28}/><h2>{tr('Your setup stays yours.','你的配置，始终属于你。')}</h2><p>{tr('No account, cloud sync, or request analytics. Configurations stay in your browser; recognized sensitive values are kept only for the browser session.','无需账号，不做云同步或请求分析上报。配置保存在浏览器，已识别的敏感值仅保留在浏览器会话中。')}</p><a className="text-link" href={privacyUrl} target="_blank" rel="noreferrer">{tr('Read the privacy policy','阅读隐私政策')}</a></section>
   <InstallGuide zh={zh}/>
   <section className="faq wrap" id="questions"><div><p className="eyebrow">{tr('A FEW DETAILS.','再了解一点。')}</p><h2>{tr('Good to know.','你可能想知道。')}</h2></div><div className="faq-items">{[
    [tr('Which browsers and pages are supported?','支持哪些浏览器和页面？'),tr('Desktop Chrome 120+. The Page domain filter requires Chrome 145+. Rules affect subsequent HTTP / HTTPS network requests; refresh existing pages when needed. Protected pages and responses served directly from cache or a page service worker may not be affected. Install from the Chrome Web Store or use the latest GitHub ZIP release.','支持桌面 Chrome 120+，页面域名过滤需要 Chrome 145+。规则作用于后续 HTTP / HTTPS 网络请求，已有页面可手动刷新。受保护页面、缓存或页面 Service Worker 直接返回的响应可能不受影响。可从 Chrome 应用商店安装，也可使用最新 GitHub ZIP 发布版。')],
    [tr('How do Cookie and CSP rules work?','Cookie 和 CSP 规则如何生效？'),tr('New Cookie rules append by default and retain other cookies. Replace all sends only the configured cookies. Append can produce duplicate names; it does not guarantee replacement by name. Neither mode writes to browser cookie storage. CSP rows form a replacement for the entire response policy.','新建 Cookie 规则默认追加并保留其他 Cookie；“整段替换”只发送配置的 Cookie。追加可能出现同名项，不保证按名称覆盖。两种方式都不写入浏览器 Cookie 存储。CSP 按行合成后替换整条响应策略。')],
    [tr('How do filters and profiles combine?','过滤条件和多份配置如何组合？'),tr('Only the active profile runs. Selected tabs, groups, and windows form one scope; Filters narrow it further. Includes of the same type use OR, different types use AND, and exclusions take precedence. An empty custom selection affects no requests.','只有当前配置生效。选中的标签页、标签组和窗口取并集，再受 Filters 限制。同类包含条件满足任一项，不同类型同时满足，排除优先；自选范围为空时不修改任何请求。')],
    [tr('Can I import my Env or ModHeader setup?','可以导入 Env 或 ModHeader 配置吗？'),tr('Supported Env JSON / JSON5 imports include headers, Cookie, Query, redirects, CSP, and public filters. ModHeader import covers common header and URL wildcard configurations. This is not full compatibility: internal environments and Mock are unsupported, and profiles do not stack. Unrecognized active rules are rejected. Imports remain paused for review.','支持导入 Env JSON / JSON5 中的 Header、Cookie、Query、重定向、CSP 与公共过滤条件；ModHeader 支持常见 Header 和 URL 通配符配置。并非全量兼容：不支持内部环境、Mock 或多配置叠加，无法识别的启用规则会被拒绝。导入后暂停，供你检查。')],
    [tr('Does a shared link enable rules automatically?','分享链接会自动启用规则吗？'),tr('No. Review the URL and rules, then choose Enable & open. The receiving tab gets a separate active profile; closing the bound tab pauses it. The source browser’s tab and window selections are not carried over.','不会。先预览 URL 和规则，再点击“启用并打开”。接收标签页绑定一份独立的当前配置，关闭后暂停；不会沿用分享方的标签页或窗口选择。')],
    [tr('Can a share link contain secrets?','分享链接会包含敏感信息吗？'),tr('Links are encoded, not encrypted. Cookie and recognized sensitive headers are excluded, but custom names and URLs may still contain secrets. Review before sharing. Recognized sensitive values are also removed from JSON exports.','链接是编码而非加密。Cookie 和已识别的敏感 Header 会被排除，但自定义名称及 URL 仍可能包含秘密，请在分享前检查。JSON 导出也会移除已识别的敏感值。')],
   ].map(([q,a])=><details key={q}><summary>{q}<Plus size={17}/><Minus size={17}/></summary><p>{a}</p></details>)}</div></section>
   <section className="closing wrap"><Dots/><div><h2>{tr('Make your next request yours.','让下一个请求，如你所愿。')}</h2><DownloadLink zh={zh}/></div></section>
  </main>
  <footer className="wrap"><span>© {new Date().getFullYear()} Headerly</span><p>{tr('A little tool for people who build.','为创造者打造的小工具。')}</p><a href={privacyUrl} target="_blank" rel="noreferrer">{tr('Privacy','隐私')}</a><a href="mailto:starfishingxiao@gmail.com">{tr('Contact','联系')}</a></footer>
  </div></div>
  <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="share-dialog"><Dialog.Close className="icon-button dialog-close" aria-label={tr('Close preview','关闭预览')}><X size={18}/></Dialog.Close><p className="eyebrow">{tr('SHARING DEMO','分享演示')}</p><Dialog.Title>{applied?tr('Ready to continue.','准备继续调试。'):tr('Review the setup.','预览这份配置。')}</Dialog.Title><Dialog.Description>{applied?tr('The extension installs the rules before opening the target page. This demonstration has not opened a page or changed your requests.','插件会先安装规则，再打开目标页面。本演示未打开页面，也未修改请求。'):tr('Check the destination and rules before enabling them.','启用前检查目标地址和规则。')}</Dialog.Description><div className="preview-url"><Globe2 size={16}/>https://example.com/checkout</div><dl><div><dt>X-Environment</dt><dd>staging</dd></div><div><dt>X-Feature-Flag</dt><dd>new-checkout</dd></div></dl><div className="share-bound"><ShieldCheck size={16}/>{tr('Receiving tab only','仅接收标签页')}</div><button className="button primary" onClick={()=>applied?setOpen(false):setApplied(true)}>{applied?tr('Done','完成'):tr('Simulate enable & open','模拟启用并打开')}{applied&&<Check size={16}/>}</button></Dialog.Content></Dialog.Portal></Dialog.Root>
 </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
