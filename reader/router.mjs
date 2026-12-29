const reader = chrome.runtime.getURL("reader/index.html")
async function route({frameId, tabId, url, documentId}) {
  if (frameId || !/^(https?|file):/.test(url) || url.endsWith("#native")) return
  try {
    const [doc] = await chrome.scripting.executeScript({
      target: {tabId, documentIds: [documentId]}, injectImmediately: true,
      func: () => document.contentType
    })
    if (doc.result !== "application/pdf") return
    const tab = await chrome.tabs.get(tabId)
    if (tab.url === url && (!tab.pendingUrl || tab.pendingUrl === url))
      await chrome.tabs.update(tabId, {url: reader + "?" + encodeURIComponent(url)})
  } catch { /* Restricted documents and closed tabs. */ }
}

chrome.webNavigation.onCommitted.addListener(route)
chrome.webNavigation.onCompleted.addListener(route)
chrome.commands.onCommand.addListener(toggle)
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg === "vimiumExtPDF" && sender.frameId === 0 && sender.tab && !sender.url.endsWith("#native")) {
    chrome.tabs.update(sender.tab.id, {url: reader + "?" + encodeURIComponent(sender.url)}).catch(() => {})
    return
  }
  if (msg !== "vimiumExtDarkFallback" || !sender.tab) return
  chrome.commands.getAll().then(commands => {
    if (!commands.find(c => c.name === "userToggleDark")?.shortcut)
      toggle("userToggleDark", sender.tab)
  })
})

async function toggle(command, tab) {
  if (command !== "userToggleDark" || !tab?.id) return
  if (tab.url.startsWith(reader + "?")) {
    await chrome.tabs.sendMessage(tab.id, "userToggleDark").catch(() => {})
  } else {
    await chrome.scripting.executeScript({target: {tabId: tab.id}, func: () => {
      const id = "vimium-c-ext-night"
      const old = document.querySelector("style#" + id)
      if (old) return old.remove()
      const style = document.createElement("style")
      style.id = id
      style.textContent = "html{background:white!important;filter:invert(1) hue-rotate(180deg)!important}img,video,canvas{filter:invert(1) hue-rotate(180deg)!important}"
      document.documentElement.append(style)
    }}).catch(() => {})
  }
}
