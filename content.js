// VOC点赞助手 - Content Script

(function() {
  'use strict';

  // 配置
  const CONFIG = {
    url: 'https://pub-userapi.voc.com.cn/Tougao/tougaoUp',
    method: 'POST',
    defaultInterval: 200
  };

  // 状态
  let state = {
    appid: null,
    showid: null,
    interval: CONFIG.defaultInterval,
    isRunning: false,
    loopId: null,
    currentCount: '—',
    // 代理状态
    proxy: {
      enabled: false,
      type: 'http',
      host: '',
      port: '',
      username: '',
      password: ''
    },
    proxyConnected: false,
    showProxySection: false
  };

  // DOM 元素
  let fab, panel;

  // 从 URL 中提取 ID
  function extractIds() {
    const hash = window.location.hash;
    if (!hash || hash.indexOf('detail') === -1) {
      return { appid: null, showid: null };
    }

    const paramsStr = hash.split('?')[1] || '';
    const params = new URLSearchParams(paramsStr);

    return {
      appid: params.get('id'),
      showid: params.get('showid')
    };
  }

  // 发送点赞请求
  async function sendLikeRequest() {
    if (!state.appid || !state.showid) return null;

    const startTime = Date.now();

    try {
      const res = await fetch(CONFIG.url, {
        method: CONFIG.method,
        headers: {
          'accept': 'application/json, text/plain, */*',
          'content-type': 'application/json;charset=UTF-8'
        },
        body: JSON.stringify({
          id: state.showid,
          appid: state.appid,
          requestTime: Date.now()
        })
      });

      const cost = Date.now() - startTime;
      const text = await res.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }

      return {
        status: res.status,
        ok: res.ok,
        cost,
        response: data
      };
    } catch (err) {
      console.error('[VOC点赞] 请求异常:', err);
      return null;
    }
  }

  // 从响应中提取点赞数
  function extractCount(response) {
    if (!response || typeof response !== 'object') return null;

    return response.count
      ?? response.total
      ?? response.up
      ?? response.value
      ?? response.likes
      ?? response.likeCount
      ?? null;
  }

  // 代理设置相关
  function getProxyConfig() {
    return {
      enabled: state.proxy.enabled,
      type: state.proxy.type,
      host: state.proxy.host,
      port: parseInt(state.proxy.port, 10),
      username: state.proxy.username || undefined,
      password: state.proxy.password || undefined
    };
  }

  function connectProxy() {
    if (!state.proxy.host || !state.proxy.port) {
      alert('请输入代理服务器地址和端口');
      return;
    }

    state.proxy.enabled = true;
    updatePanel();

    const config = getProxyConfig();
    console.log('[VOC面板] 连接代理:', config);

    chrome.runtime.sendMessage({
      type: 'SET_PROXY',
      config: config
    }, (response) => {
      console.log('[VOC面板] 代理响应:', response);
      if (response && response.success) {
        state.proxyConnected = true;
        updatePanel();
      } else if (response && response.error) {
        alert('代理连接失败: ' + response.error);
        state.proxyConnected = false;
        updatePanel();
      }
    });
  }

  function disconnectProxy() {
    state.proxy.enabled = false;
    state.proxyConnected = false;
    updatePanel();

    console.log('[VOC面板] 断开代理');
    chrome.runtime.sendMessage({
      type: 'CLEAR_PROXY'
    });
  }

  function toggleProxy() {
    if (state.proxyConnected) {
      disconnectProxy();
    } else {
      connectProxy();
    }
  }

  // 更新面板显示
  function updatePanel() {
    if (!panel) return;

    // 点赞相关
    const countEl = panel.querySelector('.voc-count-value');
    const appidEl = panel.querySelector('.voc-appid-value');
    const showidEl = panel.querySelector('.voc-showid-value');
    const statusDot = panel.querySelector('.voc-status-dot');
    const statusText = panel.querySelector('.voc-status-text');
    const btn = panel.querySelector('.voc-btn');

    if (countEl) countEl.textContent = state.currentCount;
    if (appidEl) appidEl.textContent = state.appid || '未识别';
    if (showidEl) showidEl.textContent = state.showid || '未识别';

    if (state.isRunning) {
      statusDot?.classList.add('running');
      statusText.textContent = '运行中';
      btn.textContent = '停止点赞';
      btn.className = 'voc-btn voc-btn-stop';
      fab?.classList.add('active');
    } else {
      statusDot?.classList.remove('running');
      statusText.textContent = '已停止';
      btn.textContent = '开始点赞';
      btn.className = 'voc-btn voc-btn-start';
      fab?.classList.remove('active');
    }

    const hasIds = state.appid && state.showid;
    btn.disabled = !hasIds;

    // 代理相关
    const proxyToggleBtn = panel.querySelector('.voc-proxy-toggle');
    const proxySection = panel.querySelector('.voc-proxy-section');
    const proxyHostInput = panel.querySelector('.voc-proxy-host');
    const proxyPortInput = panel.querySelector('.voc-proxy-port');
    const proxyTypeSelect = panel.querySelector('.voc-proxy-type');
    const proxyUsernameInput = panel.querySelector('.voc-proxy-username');
    const proxyPasswordInput = panel.querySelector('.voc-proxy-password');
    const proxyIndicator = panel.querySelector('.voc-proxy-indicator');

    if (proxySection) {
      proxySection.style.display = state.showProxySection ? 'block' : 'none';
    }

    if (proxyToggleBtn) {
      proxyToggleBtn.textContent = state.showProxySection ? '收起代理设置' : '展开代理设置';
    }

    if (proxyHostInput) proxyHostInput.value = state.proxy.host;
    if (proxyPortInput) proxyPortInput.value = state.proxy.port;
    if (proxyTypeSelect) proxyTypeSelect.value = state.proxy.type;
    if (proxyUsernameInput) proxyUsernameInput.value = state.proxy.username;
    if (proxyPasswordInput) proxyPasswordInput.value = state.proxy.password;

    if (proxyToggleBtn) {
      proxyToggleBtn.className = state.proxyConnected
        ? 'voc-btn voc-btn-proxy-active'
        : 'voc-btn voc-btn-proxy';
    }
  }

  // 执行一次点赞
  async function doLike() {
    const result = await sendLikeRequest();

    if (result) {
      const count = extractCount(result.response);
      if (count !== null) {
        state.currentCount = count;
      }
      updatePanel();
    }
  }

  // 开始循环点赞
  async function startLiking() {
    if (state.isRunning) return;
    if (!state.appid || !state.showid) return;

    state.isRunning = true;
    updatePanel();

    await doLike();
    state.loopId = setInterval(doLike, state.interval);
  }

  // 停止循环点赞
  function stopLiking() {
    state.isRunning = false;
    if (state.loopId) {
      clearInterval(state.loopId);
      state.loopId = null;
    }
    updatePanel();
  }

  // 切换状态
  function toggleLiking() {
    if (state.isRunning) {
      stopLiking();
    } else {
      startLiking();
    }
  }

  // 创建悬浮面板
  function createPanel() {
    if (document.getElementById('voc-likes-panel')) return;

    panel = document.createElement('div');
    panel.id = 'voc-likes-panel';
    panel.innerHTML = `
      <div class="voc-panel-header">
        <h3>VOC点赞助手</h3>
        <div class="voc-status-badge">
          <div class="voc-status-dot"></div>
          <span class="voc-status-text">已停止</span>
        </div>
      </div>
      <div class="voc-panel-body">
        <div class="voc-info-row">
          <span class="voc-label">作品ID (appid)</span>
          <span class="voc-value voc-appid-value">${state.appid || '未识别'}</span>
        </div>
        <div class="voc-info-row">
          <span class="voc-label">ShowID (showid)</span>
          <span class="voc-value voc-showid-value">${state.showid || '未识别'}</span>
        </div>
        <div class="voc-info-row">
          <span class="voc-label">当前点赞数</span>
          <span class="voc-value highlight voc-count-value">${state.currentCount}</span>
        </div>
        <div class="voc-slider-row">
          <div class="voc-slider-label">
            <span>点赞间隔</span>
            <div class="voc-interval-input-wrap">
              <input type="number" class="voc-interval-input" min="100" max="10000" step="100" value="${String(state.interval)}">
              <span>ms</span>
            </div>
          </div>
          <input type="range" class="voc-slider" min="100" max="10000" step="100" value="${String(state.interval)}">
        </div>
        <button class="voc-btn voc-btn-start" disabled>开始点赞</button>

        <div class="voc-divider"></div>

        <button class="voc-btn voc-btn-proxy voc-proxy-toggle">展开代理设置</button>

        <div class="voc-proxy-section" style="display: none;">
          <div class="voc-proxy-row">
            <label>类型</label>
            <select class="voc-proxy-type">
              <option value="http">HTTP</option>
              <option value="https">HTTPS</option>
              <option value="socks5">SOCKS5</option>
              <option value="socks4">SOCKS4</option>
            </select>
          </div>
          <div class="voc-proxy-row">
            <label>服务器</label>
            <input type="text" class="voc-proxy-host" placeholder="IP 地址或域名">
          </div>
          <div class="voc-proxy-row">
            <label>端口</label>
            <input type="number" class="voc-proxy-port" placeholder="端口号" min="1" max="65535">
          </div>
          <div class="voc-proxy-row">
            <label>用户名</label>
            <input type="text" class="voc-proxy-username" placeholder="可选">
          </div>
          <div class="voc-proxy-row">
            <label>密码</label>
            <input type="password" class="voc-proxy-password" placeholder="可选">
          </div>
          <div class="voc-proxy-status">
            <span class="voc-proxy-indicator"></span>
            <span class="voc-proxy-status-text">未连接</span>
          </div>
          <button class="voc-btn voc-btn-proxy-toggle">连接代理</button>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    // 绑定事件
    const btn = panel.querySelector('.voc-btn');
    const slider = panel.querySelector('.voc-slider');
    const intervalInput = panel.querySelector('.voc-interval-input');
    const proxyToggle = panel.querySelector('.voc-proxy-toggle');
    const proxyConnectBtn = panel.querySelector('.voc-btn-proxy-toggle');
    const proxyHostInput = panel.querySelector('.voc-proxy-host');
    const proxyPortInput = panel.querySelector('.voc-proxy-port');
    const proxyTypeSelect = panel.querySelector('.voc-proxy-type');
    const proxyUsernameInput = panel.querySelector('.voc-proxy-username');
    const proxyPasswordInput = panel.querySelector('.voc-proxy-password');
    const proxyIndicator = panel.querySelector('.voc-proxy-indicator');
    const proxyStatusText = panel.querySelector('.voc-proxy-status-text');

    function applyInterval(value) {
      let v = parseInt(value, 10);
      if (isNaN(v)) v = 100;
      v = Math.max(100, Math.min(10000, v));
      state.interval = v;
      slider.value = v;
      intervalInput.value = String(v);
      if (state.isRunning) {
        clearInterval(state.loopId);
        state.loopId = setInterval(doLike, state.interval);
      }
    }

    btn.addEventListener('click', toggleLiking);

    slider.addEventListener('input', (e) => {
      applyInterval(e.target.value);
    });

    intervalInput.addEventListener('blur', (e) => {
      applyInterval(e.target.value);
    });

    intervalInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        applyInterval(e.target.value);
        e.target.blur();
      }
    });

    proxyToggle.addEventListener('click', () => {
      state.showProxySection = !state.showProxySection;
      updatePanel();
    });

    proxyTypeSelect.addEventListener('input', (e) => {
      state.proxy.type = e.target.value;
    });

    proxyHostInput.addEventListener('input', (e) => {
      state.proxy.host = e.target.value.trim();
    });

    proxyPortInput.addEventListener('input', (e) => {
      state.proxy.port = e.target.value.trim();
    });

    proxyUsernameInput.addEventListener('input', (e) => {
      state.proxy.username = e.target.value.trim();
    });

    proxyPasswordInput.addEventListener('input', (e) => {
      state.proxy.password = e.target.value;
    });

    proxyConnectBtn.addEventListener('click', () => {
      toggleProxy();
      updatePanel();
    });

    // 更新代理状态显示
    function updateProxyStatus() {
      if (state.proxyConnected) {
        proxyIndicator?.classList.add('connected');
        proxyStatusText.textContent = '已连接';
        proxyConnectBtn.textContent = '断开代理';
        proxyConnectBtn.className = 'voc-btn voc-btn-proxy-disconnect';
      } else {
        proxyIndicator?.classList.remove('connected');
        proxyStatusText.textContent = '未连接';
        proxyConnectBtn.textContent = '连接代理';
        proxyConnectBtn.className = 'voc-btn voc-btn-proxy-toggle';
      }
    }

    // 监听代理状态变化
    const originalUpdatePanel = updatePanel;
    updatePanel = function() {
      originalUpdatePanel.call(this);
      updateProxyStatus();
    };

    updatePanel();
  }

  // 创建悬浮按钮
  function createFab() {
    if (document.getElementById('voc-likes-fab')) return;

    fab = document.createElement('button');
    fab.id = 'voc-likes-fab';
    fab.innerHTML = '❤';
    fab.title = 'VOC点赞助手';

    document.body.appendChild(fab);

    fab.addEventListener('click', () => {
      panel?.classList.toggle('open');
    });
  }

  // 初始化
  function init() {
    const ids = extractIds();
    state.appid = ids.appid;
    state.showid = ids.showid;

    createFab();
    createPanel();

    window.addEventListener('hashchange', () => {
      const newIds = extractIds();
      state.appid = newIds.appid;
      state.showid = newIds.showid;
      updatePanel();
    });

    // 获取初始代理状态
    chrome.runtime.sendMessage({ type: 'GET_PROXY_STATUS' }, (response) => {
      console.log('[VOC面板] 收到代理状态:', response);
      if (response && response.config) {
        state.proxy = { ...response.config };
        state.proxyConnected = response.isConfigured;
        updatePanel();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
