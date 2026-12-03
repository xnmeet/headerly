/* Initialized only for composed scopes. Never runs on requests. The generated
   factory is registered at worker startup because MV3 disallows late imports. */
import {DFA,NFA,JS,Words} from 'refa';
const cache=new Map(),limit=()=>new DFA.LimitedNodeFactory(512);
function alphabet(node,max){if(node.characters)node.characters=node.characters.resize(max);for(const key of ['alternatives','elements'])for(const child of node[key]||[])alphabet(child,max);if(node.element)alphabet(node.element,max)}
function language(source,insensitive=false){
  while(source.startsWith('(?i)')||source.startsWith('(?-i)')){insensitive=source.startsWith('(?i)');source=source.slice(insensitive?4:5)}
  // Preserve top-level alternation before stripping branch anchors. RE2-only
  // escapes must not be reinterpreted as JS identity escapes by the parser.
  const branches=[];let depth=0,inClass=false,start=0;
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(c==='\\'){if(/[AzCQEpP]/.test(source[i+1]||''))throw Error('Unsupported RE2 escape');i++;continue}
    if(c==='[')inClass=true;else if(c===']')inClass=false;
    if(inClass)continue;
    if(c==='(')depth++;else if(c===')')depth--;else if(c==='|'&&depth===0){branches.push(source.slice(start,i));start=i+1}
  }
  if(branches.length){branches.push(source.slice(start));return union(branches,insensitive)}
  // HTTP URL strings are ASCII after browser canonicalization. Do not run
  // user-supplied regexes in JS's backtracking matcher.
  let anchored=source.startsWith('^'),end=source.endsWith('$')&&!source.endsWith('\\$');
  if(anchored)source=source.slice(1);if(end)source=source.slice(0,-1);
  const {expression}=JS.Parser.fromLiteral({source:(anchored?'':'[\\s\\S]*')+'(?:'+source+')'+(end?'':'[\\s\\S]*'),flags:insensitive?'i':''}).parse({assertions:'throw',backreferences:'throw',maxBackreferenceWords:0});
  alphabet(expression,127);
  return DFA.fromFA(NFA.fromRegex(expression,{maxCharacter:127},{},new NFA.LimitedNodeFactory(1024)),limit());
}
const intersect=(a,b)=>DFA.fromIntersection(a,b,limit());
function union(patterns,insensitive=false){let result=language(patterns[0],insensitive);for(const p of patterns.slice(1)){const n=NFA.fromFA(result);n.union(language(p,insensitive));result=DFA.fromFA(n,limit())}return result}
function subtract(a,b){const opposite=b.copy(limit());opposite.complement(limit());return intersect(a,opposite)}
function render(fa){
  if(fa.isEmpty)return null;
  fa.minimize();
  const expression=fa.toRegex({maxNodes:10000});alphabet(expression,65535);
  const source=JS.toLiteral(expression,{fastCharacters:true}).source.replace(/\\0(?![0-9])/g,'\\x00');
  if(source.length>16000)throw Error('Combined URL scope is too complex. Simplify the filters.');
  return '^(?:'+source+')$';
}
function scope(filters){
  const key=JSON.stringify(filters.filter(f=>['include','exclude','regex','excludeRegex'].includes(f.type)));
  if(cache.has(key))return cache.get(key);
  const values=t=>filters.filter(f=>f.type===t).map(f=>f.value);
  let fa=language('^https?://[\\x21-\\x7e]*$');
  for(const type of ['include','regex'])if(values(type).length)fa=intersect(fa,union(values(type).map(v=>type==='include'?globalThis.HeaderlyCore.glob(v):v)));
  for(const type of ['exclude','excludeRegex'])if(values(type).length)fa=subtract(fa,union(values(type).map(v=>type==='exclude'?globalThis.HeaderlyCore.glob(v):v)));
  const result={fa};
  if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
function rules(compiled){
  try{
    // Glob and exclusion guards already exist in C.rules. Compose only the
    // positive regex union with redirect matches, avoiding duplicate automata.
    const C=globalThis.HeaderlyCore,{fa}=scope(compiled.filters.filter(f=>f.type==='regex'));if(fa.isEmpty)return [];
    const base=C.rules(compiled);
    const result=[];let guardId=5000;
    for(const rule of base){
      const redirect=rule.action.redirect;
      if(!redirect||redirect.transform){result.push(rule);continue}
      if(redirect.url){if(fa.test(Words.fromStringToUTF16(compiled.redirects[rule.id-100].from)))result.push(rule);continue}
      const outside=subtract(intersect(language(rule.condition.regexFilter),language('^https?://[\\x21-\\x7e]*$')),fa);
      if(!outside.isEmpty){
        const guard=render(outside);if(guard)result.push({id:guardId++,priority:10001,action:{type:'allow'},condition:{...rule.condition,regexFilter:guard}});
      }
      result.push(rule);
    }
    return result;
  }catch(e){if(e.message.startsWith('Combined URL'))throw e;throw Error('Combined URL scope is too complex. Use simple RE2 patterns with anchors only at the ends.');}
}
globalThis.HeaderlyScope={rules,scope};
