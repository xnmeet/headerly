import {useState} from 'react';
import {ArrowUpRight, Check, Copy, Terminal} from 'lucide-react';
import './agent-story.css';
const install='npx skills add xnmeet/headerly --skill headerly';
export function AgentStory({zh}:{zh:boolean}){
 const [copied,setCopied]=useState(false),tr=(en:string,cn:string)=>zh?cn:en;
 async function copy(){try{await navigator.clipboard.writeText(install);setCopied(true)}catch{setCopied(false)}}
 return <section className="agent-story wrap" id="agents">
  <div className="agent-copy"><span className="chapter-kicker">{tr('FROM PROMPT TO REQUEST','从一句话，到真实请求')}</span><h2>{tr('Your agent.','你的 Agent，')}<br/><span>{tr('Your browser rules.','也能配置浏览器。')}</span></h2><p>{tr('Let your agent configure Headerly directly from local commands. Target a tab, preview a change, and get back to testing. No popup automation.','让 Agent 通过本地命令直接配置 Headerly。定位标签页，预览改动，继续联调，无需操作插件面板。')}</p><a className="button secondary" href="https://github.com/xnmeet/headerly/tree/main/skills/headerly" target="_blank" rel="noreferrer">{tr('Read the skill','查看 Skill')}<ArrowUpRight size={16}/></a><small>{tr('Headerly 1.10+ · Node.js 18+ · macOS / Linux. One-time local bridge setup required.','需要 Headerly 1.10+、Node.js 18+，支持 macOS / Linux。首次使用需配置本地通信桥。')}</small></div>
  <div className="agent-console"><header><Terminal size={17}/><span>Headerly × Agent</span><span className="agent-local">{tr('Local commands','本地命令')}</span></header><div className="agent-install"><code>{install}</code><button onClick={copy} aria-label={tr('Copy install command','复制安装命令')}>{copied?<Check size={16}/>:<Copy size={16}/>}</button></div><p className="agent-prompt">{tr('“Use staging for this tab. Restore my setup when the test is done.”','“这个标签页切到 staging，验证完成后恢复原配置。”')}</p><ol className="agent-steps">{[
   [tr('Scope the change','确定范围'),tr('One observed tab. Only matching requests.','指定实际标签页，仅修改匹配的请求。'),'session.start'],
   [tr('Run the verification','执行验证'),tr('Check real browser traffic with your test tools.','使用测试工具检查真实浏览器请求。'),'X-Environment: staging'],
   [tr('Restore the setup','恢复配置'),tr('Restore only if no newer change intervened.','没有后续配置变更时，恢复此前状态。'),'session.end']
  ].map(([title,description,command],i)=><li key={command}><span>0{i+1}</span><div><strong>{title}</strong><p>{description}</p></div><code>{command}</code></li>)}</ol><footer>{tr('Keeping a change? Prepare a preview, then commit the exact plan.','需要永久修改？先生成预览，再提交对应计划。')}<code>prepare → commit</code></footer></div>
 </section>
}
