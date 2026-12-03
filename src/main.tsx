import {createRoot} from 'react-dom/client';
import {App} from './App';
import {initTheme} from './lib/theme';
import {SharePreview} from './components/share';
import './styles.css';
import {initOpening,isOverlay,closeOverlay} from './lib/opening';
import {initLocale,errorText} from './lib/i18n';
import {isWorkspace} from './lib/workspace';
if(isWorkspace){document.documentElement.dataset.workspace='true';document.title='Headerly · Workspace'}
const receive=new URLSearchParams(location.search).get('receive');
if(receive)document.documentElement.dataset.sharePreview='true';
if(isOverlay){
  document.documentElement.dataset.overlay='true';
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('[role="dialog"],[role="menu"],[role="listbox"]'))void closeOverlay();
  });
}
Promise.all([initTheme(),initLocale(),initOpening()]).then(()=>createRoot(document.getElementById('root')!).render(receive?<SharePreview token={receive}/>:<App/>)).catch(error=>{
  document.getElementById('root')!.textContent=errorText(error.message);
});
