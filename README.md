# VOC 点赞助手

一款基于 Chrome/Edge 浏览器扩展的自动化点赞工具，支持自定义点赞速度和代理设置。

## 功能特性

- **自动识别作品 ID**：从作品页面 URL 自动提取 `appid` 和 `showid`
- **自定义点赞速度**：支持设置 100ms ~ 10000ms 的点赞间隔
- **实时数据展示**：面板实时显示当前点赞数量
- **代理支持**：支持 HTTP/HTTPS/SOCKS4/SOCKS5 代理设置（全局模式）
- **跨页面同步**：代理配置自动在所有 voc.com 页面生效

## 安装方式

### 方法一：开发者模式加载（推荐）

1. 下载/克隆本项目
2. 打开 Chrome/Edge，进入 `chrome://extensions/` 或 `edge://extensions/`
3. 开启右上角 **开发者模式**
4. 点击 **加载已解压的扩展程序**
5. 选择本项目的 `voc-likes-extension` 文件夹

### 方法二：打包加载

1. 在扩展页面点击 **打包扩展程序**
2. 选择本项目文件夹
3. 生成 `.crx` 文件后拖入扩展页面安装

## 使用说明

### 点赞功能

1. 打开作品页面（如：`https://m.voc.com.cn/portal/tougao/index#/detail?id=749&showid=619990`）
2. 点击右下角 ❤ 悬浮按钮打开面板
3. 面板会自动识别 `appid` 和 `showid`
4. 设置点赞间隔（默认 200ms）
5. 点击 **开始点赞** 按钮

### 代理功能

1. 在面板中点击 **展开代理设置**
2. 选择代理类型（HTTP/HTTPS/SOCKS4/SOCKS5）
3. 输入代理服务器地址和端口
4. 如需要认证，输入用户名和密码
5. 点击 **连接代理**

> 注意：代理为全局模式，开启后所有流量都会通过代理

### 速度设置

- **滑块调节**：拖动滑块快速设置（100-10000ms）
- **手动输入**：在输入框中直接输入数字，按回车确认

## 项目结构

```
voc-likes-extension/
├── manifest.json      # 扩展配置文件
├── background.js      # 后台服务脚本（代理管理）
├── content.js         # 内容脚本（面板UI + 点赞逻辑）
├── styles.css         # 面板样式
├── pac-script.js      # PAC 脚本（备用）
└── README.md          # 本文件
```

## 配置说明

### manifest.json

```json
{
  "manifest_version": 3,
  "name": "VOC点赞助手",
  "version": "1.1.0",
  "permissions": ["activeTab", "notifications", "proxy", "storage"]
}
```

### 点赞接口

```
POST https://pub-userapi.voc.com.cn/Tougao/tougaoUp
Content-Type: application/json

{
  "id": "作品ID",
  "appid": "应用ID",
  "requestTime": 1234567890
}
```

## 注意事项

1. 本工具仅供学习交流使用
2. 请合理控制点赞频率，避免对服务器造成压力
3. 代理设置为全局模式，使用完毕后请及时断开

## 技术栈

- JavaScript (ES6+)
- Chrome Extension Manifest V3
- CSS3

## License

MIT
