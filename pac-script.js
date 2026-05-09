// VOC点赞助手 - PAC 脚本
// 此文件作为备用，实际使用 background.js 中动态生成的 PAC 脚本

function FindProxyForURL(url, host) {
  // 只对 voc.com.cn 域名使用代理
  if (shExpMatch(host, '*.voc.com.cn') || shExpMatch(host, '*voc.com.cn')) {
    // 默认直连（未配置代理时）
    return 'DIRECT';
  }
  return 'DIRECT';
}
