const extensionApi = globalThis.browser ?? globalThis.chrome;

extensionApi.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    extensionApi.tabs.create({
      url: extensionApi.runtime.getURL('index.html'),
    });
  }
});

// 处理来自新标签页的搜索请求
extensionApi.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'search') {
    const query = message.query;
    const openInNewTab = message.openInNewTab === true;

    // 使用浏览器默认搜索引擎
    if (extensionApi.search && extensionApi.search.search) {
      // Firefox API
      const searchOptions = { query };
      const senderTabId = sender?.tab?.id;
      if (!openInNewTab && Number.isInteger(senderTabId)) {
        searchOptions.tabId = senderTabId;
      }
      extensionApi.search.search(searchOptions).then(() => {
        sendResponse({ success: true });
      }).catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    } else if (extensionApi.search && extensionApi.search.query) {
      // Chrome/Edge API
      const disposition = openInNewTab ? 'NEW_TAB' : 'CURRENT_TAB';
      extensionApi.search.query({ text: query, disposition }).then(() => {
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
    if (extensionApi.bookmarks && extensionApi.bookmarks.getTree) {
      extensionApi.bookmarks.getTree().then((bookmarkTree) => {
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
