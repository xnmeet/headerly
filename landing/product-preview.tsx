import {useEffect,useRef,useState} from 'react';
import {RotateCcw} from 'lucide-react';

export function ProductPreview({zh}:{zh:boolean}){
 const container=useRef<HTMLDivElement>(null);
 const [width,setWidth]=useState(560),[revision,setRevision]=useState(0);
 useEffect(()=>{const observer=new ResizeObserver(([entry])=>setWidth(entry.contentRect.width));if(container.current)observer.observe(container.current);return ()=>observer.disconnect()},[]);
 const scale=Math.min(1,width/560);
 return <div className="product-preview" id="playground">
  <div className="demo-caption"><span className="tiny-label">{zh?'体验当前编辑器':'TRY THE CURRENT EDITOR'}</span><button className="icon-button" aria-label={zh?'重置演示':'Reset demo'} onClick={()=>setRevision(v=>v+1)}><RotateCcw size={15}/></button></div>
  <div ref={container} className="product-frame" style={{height:480*scale}}>
   <iframe key={revision} title={zh?'Headerly 交互演示':'Headerly interactive demo'} src={`./demo/popup.html?preview=landing-${revision}&stage=filters`} style={{width:560,height:480,transform:`scale(${scale})`}}/>
  </div>
  <p className="demo-note">{zh?'当前插件的真实组件，使用示例数据。网页演示不会修改网络请求。':'Actual extension components, with sample data. This web demo does not modify requests.'}</p>
 </div>
}
