const {chromium}=require("playwright")
const fs=require("node:fs"),path=require("node:path")
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
 const p=await b.newPage()
 await p.setContent('<style>*{margin:0}</style>'+fs.readFileSync('brand/icon.svg','utf8'))
 for(const size of [256,512]){
  await p.setViewportSize({width:size,height:size})
  await p.evaluate(s=>{document.querySelector('svg').style.cssText='width:'+s+'px;height:'+s+'px'},size)
  const data=await p.screenshot({omitBackground:true})
  for(const dir of ['brand','custom_components/light_captain/brand']){
   const base=path.join(process.argv[2]||'.',dir)
   fs.mkdirSync(base,{recursive:true})
   fs.writeFileSync(path.join(base,size===256?'icon.png':'icon@2x.png'),data)
  }
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
