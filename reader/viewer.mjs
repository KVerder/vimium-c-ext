import * as pdf from "./pdf/build/pdf.mjs"
pdf.GlobalWorkerOptions.workerSrc = new URL("./pdf/build/pdf.worker.mjs", location).href
const {PDFViewer, EventBus, PDFLinkService} = await import("./pdf/web/pdf_viewer.mjs")
const container = document.querySelector("#scroll")
const status = document.querySelector("output")
const eventBus = new EventBus()
const linkService = new PDFLinkService({eventBus, externalLinkTarget: 2})
const viewer = new PDFViewer({container, eventBus, linkService})
linkService.setViewer(viewer)
const toggle = () => document.body.classList.toggle("night")
document.querySelector("#dark").onclick = toggle
chrome.runtime.onMessage.addListener(msg => { if (msg === "userToggleDark") toggle() })
const zoom = factor => viewer.currentScale = Math.max(.25, Math.min(5, viewer.currentScale * factor))
document.querySelector("#plus").onclick = () => zoom(1.2)
document.querySelector("#minus").onclick = () => zoom(1/1.2)
let prefix = "", timer
window.addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input,textarea,select,[contenteditable]")) return
  const key = e.key
  clearTimeout(timer)
  if (/^\d$/.test(key) || (key === "g" && !prefix.endsWith("g"))) {
    prefix = (prefix + key).slice(-7)
    timer = setTimeout(() => prefix = "", 1500)
    e.preventDefault()
    return
  }
  const count = parseInt(prefix) || 1
  const half = container.clientHeight / 2
  const moves = {j:[0,70], k:[0,-70], h:[-70,0], l:[70,0], d:[0,half], u:[0,-half]}
  const move = moves[key]
  if (move) container.scrollBy(move[0]*count, move[1]*count)
  else if (key === "G" && !prefix) container.scrollTop = container.scrollHeight
  else if (key === "G" || (key === "g" && prefix.endsWith("g")))
    viewer.scrollPageIntoView({pageNumber:Math.min(count, viewer.pagesCount)})
  else if (key === "+" || key === "=" || key === "-") zoom(key === "-" ? 1/1.2 : 1.2)
  else { prefix = ""; return }
  prefix = ""
  e.preventDefault()
})
try {
  const source = new URL(decodeURIComponent(location.search.slice(1)))
  if (!/^(https?|file):$/.test(source.protocol)) throw Error("Unsupported URL")
  const page = Number(new URLSearchParams(source.hash.slice(1)).get("page"))
  source.hash = "native"
  document.querySelector("#original").href = source.href
  document.title = decodeURIComponent(source.pathname.split("/").pop()) || "PDF"
  source.hash = ""
  const task = pdf.getDocument({url:source.href, withCredentials:true, isEvalSupported:false,
    cMapUrl:"./pdf/cmaps/", cMapPacked:true, standardFontDataUrl:"./pdf/standard_fonts/", wasmUrl:"./pdf/wasm/"})
  task.onPassword = update => {
    const value = prompt("PDF password")
    if (value === null) { status.value = "Cancelled"; task.destroy() }
    else update(value)
  }
  const doc = await task.promise
  const show = () => status.value = viewer.currentPageNumber + " / " + doc.numPages
  eventBus.on("pagechanging", show)
  eventBus.on("pagesinit", () => {
    viewer.currentScaleValue = "page-width"
    if (page > 0 && page <= doc.numPages) viewer.currentPageNumber = page
    show()
    container.focus()
  })
  linkService.setDocument(doc)
  viewer.setDocument(doc)
} catch (error) { status.value = "Cannot load PDF. Try Native viewer."; console.error(error) }
