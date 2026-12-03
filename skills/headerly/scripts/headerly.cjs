#!/usr/bin/env node
/* Dependency-free CLI + Chrome native host. Node 18+, macOS/Linux. */
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),crypto=require('node:crypto');
const {StringDecoder}=require('node:string_decoder');
const MAX=524288,HOST='com.headerly.agent';
const base=path.resolve(process.env.HEADERLY_HOME||path.join(os.homedir(),'.headerly'));
const run=path.join(base,'run');
function privateDir(dir){fs.mkdirSync(dir,{recursive:true,mode:0o700});const s=fs.lstatSync(dir);if(!s.isDirectory()||s.isSymbolicLink()||s.uid!==process.getuid())throw Error('Unsafe bridge directory.');fs.chmodSync(dir,0o700);}
function failure(code,message){return {v:1,ok:false,error:{code,message}};}
function nativeWrite(message){const body=Buffer.from(JSON.stringify(message));if(body.length>MAX+4096)throw Error('Native response too large.');const size=Buffer.alloc(4);size.writeUInt32LE(body.length);process.stdout.write(Buffer.concat([size,body]));}
function nativeHost(){
  process.umask(0o077);privateDir(base);privateDir(run);
  let input=Buffer.alloc(0),server,socketPath,metadataPath,owns=false,started=false;
  const pending=new Map();
  const stop=()=>{for(const {client,timer}of pending.values()){clearTimeout(timer);client.destroy();}if(owns){try{fs.unlinkSync(socketPath);}catch{}try{fs.unlinkSync(metadataPath);}catch{}}process.exit(0);};
  process.on('SIGTERM',stop);process.on('SIGINT',stop);process.stdin.on('end',stop);process.stdin.on('error',stop);process.stdout.on('error',stop);
  function hello(message){
    if(started)throw Error('Duplicate hello.');started=true;
    if(!/^[a-f0-9]{32}$/.test(message.instance)||! /^[a-p]{32}$/.test(message.extensionId))throw Error('Invalid handshake.');
    const origin=process.argv[3];
    if(origin!==`chrome-extension://${message.extensionId}/`)throw Error('Native caller mismatch.');
    socketPath=path.join(run,message.instance+'.sock');metadataPath=path.join(run,message.instance+'.json');
    if(Buffer.byteLength(socketPath)>100)throw Error('HEADERLY_HOME is too long for a Unix socket.');
    function listen(){
      server=net.createServer(client=>{
        let bytes=0,chunks='',sent=false;const decoder=new StringDecoder('utf8');client.setTimeout(65000,()=>client.destroy());
        client.on('error',()=>{});
        client.on('data',part=>{
          if(sent)return;bytes+=part.length;if(bytes>MAX){client.end(JSON.stringify(failure('TOO_LARGE','Command exceeds 512 KiB.'))+'\n');return;}
          chunks+=decoder.write(part);const end=chunks.indexOf('\n');if(end<0)return;sent=true;
          let command;try{command=JSON.parse(chunks.slice(0,end));}catch{client.end(JSON.stringify(failure('INVALID_JSON','Invalid JSON.'))+'\n');return;}
          if(pending.size>=16){client.end(JSON.stringify(failure('BUSY','Too many pending commands.'))+'\n');return;}
          const transportId=crypto.randomUUID();
          const timer=setTimeout(()=>{pending.delete(transportId);client.end(JSON.stringify(failure('TIMEOUT','Outcome unknown. Read status before retrying a write.'))+'\n');},60000);
          pending.set(transportId,{client,timer});
          client.on('close',()=>{clearTimeout(timer);pending.delete(transportId);});
          nativeWrite({type:'command',transportId,command});
        });
      });
      server.on('error',error=>{process.stderr.write(error.message+'\n');stop();});
      server.listen(socketPath,()=>{
        owns=true;fs.chmodSync(socketPath,0o600);
        fs.writeFileSync(metadataPath,JSON.stringify({connection:message.instance,extensionId:message.extensionId,version:message.version,pid:process.pid}),{mode:0o600});
        nativeWrite({type:'ready'});
      });
    }
    if(fs.existsSync(socketPath)){
      const probe=net.createConnection(socketPath);probe.on('connect',()=>{probe.destroy();process.stderr.write('Connection already active.\n');stop();});
      probe.on('error',error=>{if(error.code!=='ECONNREFUSED'&&error.code!=='ENOENT')return stop();try{fs.unlinkSync(socketPath);}catch{}listen();});
    }else listen();
  }
  process.stdin.on('data',part=>{
    try{
      input=Buffer.concat([input,part]);
      while(input.length>=4){const length=input.readUInt32LE(0);if(length>MAX||!length)throw Error('Invalid native frame size.');if(input.length<length+4)break;
        const message=JSON.parse(input.subarray(4,4+length).toString());input=input.subarray(4+length);
        if(message.type==='hello')hello(message);
        else if(message.type==='result'){
          const p=pending.get(message.transportId);if(!p)continue;clearTimeout(p.timer);pending.delete(message.transportId);p.client.end(JSON.stringify(message.result)+'\n');
        }
      }
    }catch(error){process.stderr.write(error.message+'\n');stop();}
  });
}
function option(args,name){const i=args.indexOf(name);if(i<0)return undefined;const value=args[i+1];if(!value||value.startsWith('--'))throw Error(`Missing ${name}.`);args.splice(i,2);return value;}
function readBounded(file){
  const fd=file===0?0:fs.openSync(file,'r');
  try{
    if(file!==0){const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size>MAX)throw Error('Input must be a JSON file no larger than 512 KiB. Split edits into batches.');}
    const chunks=[];let total=0;
    while(total<=MAX){const part=Buffer.alloc(Math.min(16384,MAX+1-total)),n=fs.readSync(fd,part,0,part.length,null);if(!n)break;chunks.push(part.subarray(0,n));total+=n;}
    if(total>MAX)throw Error('Input exceeds 512 KiB. Split edits into batches.');return Buffer.concat(chunks).toString('utf8');
  }finally{if(file!==0)fs.closeSync(fd);}
}
function connections(){
  if(!fs.existsSync(run))return [];
  return fs.readdirSync(run).filter(n=>/^[a-f0-9]{32}\.json$/.test(n)).flatMap(n=>{try{const data=JSON.parse(fs.readFileSync(path.join(run,n),'utf8'));process.kill(data.pid,0);if(!fs.existsSync(path.join(run,data.connection+'.sock')))return [];return [data];}catch{return [];}});
}
function manifestDirectory(browser){
  const mac={'chrome':'Google/Chrome','chromium':'Chromium','chrome-testing':'Google/ChromeForTesting'};
  const linux={'chrome':'google-chrome','chromium':'chromium','chrome-testing':'google-chrome-for-testing'};
  if(!mac[browser])throw Error('Browser must be chrome, chromium or chrome-testing.');
  if(process.platform==='darwin')return path.join(os.homedir(),'Library/Application Support',mac[browser],'NativeMessagingHosts');
  if(process.platform==='linux')return path.join(os.homedir(),'.config',linux[browser],'NativeMessagingHosts');
  throw Error('This bridge supports macOS and Linux. Windows named-pipe transport is not implemented.');
}
function install(args){
  const extensionId=option(args,'--extension-id'),browser=option(args,'--browser')||'chrome',dir=option(args,'--manifest-dir')||manifestDirectory(browser);
  if(!/^[a-p]{32}$/.test(extensionId||'')||args.length)throw Error('install --extension-id <32-character-id> [--browser chrome|chromium|chrome-testing]');
  privateDir(base);privateDir(run);
  const entry=path.join(base,'host.cjs'),launcher=path.join(base,'native-host');
  const shell=s=>"'"+s.replaceAll("'","'\\''")+"'";
  fs.copyFileSync(__filename,entry);fs.chmodSync(entry,0o600);
  fs.writeFileSync(launcher,`#!/bin/sh\nexport HEADERLY_HOME=${shell(base)}\nexec ${shell(process.execPath)} ${shell(entry)} native "$@"\n`,{mode:0o700});fs.chmodSync(launcher,0o700);
  fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,HOST+'.json');
  let origins=[];if(fs.existsSync(file)){const prior=JSON.parse(fs.readFileSync(file));if(prior.name!==HOST)throw Error('Unexpected existing host manifest.');origins=prior.allowed_origins||[];}
  const manifest={name:HOST,description:'Headerly local agent bridge',path:launcher,type:'stdio',allowed_origins:[...new Set([...origins,`chrome-extension://${extensionId}/`])]};
  fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n',{mode:0o600});
  return {ok:true,manifest:file,next:'Reload Headerly once, then run connections. No browser UI is needed for subsequent commands.'};
}
async function request(command,connection){
  const found=connections(),selected=connection?found.find(x=>x.connection===connection):found.length===1?found[0]:null;
  if(!selected)throw Error(found.length>1?'Multiple browser profiles connected. Pass --connection from connections.':'Bridge not connected. Install the host and reload Headerly; Chrome must be running.');
  const body=JSON.stringify(command)+'\n';if(Buffer.byteLength(body)>MAX)throw Error('Command exceeds 512 KiB.');
  return new Promise((resolve,reject)=>{
    const socket=net.createConnection(path.join(run,selected.connection+'.sock'));let chunks=[],size=0;
    socket.setTimeout(62000,()=>socket.destroy(Error('Timeout: outcome unknown; read status before retrying.')));
    socket.on('connect',()=>socket.write(body));socket.on('error',reject);
    socket.on('data',part=>{size+=part.length;if(size>MAX)return socket.destroy(Error('Response too large.'));chunks.push(part);const text=Buffer.concat(chunks).toString();if(text.includes('\n')){try{resolve(JSON.parse(text.split('\n')[0]));}catch(e){reject(e);}socket.destroy();}});
    socket.on('end',()=>reject(Error('Bridge disconnected: outcome unknown; read status before retrying.')));
  });
}
async function main(args){
  const op=args.shift();if(op==='native')return nativeHost();
  if(op==='install')return install(args);
  if(op==='connections')return {ok:true,connections:connections()};
  if(op==='help'||!op)return {usage:'node headerly.cjs install --extension-id ID | connections | status | call OP [--params JSON | --file PATH | --stdin] [--revision N] [--request-id ID] [--connection ID] | prepare --file PATH | start --file PATH | send --stdin',notes:'prepare/start obtain revision internally. Never auto-retry writes. Use schema for fields. JSON input bounded to 512 KiB.'};
  const connection=option(args,'--connection');
  if(op==='send'){if(args.join(' ')!=='--stdin')throw Error('Use send --stdin.');return request(JSON.parse(readBounded(0)),connection);}
  const action=op==='status'?'status':op==='prepare'?'change.prepare':op==='start'?'session.start':op==='call'?args.shift():null;if(!action)throw Error('Unknown command. Run help.');
  const paramsText=option(args,'--params'),file=option(args,'--file'),revision=option(args,'--revision'),requestId=option(args,'--request-id'),stdin=args.includes('--stdin');
  if(stdin)args.splice(args.indexOf('--stdin'),1);
  if(args.length||[paramsText!==undefined,!!file,stdin].filter(Boolean).length>1)throw Error('Choose one of --params, --file or --stdin.');
  if(revision!==undefined&&!/^\d+$/.test(revision))throw Error('Revision must be a nonnegative integer.');
  if(paramsText!==undefined&&Buffer.byteLength(paramsText)>MAX)throw Error('Input exceeds 512 KiB.');
  const params=JSON.parse(paramsText??(file?readBounded(file):stdin?readBounded(0):'{}'));
  let expectedRevision=revision===undefined?undefined:Number(revision);
  if(['prepare','start'].includes(op)&&expectedRevision===undefined){
    const status=await request({v:1,id:crypto.randomUUID(),op:'status'},connection);if(!status.ok)return status;expectedRevision=status.revision;
  }
  return request({v:1,id:requestId||crypto.randomUUID(),op:action,params,...(expectedRevision===undefined?{}:{expectedRevision})},connection);
}
if(require.main===module)main(process.argv.slice(2)).then(result=>{if(result){console.log(JSON.stringify(result,null,2));if(result.ok===false)process.exitCode=1;}}).catch(error=>{console.log(JSON.stringify(failure('BRIDGE_ERROR',error.message)));process.exitCode=1;});
module.exports={request,connections,MAX};
