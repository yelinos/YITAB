/* eslint-disable no-undef */
if (typeof browser === 'undefined') {
  var browser = chrome;
}

browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    browser.tabs.create({
      url: browser.runtime.getURL('index.html'),
    });
  }
});

// 处理来自新标签页的搜索请求
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'search') {
    const query = message.query;

    // 使用浏览器默认搜索引擎
    if (browser.search && browser.search.search) {
      // Firefox API
      browser.search.search({ query }).then(() => {
        sendResponse({ success: true });
      }).catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    } else if (browser.search && browser.search.query) {
      // Chrome/Edge API
      browser.search.query({ text: query, disposition: 'CURRENT_TAB' }).then(() => {
        sendResponse({ success: true });
      }).catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    } else {
      sendResponse({ success: false, error: 'Search API not available' });
    }

    return true; // 保持消息通道开放以支持异步响应
  }

  // 获取书签树
  if (message.type === 'getBookmarks') {
    if (browser.bookmarks && browser.bookmarks.getTree) {
      browser.bookmarks.getTree().then((bookmarkTree) => {
        sendResponse({ success: true, bookmarks: bookmarkTree });
      }).catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    } else {
      sendResponse({ success: false, error: 'Bookmarks API not available' });
    }
    return true;
  }
});
