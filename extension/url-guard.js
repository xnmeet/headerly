/* Complement a union of URL globs for DNR's scope guard. Work happens only on
   configuration changes, never on requests. Bounded automata fail closed. */
((root)=>{
  const cache=new Map(),MAX_STATES=96,MAX_REGEX=24000;
  function outside(patterns){const parts=outsideParts(patterns);return parts.length?'(?:'+parts.join('|')+')':null}
  function outsideParts(patterns){
    const key=JSON.stringify(patterns);if(cache.has(key))return cache.get(key);
    if(patterns.includes('*'))return [];
    const globs=patterns.flatMap(p=>{
      const m=p.match(/^(https?|\*):\/\/([^/]+)(.*)$/);
      if(!m)throw Error('Invalid URL scope.');
      return (m[1]==='*'?['http','https']:[m[1]]).map(s=>s+'://'+m[2].toLowerCase()+(m[3]||'/'));
    });
    const literals=[...new Set(globs.join('').replace(/\*/g,''))].sort();
    const symbols=[...literals,null];
    const closure=positions=>{
      const set=new Set(positions);
      for(const v of set){const [g,i]=v.split(':').map(Number);if(globs[g][i]==='*')set.add(g+':'+(i+1))}
      return [...set].sort();
    };
    const states=[],ids=new Map(),edges=[];
    const add=positions=>{const value=closure(positions),k=value.join(',');if(ids.has(k))return ids.get(k);if(states.length>=MAX_STATES)throw Error('URL scope is too complex for redirect rules. Simplify Include URL filters.');const id=states.length;ids.set(k,id);states.push(value);return id};
    add(globs.map((_,g)=>g+':0'));
    for(let s=0;s<states.length;s++){
      edges[s]=symbols.map(char=>add(states[s].flatMap(v=>{const [g,i]=v.split(':').map(Number),c=globs[g][i];return c==='*'?[v]:c!==undefined&&c===char?[g+':'+(i+1)]:[]})));
    }
    const n=states.length,start=n,end=n+1,m=Array.from({length:n+2},()=>new Map());
    const render=r=>typeof r==='string'?r:r.kind==='alt'?'(?:'+r.values.map(render).join('|')+')':r.kind==='cat'?r.values.map(render).join(''):'(?:'+render(r.value)+')*';
    const alt=(a,b)=>a===undefined?b:{kind:'alt',values:[a,b]};
    const put=(i,j,r)=>{const result=alt(m[i].get(j),r);if(render(result).length>MAX_REGEX)throw Error('URL scope is too complex for redirect rules. Simplify Include URL filters.');m[i].set(j,result)};
    const escape=c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const inClass=c=>c.replace(/[\\\]\[\^\-]/g,'\\$&');
    put(start,0,'');
    for(let s=0;s<n;s++){
      if(!states[s].some(v=>{const [g,i]=v.split(':').map(Number);return i===globs[g].length}))put(s,end,'');
      const targets=new Map();edges[s].forEach((target,i)=>{if(!targets.has(target))targets.set(target,[]);targets.get(target).push(symbols[i])});
      for(const [target,chars] of targets){
        const hasOther=chars.includes(null),chosen=chars.filter(c=>c!==null);
        const omitted=literals.filter(c=>!chosen.includes(c));
        const atom=hasOther?(omitted.length?'[^'+omitted.map(inClass).join('')+']':'.'):chosen.length===1?escape(chosen[0]):'['+chosen.map(inClass).join('')+']';
        put(s,target,atom);
      }
    }
    // Eliminate sparse states first to keep common prefix/suffix globs compact.
    const remaining=new Set(Array.from({length:n},(_,i)=>i));
    while(remaining.size){
      let k,cost=Infinity;
      for(const candidate of remaining){let incoming=0;for(let i=0;i<n+2;i++)if(i!==candidate&&m[i].has(candidate))incoming++;const c=incoming*(m[candidate].size-(m[candidate].has(candidate)?1:0));if(c<cost){k=candidate;cost=c}}
      const loop=m[k].get(k),star=loop===undefined||loop===''?'':{kind:'star',value:loop};
      for(let i=0;i<n+2;i++)if(i!==k&&m[i].has(k)){
        const before=m[i].get(k);
        for(const [j,after] of m[k])if(j!==k)put(i,j,{kind:'cat',values:[before,star,after]});
        m[i].delete(k);
      }
      m[k].clear();remaining.delete(k);
    }
    // Chrome limits each RE2 program, not just source length. Separate union
    // branches into small allow rules so ordinary URL prefixes remain usable.
    const expand=r=>{
      if(typeof r==='string'||r.kind==='star')return [render(r)];
      let parts=r.kind==='alt'?r.values.flatMap(expand):r.values.reduce((left,item)=>{const right=expand(item);if(left.length*right.length>512)throw Error('URL scope is too complex for redirect rules. Simplify Include URL filters.');return left.flatMap(a=>right.map(b=>a+b))},['']);
      if(parts.length>512)throw Error('URL scope is too complex for redirect rules. Simplify Include URL filters.');return parts;
    };
    const body=m[start].get(end),result=body===undefined?[]:[...new Set(expand(body))].map(r=>'^(?:'+r+')$');
    if(cache.size>=32)cache.clear();cache.set(key,result);return result;
  }
  root.HeaderlyURLGuard={outside,outsideParts};if(typeof module!=='undefined')module.exports=root.HeaderlyURLGuard;
})(globalThis);
