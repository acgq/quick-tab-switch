# Quick Tab Switch

一个兼容 Chrome、Edge、Brave 和 Firefox 142+ 的快速标签页切换扩展。按 `Alt+K` 打开后，输入标题、网址、汉字拼音或拼音首字母即可过滤所有已打开的标签页。

![Quick Tab Switch 图标](public/icons/128.png)

## 特性

- 同时搜索所有浏览器窗口中的标签页
- 支持标题、网址的模糊匹配
- 支持汉字全拼，例如用 `weixin` 找到“微信网页版”
- 支持拼音首字母，例如用 `bd dt` 找到“百度地图”
- 拼音或拼音首字母命中时，高亮标题中对应的汉字
- 展示标签页创建时间（或首次发现时间）和最近打开时间
- 空格表示“并且”：`baidu shanghai` 只保留同时匹配两个条件的结果
- 支持方向键、`Tab` 或 `Alt+N` / `Alt+P` 选择，`Enter` 切换，`Esc` 关闭
- 提供个性化设置页，可修改弹窗内的选择、切换和关闭快捷键
- 无网络请求，搜索完全在本地完成
- 自动适配系统深色模式

## 开发

需要 Node.js 20 或更高版本；仓库提供 `.nvmrc`，可直接切换到 Node.js 22。

```bash
nvm use
npm install
npm test
npm run build
```

Chrome 构建产物位于 `dist/chrome/`，Firefox 构建产物位于 `dist/firefox/`。执行 `npm run package:release` 可在 `release/` 中生成两个浏览器对应的 ZIP 安装包。

## 安装到 Chrome / Edge / Brave

1. 执行 `npm run build`。
2. 打开浏览器的扩展管理页（Chrome 为 `chrome://extensions`）。
3. 开启“开发者模式”。
4. 点击“加载已解压的扩展程序”，选择本仓库的 `dist/chrome/` 目录。
5. 如需修改 `Alt+K`，在浏览器的扩展快捷键页面中重新设置。

## 安装到 Firefox

1. 执行 `npm run build`。
2. 打开 `about:debugging#/runtime/this-firefox`。
3. 点击“临时载入附加组件”。
4. 选择本仓库 `dist/firefox/manifest.json` 文件。

临时加载的扩展会在 Firefox 重启后移除；正式长期安装需要将扩展提交到 AMO 签名。

## 快捷键设置

在弹窗右下角点击齿轮可打开个性化设置页。Firefox 可以在页面内直接修改“打开切换器”的浏览器快捷键；Chromium 出于安全限制，只允许用户在 `chrome://extensions/shortcuts` 修改，设置页提供一键跳转。弹窗内的上一项、下一项、确认切换和关闭快捷键可在所有支持的浏览器中直接修改。

## 搜索规则

每个空格分隔的词都是一个必要条件，可以分别命中标题、网址、全拼或拼音首字母。例如：

- `weixin` → 微信网页版
- `wx` → 微信（拼音首字母）
- `baidu shanghai` → 同时包含百度和上海的标签页
- `gh pr` → GitHub Pull Requests（模糊匹配）

## 时间信息说明

Chromium 121 及以上版本和当前 Firefox 会提供标签页最近成为活动状态的时间。浏览器没有提供标签页创建时间字段，因此扩展会从启用后开始记录：此后新建的标签页显示“创建”，启用前已经打开的标签页显示“发现”。时间记录保存在浏览器本地，并在标签页关闭后清理。

## 致谢

产品思路参考了 [ruslanguns/fuzzy-tab-switcher](https://github.com/ruslanguns/fuzzy-tab-switcher)。本项目的代码为独立实现。

## 许可证

[MIT](LICENSE)
