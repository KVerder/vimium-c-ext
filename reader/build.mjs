import {cpSync, mkdirSync, readFileSync, writeFileSync} from "node:fs"
const copy = path => cpSync(path,"dist/"+path,{recursive:true,filter:p=>!p.endsWith(".ts")})
mkdirSync("dist/reader",{recursive:true})
for (const dir of ["_locales","background","content","front","icons","lib","pages","i18n"]) copy(dir)
for (const file of ["LICENSE.txt","reader/fallback.mjs","reader/index.html","reader/router.mjs","reader/viewer.mjs"]) copy(file)
for (const path of ["build/pdf.mjs","build/pdf.worker.mjs","web/pdf_viewer.mjs","web/pdf_viewer.css","web/images","cmaps","standard_fonts","wasm","LICENSE"])
  cpSync("reader/node_modules/pdfjs-dist/"+path,"dist/reader/pdf/"+path,{recursive:true})
const manifest = JSON.parse(readFileSync("manifest.json"))
delete manifest.key
delete manifest.update_url
manifest.homepage_url = "https://github.com/KVerder/vimium-c-ext"
writeFileSync("dist/manifest.json",JSON.stringify(manifest,null,2))
