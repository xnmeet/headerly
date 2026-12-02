import {ArrowUpRight, Download} from 'lucide-react';
import './release.css';

export const release = {
  version: '1.8.1',
  bytes: 204314,
  sha256: '4e6d320fbf8eba77e895fb3151b1dd0f20684ce86153d7df1bc8cf4e23e7286d',
  downloadUrl: 'https://p-talos.bytedance.net/tos-cn-i-nbxe8hdd30/04beb87f632e43419294f1b9452074b5?attname=Headerly-1.8.1.zip',
  storeUrl: 'https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl',
  // Enable only after the store listing is publicly available.
  storeAvailable: false,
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
    <ol className="install-steps">
      <li><span>01</span><h3>{zh ? '下载并解压' : 'Download & unzip'}</h3><p>{zh ? '下载 ZIP 并解压到固定位置，保留该文件夹。' : 'Download the ZIP and extract it to a folder you’ll keep.'}</p></li>
      <li><span>02</span><h3>{zh ? '开启开发者模式' : 'Enable developer mode'}</h3><p>{zh ? '打开 ' : 'Open '}<code>chrome://extensions</code>{zh ? '，开启右上角的“开发者模式”。' : ' and switch on Developer mode in the top-right corner.'}</p></li>
      <li><span>03</span><h3>{zh ? '加载插件' : 'Load Headerly'}</h3><p>{zh ? '点击“加载已解压的扩展程序”，选择包含 manifest.json 的文件夹，然后固定到工具栏。' : 'Choose Load unpacked, select the folder containing manifest.json, then pin Headerly to your toolbar.'}</p></li>
    </ol>
  </section>;
}
