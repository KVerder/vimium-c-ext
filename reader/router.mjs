const reader = chrome.runtime.getURL("reader/index.html")
chrome.webNavigation.onCommitted.addListener(async ({frameId, tabId, url, documentId}) => {
  if (frameId || !/^(https?|file):/.test(url) || url.endsWith("#native")) return
  try {
    const [doc] = await chrome.scripting.executeScript({
      target: {tabId, documentIds: [documentId]}, injectImmediately: true,
      func: () => document.contentType
    })
    if (doc.result !== "application/pdf") return
    const tab = await chrome.tabs.get(tabId)
    if (tab.url === url && !tab.pendingUrl)
      await chrome.tabs.update(tabId, {url: reader + "?" + encodeURIComponent(url)})
  } catch { /* Restricted documents and closed tabs. */ }
})

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "toggleDark" || !tab?.id) return
  if (tab.url.startsWith(reader + "?")) {
    await chrome.tabs.sendMessage(tab.id, "toggleDark").catch(() => {})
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
})
