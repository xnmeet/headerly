import {ArrowUpRight, Download} from 'lucide-react';
import './release.css';

export const release = {
  version: '1.10.0',
  bytes: 453833,
  sha256: '3eb3718a7761b059fcd74e7afbbf859358cea292da139e55687356faa3fb35ac',
  downloadUrl: './downloads/Headerly-1.10.0.zip',
  storeUrl: 'https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl',
  // Store availability is independent of the latest ZIP release version.
  storeAvailable: true,
};

export function DownloadLink({zh}: {zh: boolean}) {
  return <a className="button primary" href={release.downloadUrl} download={`Headerly-${release.version}.zip`}>
    {zh ? '下载插件 ZIP' : 'Download ZIP'}<Download size={17}/>
  </a>;
}

export function StoreEntry({zh}: {zh: boolean}) {
  if (release.storeAvailable) return <a className="button small secondary store-entry" href={release.storeUrl} target="_blank" rel="noreferrer">Chrome Web Store<ArrowUpRight size={15}/></a>;
  return <button className="button small secondary store-entry" disabled aria-label={zh ? 'Chrome 应用商店，即将上线' : 'Chrome Web Store, coming soon'}>
    <span className="store-label">Chrome Web Store</span><span className="store-status">{zh ? '即将上线' : 'Coming soon'}</span>
  </button>;
}

export function InstallGuide({zh}: {zh: boolean}) {
  return <section className="install wrap" id="install">
    <div className="install-heading"><div><p className="eyebrow">{zh ? '开始使用' : 'GET STARTED'}</p><h2>{zh ? '三个步骤，准备就绪。' : 'Three steps. You’re in.'}</h2></div><span className="release-meta">v{release.version} · {Math.round(release.bytes / 1024)} KB · Chrome 120+</span></div>
    <p className="install-store">{zh ? '直接从 ' : 'Install directly from the '}<a href={release.storeUrl} target="_blank" rel="noreferrer">{zh ? 'Chrome 应用商店' : 'Chrome Web Store'}</a>{zh ? ' 安装，或按以下步骤安装最新 GitHub ZIP 发布版。商店与 GitHub 的版本可能不同，请以各自页面为准。' : ', or follow these steps for the latest GitHub ZIP release. Store and GitHub versions may differ; check each listing for its current version.'}</p>
    <ol className="install-steps">
      <li><span>01</span><h3>{zh ? '下载并解压' : 'Download & unzip'}</h3><p>{zh ? '下载 ZIP 并解压到固定位置，保留该文件夹。' : 'Download the ZIP and extract it to a folder you’ll keep.'}</p></li>
      <li><span>02</span><h3>{zh ? '开启开发者模式' : 'Enable developer mode'}</h3><p>{zh ? '打开 ' : 'Open '}<code>chrome://extensions</code>{zh ? '，开启右上角的“开发者模式”。' : ' and switch on Developer mode in the top-right corner.'}</p></li>
      <li><span>03</span><h3>{zh ? '加载插件' : 'Load Headerly'}</h3><p>{zh ? '点击“加载已解压的扩展程序”，选择包含 manifest.json 的文件夹，然后固定到工具栏。' : 'Choose Load unpacked, select the folder containing manifest.json, then pin Headerly to your toolbar.'}</p></li>
    </ol>
  </section>;
}
