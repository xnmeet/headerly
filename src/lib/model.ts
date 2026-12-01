import '../../outputs/extension/core.js';
import '../../outputs/extension/history.js';

export type Section = 'request' | 'response';
export type Operation = 'set' | 'append' | 'remove';
export type FilterType = 'include' | 'exclude' | 'method' | 'resource';
export interface HeaderRow {id:string;name:string;value:string;enabled:boolean;op:Operation;comment:string}
export interface Filter {id:string;type:FilterType;value:string;enabled:boolean}
export interface Compiled {request:Pick<HeaderRow,'name'|'value'|'op'>[];response:Pick<HeaderRow,'name'|'value'|'op'>[];filters:Pick<Filter,'type'|'value'>[];tabOnly:boolean;tabId:number|null}
export interface Profile {id:string;name:string;request:HeaderRow[];response:HeaderRow[];filters:Filter[];requestOn:boolean;responseOn:boolean;filtersOn:boolean;tabOnly:boolean;tabId:number|null;committed:Compiled;error:string}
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
  // Chrome APIs are isolated to store.ts; data crossing the bridge is typed below.
  var chrome: any;
}
export const C = globalThis.HeaderlyCore;
export const H = globalThis.HeaderlyHistory;
export const installed = location.protocol === 'chrome-extension:' && !!globalThis.chrome?.runtime?.id;
export const current = (state:State) => state.profiles.find(p=>p.id===state.active)!;
export const filterLabels:Record<FilterType,string>={include:'包含 URL',exclude:'排除 URL',method:'请求方法',resource:'资源类型'};
export const resourceLabels:Record<string,string>={xmlhttprequest:'Fetch / XHR',main_frame:'页面',sub_frame:'子页面',image:'图片',script:'脚本',stylesheet:'样式',font:'字体',media:'媒体',other:'其他'};
