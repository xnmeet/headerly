import {createRoot} from 'react-dom/client';
import {App} from './App';
import {initTheme} from './lib/theme';
import {SharePreview} from './components/share';
import './styles.css';
const receive=new URLSearchParams(location.search).get('receive');
if(receive)document.documentElement.dataset.sharePreview='true';
initTheme().then(()=>createRoot(document.getElementById('root')!).render(receive?<SharePreview token={receive}/>:<App/>));
