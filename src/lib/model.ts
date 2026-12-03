import '../../extension/url-guard.js';
import '../../extension/core.js';
import '../../extension/history.js';
import '../../extension/importers.js';

export type Section = 'request' | 'response' | 'cookie';
export type Operation = 'set' | 'append' | 'remove';
export type FilterType = 'include' | 'exclude' | 'regex' | 'excludeRegex' | 'method' | 'resource' | 'pageDomain' | 'initiatorDomain' | 'requestDomain' | 'excludeDomain';
export interface TabScope {mode:'selected';tabs:number[];groups:number[];windows:number[];expired?:boolean}
export type RowSection=Section|'query'|'csp';
export type RuleSection=RowSection|'redirects';
export interface RedirectRow {id:string;from:string;to:string;enabled:boolean;mode?:'exact'|'text'|'regex';comment?:string}
export interface HeaderRow {id:string;name:string;value:string;enabled:boolean;op:Operation;comment:string}
export interface Filter {id:string;type:FilterType;value:string;enabled:boolean}
export interface Compiled {request:Pick<HeaderRow,'name'|'value'|'op'>[];response:Pick<HeaderRow,'name'|'value'|'op'>[];query:Pick<HeaderRow,'name'|'value'|'op'>[];redirects:Pick<RedirectRow,'from'|'to'|'mode'>[];filters:Pick<Filter,'type'|'value'>[];tabOnly:boolean;tabId:number|null;tabScope?:TabScope;tabIds?:number[]}
export interface Profile {id:string;name:string;request:HeaderRow[];response:HeaderRow[];cookie:HeaderRow[];query:HeaderRow[];csp:HeaderRow[];redirects:RedirectRow[];filters:Filter[];requestOn:boolean;responseOn:boolean;cookieOn:boolean;cookieMode?:'replace'|'append';queryOn:boolean;cspOn:boolean;redirectsOn:boolean;filtersOn:boolean;tabScope?:TabScope;tabOnly:boolean;tabId:number|null;committed:Compiled;error:string}
export interface State {version:4;revision:number;active:string;profiles:Profile[];paused:boolean}
interface Core {
  fresh:()=>State;profile:(name:string)=>Profile;row:(name?:string,value?:string)=>HeaderRow;
  clone:<T>(value:T)=>T;id:()=>string;sensitive:(name:string)=>boolean;
  compile:(p:Profile)=>Compiled;validateState:(value:unknown)=>State;
  METHODS:string[];RESOURCES:string[];
}
declare global {
  var HeaderlyCore: Core;
  var HeaderlyHistory: {KEY:string;remember:(previous:unknown,used:string[])=>string[]};
  var HeaderlyImport:{headers:(text:string)=>HeaderRow[];profiles:(data:unknown)=>Profile[]};
  // Chrome APIs are isolated to store.ts; data crossing the bridge is typed below.
  var chrome: any;
}
export const C = globalThis.HeaderlyCore;
export const H = globalThis.HeaderlyHistory;
export const installed = location.protocol === 'chrome-extension:' && !!globalThis.chrome?.runtime?.id;
export const current = (state:State) => state.profiles.find(p=>p.id===state.active)!;
export const filterLabels:Record<FilterType,string>={include:'Include URL',exclude:'Exclude URL',regex:'Include regex',excludeRegex:'Exclude regex',pageDomain:'Page domain',initiatorDomain:'Initiator domain',requestDomain:'Request domain',excludeDomain:'Exclude domain',method:'Method',resource:'Resource'};
export const resourceLabels:Record<string,string>={xmlhttprequest:'Fetch / XHR',main_frame:'Page',sub_frame:'Subframe',image:'Image',script:'Script',stylesheet:'Stylesheet',font:'Font',media:'Media',other:'Other',object:'Object',ping:'Ping',csp_report:'CSP report',websocket:'WebSocket',webtransport:'WebTransport',webbundle:'Web bundle'};
