const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:'chromium'});
  try{
    const svg=await fs.readFile(path.resolve('outputs/extension/icons/source.svg'),'utf8');
    const page=await browser.newPage();
    for(const size of [16,32,48,128]){
      await page.setViewportSize({width:size,height:size});
      await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('width="128" height="128"',`width="${size}" height="${size}"`)}</body></html>`);
      await page.screenshot({path:path.resolve(`outputs/extension/icons/icon-${size}.png`),omitBackground:true});
    }
  }finally{await browser.close()}
})();
