/* Data-only import parsers. Never execute pasted shell commands. */
((root)=>{
  const C=root.HeaderlyCore;
  function shellTokens(text){
    const result=[];let value='',quote='',started=false;
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(quote){if(c===quote)quote='';else if(c==='\\'&&quote==='"'&&/["\\]/.test(text[i+1]||''))value+=text[++i];else value+=c;}
      else if(c==='"'||c==="'"){quote=c;started=true;}
      else if(/\s/.test(c)){if(started){result.push(value);value='';started=false;}}
      else if(c==='\\'&&i+1<text.length){value+=text[++i];started=true;}
      else{value+=c;started=true;}
    }
    if(quote)throw Error('Unclosed quote in cURL command.');
    if(started)result.push(value);return result;
  }
  function headers(text){
    if(typeof text!=='string'||text.length>150000)throw Error('Import exceeds 150 KB.');
    let lines;
    if(/^\s*curl\b/i.test(text)){
      lines=[];
      const tokens=shellTokens(text.replace(/\\\r?\n/g,' '));
      for(let i=0;i<tokens.length;i++){
        const token=tokens[i];
        if(token==='-H'||token==='--header'){if(!tokens[i+1])throw Error('Missing header after -H.');lines.push(tokens[++i])}
        else if(token.startsWith('--header='))lines.push(token.slice(9));
        else if(token.startsWith('-H'))lines.push(token.slice(2));
      }
    }else lines=text.split(/\r?\n/).filter(line=>line.trim());
    if(!lines.length)throw Error('Paste Name: Value lines or a cURL command with -H headers.');
    if(lines.length>100)throw Error('Up to 100 rows per section.');
    return lines.map(line=>{
      const at=line.indexOf(':');if(at<=0)throw Error('Each header must use Name: Value.');
      const name=line.slice(0,at).trim(),value=line.slice(at+1).trim();
      const p=C.profile('Validate');p.request=[C.row(name,value)];C.compile(p);return p.request[0];
    });
  }
  function profiles(data){
    if(data?.name==='env'&&data.version===1&&Array.isArray(data.value))return data.value.map(envProfile);
    if(data?.schemaVersion===4&&Array.isArray(data.profiles))return data.profiles;
    const list=Array.isArray(data)?data:[data];
    if(!list.length||!list.every(p=>p&&Array.isArray(p.headers)))throw Error('Expected Headerly or ModHeader JSON.');
    return list.map(raw=>{
      // Reject unsupported rules rather than importing a broader or incomplete scope.
      for(const [key,value] of Object.entries(raw))if(value&&typeof value==='object'&&Object.keys(value).length&&!['headers','respHeaders','urlFilters'].includes(key))throw Error('Unsupported imported rules. Export headers only or use Headerly JSON.');
      const p=C.profile(raw.title||raw.name||'Imported');
      const convert=rows=>(rows||[]).map(h=>{
        if(Object.entries(h).some(([key,value])=>value&&typeof value==='object'&&Object.keys(value).length)||h.append===true)throw Error('Unsupported imported rules. Export headers only or use Headerly JSON.');
        const op=h.operation||h.op||'set';if(!['set','append','remove'].includes(op))throw Error('Invalid header operation.');
        return {...C.row(h.name,h.value??''),op,enabled:!h.disabled&&h.enabled!==false,comment:h.comment||''};
      });
      p.request=convert(raw.headers);p.response=convert(raw.respHeaders);
      p.filters=(raw.urlFilters||[]).map(f=>{
        if(f.regex||f.isRegex||f.type==='regex')throw Error('Regular expression imports are not supported.');
        const value=f.urlPattern||f.value||'';C.glob(value);
        return {id:C.id(),type:'include',value,enabled:!f.disabled&&f.enabled!==false};
      });
      return p;
    });
  }
  function envProfile(raw){
    if(!raw||typeof raw!=='object')throw Error('Invalid Env profile.');
    const list=key=>{const value=raw[key]??[];if(!Array.isArray(value))throw Error('Invalid Env profile.');return value};
    const enabled=r=>r&&r.enabled!==false;
    const supported=new Set(['headers','respHeaders','cookieReqHeader','cspRules','queries','redirects','regexFilters','excludedRequestDomains','requestDomains','requestMethodFilters','initiatorDomains','resourceTypes','tabFilters','tabGroupFilters','windowFilters','panelOrder']);
    for(const [key,value]of Object.entries(raw))if(!supported.has(key)&&value&&typeof value==='object'&&(Array.isArray(value)?value.some(enabled):Object.keys(value).length&&value.enabled!==false))throw Error('Env profile contains unsupported rules. Remove those rules before importing.');
    const p=C.profile(raw.name||'Imported');p.cookieMode='append';
    for(const [source,target]of [['headers','request'],['respHeaders','response'],['cookieReqHeader','cookie'],['cspRules','csp'],['queries','query']])p[target]=list(source).map(h=>{
      if(!h||typeof h.name!=='string'||typeof h.value!=='string'||(h.operation&&h.operation!=='set')||(h.op&&h.op!=='set'))throw Error('Invalid Env profile.');
      return {...C.row(h.name,h.value),enabled:enabled(h),comment:h.comment||''};
    });
    p.redirects=list('redirects').map(r=>{
      if(!['string','regex'].includes(r.type))throw Error('Unsupported Env redirect type.');
      if(typeof r.from!=='string'||typeof r.to!=='string')throw Error('Invalid Env profile.');
      // Env leaves DNR case sensitivity unset (case-insensitive). Preserve it
      // explicitly without changing the default for Headerly-created rules.
      const from=r.type==='string'?'^'+r.from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$':r.from;
      return {id:C.id(),from:r.from.trim()?'(?i)'+from:'',to:r.to,mode:'regex',enabled:enabled(r),comment:r.comment||''};
    });
    for(const [source,type,key]of [['regexFilters','regex','value'],['excludedRequestDomains','excludeDomain','value'],['requestDomains','requestDomain','value'],['requestMethodFilters','method','method'],['initiatorDomains','initiatorDomain','domain'],['resourceTypes','resource','type']]){
      for(const r of list(source)){
        if(!r||typeof r[key]!=='string')throw Error('Invalid Env profile.');
        p.filters.push({id:C.id(),type,value:type==='method'?r[key].toUpperCase():type==='regex'&&r[key].trim()?'(?i)'+r[key]:r[key],enabled:enabled(r)});
      }
    }
    if(['tabFilters','tabGroupFilters','windowFilters'].some(key=>list(key).some(enabled)))p.tabScope={mode:'selected',tabs:[],groups:[],windows:[],expired:true};
    return p;
  }
  root.HeaderlyImport={headers,profiles};
  if(typeof module!=='undefined')module.exports=root.HeaderlyImport;
})(globalThis);
