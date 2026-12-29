import {chromium} from "playwright-core"
import {resolve,join} from "node:path"
import {tmpdir} from "node:os"
import {createServer} from "node:http"
import {writeFileSync,mkdtempSync} from "node:fs"
import {pathToFileURL} from "node:url"
const dir = resolve("dist")
const temp = mkdtempSync(join(tmpdir(),"vim-test-"))
const ctx = await chromium.launchPersistentContext(join(temp,"profile"),{
 executablePath:process.env.BRAVE || process.env.LOCALAPPDATA+"/BraveSoftware/Brave-Browser/Application/brave.exe",
 headless:true,args:["--disable-extensions-except="+dir,"--load-extension="+dir,"--no-first-run"]})
const server = createServer((req,res)=>{
 if(req.url.startsWith("/paper")) {res.setHeader("Content-Type","application/pdf");res.end(data)}
 else res.end("<body style='height:4000px'>Sample</body>")
})
let data
try {
 const p=ctx.pages()[0]
 p.on("pageerror",e=>console.log(e.message))
 p.on("console",m=>{if(m.type()==="error") console.log(m.text().slice(0,200))})
 await p.setContent("<h1>First</h1><h1 style='break-before:page'>Second</h1>")
 data=await p.pdf()
 writeFileSync(join(temp,"sample.pdf"),data)
 await new Promise(r=>server.listen(0,"127.0.0.1",r))
 const url="http://127.0.0.1:"+server.address().port
 await p.goto(url)
 await p.waitForTimeout(900)
 console.log(ctx.serviceWorkers().map(w=>w.url()))
 await p.keyboard.press("j")
 await p.waitForTimeout(400)
 console.log("web scroll",await p.evaluate(()=>scrollY))
 const worker=ctx.serviceWorkers()[0]
 if(worker) console.log(await worker.evaluate(async()=> (await chrome.commands.getAll()).find(x=>x.name==="toggleDark")))
 for(const link of [url+"/paper",pathToFileURL(join(temp,"sample.pdf")).href]){
 await p.goto(link).catch(()=>{})
 await p.waitForTimeout(1600)
 console.log(p.url(),await p.locator("body").innerText({timeout:3000}))
 if(!p.url().includes("reader/index")) continue
 await p.keyboard.press("G")
 await p.keyboard.press("Control+Shift+c")
 await p.waitForTimeout(350)
 console.log(await p.evaluate(()=>[document.querySelector("main").scrollTop,document.body.className,document.querySelectorAll("canvas").length]))
 }
} finally {server.close();await ctx.close()}
