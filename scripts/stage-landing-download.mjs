import {readFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const release=await readFile(join(root,'landing/release.tsx'),'utf8');
const version=release.match(/version: '([^']+)'/)[1];
const bytes=Number(release.match(/bytes: (\d+)/)[1]);
const sha256=release.match(/sha256: '([^']+)'/)[1];
const file=`Headerly-${version}.zip`,source=join(root,'outputs',file);
const payload=await readFile(source);
if(payload.length!==bytes||createHash('sha256').update(payload).digest('hex')!==sha256)throw Error('Release ZIP differs from landing/release.tsx. Update release metadata before publishing.');
const destination=join(root,'outputs/landing/downloads');
await mkdir(destination,{recursive:true});
await copyFile(source,join(destination,file));
console.log(`Staged verified download: ${file} (${bytes} bytes)`);
// Embed the shipped editor in web-preview mode, without extension permissions.
const demo=join(root,'outputs/landing/demo');
await mkdir(demo,{recursive:true});
for(const name of ['popup.html','ui.js','ui.css','ui-dist.js']){
  await copyFile(join(root,'outputs/extension',name),join(demo,name));
}
console.log('Staged current extension UI for the isolated web demo');
