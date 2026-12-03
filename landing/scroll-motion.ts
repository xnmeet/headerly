import {useEffect,useRef} from 'react';
import type {ScrollSmoother as Smoother} from 'gsap/ScrollSmoother';

// Landing-only, lazy loaded. Extension bundles never import the motion runtime.
export function useLandingMotion(language:boolean,modalOpen:boolean){
 const smoother=useRef<Smoother|null>(null),modal=useRef(modalOpen),refresh=useRef<()=>void>(()=>{});
 useEffect(()=>{modal.current=modalOpen;smoother.current?.paused(modalOpen)},[modalOpen]);
 useEffect(()=>{refresh.current()},[language]);
 useEffect(()=>{
  let disposed=false,cleanup=()=>{};
  Promise.all([import('gsap'),import('gsap/ScrollTrigger'),import('gsap/ScrollSmoother')]).then(([{gsap},{ScrollTrigger},{ScrollSmoother}])=>{
   if(disposed)return;
   gsap.registerPlugin(ScrollTrigger,ScrollSmoother);
   const content=document.getElementById('smooth-content');
   if(!content)return;
   const media=gsap.matchMedia();
   let initial=true;
   const queueRefresh=gsap.delayedCall(.15,()=>ScrollTrigger.refresh()).pause();
   refresh.current=()=>queueRefresh.restart(true);
   media.add({all:'all',desktop:'(min-width: 801px) and (pointer: fine)',reduced:'(prefers-reduced-motion: reduce)'},context=>{
    const {desktop,reduced}=context.conditions!;
    if(reduced)return;
    let scroll:Smoother|undefined;
    if(desktop){
     gsap.set(document.documentElement,{scrollBehavior:'auto'});
     scroll=ScrollSmoother.create({wrapper:'#smooth-wrapper',content:'#smooth-content',smooth:.65,smoothTouch:0,effects:false,normalizeScroll:false});
     smoother.current=scroll;scroll.paused(modal.current);
    }
    const reveal=(selector:string,stagger=0)=>{
     gsap.utils.toArray<HTMLElement>(selector,content).filter(el=>el.getBoundingClientRect().top>innerHeight*.92).forEach((el,index)=>{
      gsap.fromTo(el,{y:desktop?36:18,opacity:.12},{y:0,opacity:1,duration:desktop?.85:.55,ease:'power3.out',delay:stagger*(index%3),clearProps:'transform,opacity',scrollTrigger:{trigger:el,start:'top 93%',once:true}});
     });
    };
    // Already visible content and the approved hero stay visible immediately.
    reveal('.flow-heading,.chapter-heading,.handoff-copy,.migration>div:first-child,.install-heading,.faq>div:first-child,.privacy,.closing');
    reveal('.story-card,.rule-details>div,.install-steps>li,.migration-formats>span',.08);
    reveal('.display-tabs,.theater-caption,.handoff-stage,.faq-items');
    if(desktop){
     // Keep scroll transforms separate from the SVG's internal animation transforms.
     gsap.fromTo('.iso-flow',{y:24},{y:-12,ease:'none',scrollTrigger:{trigger:'#request-flow',start:'top bottom',end:'bottom top',scrub:.7}});
     gsap.fromTo('.workspace-theater',{y:42,scale:.975},{y:0,scale:1,ease:'none',transformOrigin:'50% 50%',scrollTrigger:{trigger:'.workspace-showcase',start:'top 85%',end:'center 55%',scrub:.8}});
    }
    ScrollTrigger.refresh();
    if(initial&&location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target&&scroll)scroll.scrollTo(target,false,'top 28px')}
    initial=false;
    return()=>{smoother.current=null;scroll?.kill()};
   });
   const anchors=(event:MouseEvent)=>{
    if(!smoother.current||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=(event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if(!link)return;
    const hash=link.getAttribute('href')!;
    const target=hash==='#'?content:document.getElementById(decodeURIComponent(hash.slice(1)));
    if(!target)return;
    event.preventDefault();if(location.hash!==hash)history.pushState(null,'',hash);
    smoother.current.scrollTo(target,true,'top 28px');
    if(link.classList.contains('skip')){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}
   };
   const hashChange=()=>{const target=location.hash?document.getElementById(decodeURIComponent(location.hash.slice(1))):content;if(target)smoother.current?.scrollTo(target,true,'top 28px')};
   // FAQ expansion, translation and iframe resizing can change document height.
   let height=content.offsetHeight;
   const resize=new ResizeObserver(()=>{const next=content.offsetHeight;if(Math.abs(next-height)>1){height=next;refresh.current()}});
   resize.observe(content);document.addEventListener('click',anchors);window.addEventListener('hashchange',hashChange);
   document.fonts.ready.then(()=>{if(!disposed)refresh.current()});
   cleanup=()=>{queueRefresh.kill();resize.disconnect();document.removeEventListener('click',anchors);window.removeEventListener('hashchange',hashChange);media.revert();refresh.current=()=>{}};
  }).catch(()=>{/* Keep native scrolling and readable content if motion cannot load. */});
  return()=>{disposed=true;cleanup()};
 },[]);
}
