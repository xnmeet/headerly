/* Emit an apply_patch patch from the official registry. No direct file writes.
   Usage: node scripts/shadcn-patch.cjs | apply_patch
   Changes: local imports, fixed-light Sonner and no focus border/ring. */
const components=['button','input','checkbox','switch','dropdown-menu','select','dialog','tooltip','badge','textarea','sonner'];
(async()=>{
  const files=[];
  for(const name of components){
    const response=await fetch(`https://ui.shadcn.com/r/styles/new-york-v4/${name}.json`);
    if(!response.ok)throw Error(`Registry ${name}: ${response.status}`);
    const item=await response.json();
    for(const file of item.files){
      let code=file.content.replace(/from "cn"/g,'from "@/lib/utils"').replaceAll('@/registry/new-york-v4/ui/','@/components/ui/');
      code=code.replace(/(?:dark:)?focus(?:-visible)?:(?:border-ring|ring[^\s"]*)\s*/g,'');
      if(name==='tooltip')code=code.replace(/\s*<TooltipPrimitive\.Arrow\b[^>]*\/>/g,'');
      if(name==='dialog')code='import {t} from "@/lib/i18n";\n'+code.replace(/>Close</g,'>{t("Close")}<');
      if(name==='checkbox')code=code.replace('import { CheckIcon }','import { CheckIcon, MinusIcon }').replace('<CheckIcon className="size-3.5" />','{props.checked === "indeterminate" ? <MinusIcon className="size-3.5" /> : <CheckIcon className="size-3.5" />}');
      if(name==='sonner')code=code.replace(/import \{ useTheme \} from "next-themes"\n/,'').replace(/  const \{ theme = "system" \} = useTheme\(\)\n/,'').replace('theme={theme as ToasterProps["theme"]}','theme="light"');
      files.push([file.path.split('/').at(-1),code]);
    }
  }
  process.stdout.write('*** Begin Patch\n');
  for(const [name,code] of files)process.stdout.write(`*** Add File: src/components/ui/${name}\n`+code.split('\n').map(line=>'+'+line).join('\n')+'\n');
  process.stdout.write('*** End Patch\n');
})().catch(error=>{console.error(error);process.exitCode=1});
