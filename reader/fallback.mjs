window.addEventListener("keydown", event => {
  if (event.isTrusted && event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey &&
      event.code === "KeyC" && !event.repeat && chrome.runtime.id) {
    chrome.runtime.sendMessage("vimiumExtDarkFallback").catch(() => {})
  }
}, true)
if (document.contentType === "application/pdf" && window === top) {
  chrome.runtime.sendMessage("vimiumExtPDF").catch(() => {})
}
