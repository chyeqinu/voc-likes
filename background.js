// VOC点赞助手 - Background Service Worker

const STORAGE_KEY = 'voc_proxy_config';

// 加载配置
function loadConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      resolve(result[STORAGE_KEY] || null);
    });
  });
}

// 保存配置
function saveConfig(config) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: config }, resolve);
  });
}

// 设置代理（全局代理模式）
function setProxy(config, callback) {
  if (!config || !config.enabled || !config.host || !config.port) {
    clearProxy(callback);
    return;
  }

  const proxyConfig = {
    mode: 'fixed_servers',
    rules: {
      singleProxy: {
        scheme: config.type === 'socks5' ? 'socks5' : config.type === 'socks4' ? 'socks4' : 'http',
        host: config.host,
        port: parseInt(config.port, 10)
      }
    }
  };

  chrome.proxy.settings.set({ value: proxyConfig, scope: 'regular' }, () => {
    if (chrome.runtime.lastError) {
      console.error('[VOC代理] 设置失败:', chrome.runtime.lastError);
      callback({ success: false, error: chrome.runtime.lastError.message });
    } else {
      console.log('[VOC代理] 已设置:', config.type + '://' + config.host + ':' + config.port);
      callback({ success: true, config });
    }
  });
}

// 清除代理
function clearProxy(callback) {
  chrome.proxy.settings.clear({ scope: 'regular' }, () => {
    console.log('[VOC代理] 已清除');
    callback({ success: true });
  });
}

// 监听消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[VOC后台] 收到:', request.type);

  if (request.type === 'SET_PROXY') {
    setProxy(request.config, (response) => {
      if (response.success) {
        saveConfig(request.config);
      }
      sendResponse(response);
    });
    return true;
  }

  if (request.type === 'CLEAR_PROXY') {
    clearProxy((response) => {
      saveConfig({ enabled: false });
      sendResponse(response);
    });
    return true;
  }

  if (request.type === 'GET_PROXY_STATUS') {
    loadConfig().then((config) => {
      sendResponse({
        config: config,
        isConfigured: config && config.enabled && config.host && config.port
      });
    });
    return true;
  }
});

// 启动时恢复
chrome.runtime.onStartup.addListener(() => {
  console.log('[VOC] 启动');
  loadConfig().then((config) => {
    if (config && config.enabled && config.host && config.port) {
      setProxy(config, () => {});
    }
  });
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('[VOC] 安装');
  loadConfig().then((config) => {
    if (config && config.enabled && config.host && config.port) {
      setProxy(config, () => {});
    }
  });
});

// 立即检查
loadConfig().then((config) => {
  if (config && config.enabled && config.host && config.port) {
    console.log('[VOC] 恢复代理:', config.host + ':' + config.port);
    setProxy(config, () => {});
  }
});
