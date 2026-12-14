# 安装指南

本插件是 DeepSeek Harness（DSH）的一个 bundle，同时包含 Host 半（`index.js`）与 Client 半（`client.js`）。安装后在「设置 → 第三方插件设置」出现统一入口。

## 1. 通过 npm 包安装（推荐）

如果你的 DSH 版本支持从 npm 安装插件：

- 包名：`@weerkuon/dsh-settings-hub`
- 版本：`0.1.0-beta.2`（首个 beta.0 已因严重缺陷撤下，请使用 beta.2 或更高版本）

在插件管理界面搜索包名并安装；或使用对应命令行工具安装。安装后在插件列表确认条目出现，刷新设置页面即可看到入口。

> 依赖（`@deepseek-ai/cordis`、`@deepseek-ai/schemastery`）由 DSH 本体提供，无需也不应在插件目录中执行 `npm install`。

## 2. 从源码本地安装

克隆本仓库到任意目录，然后在 DSH 插件管理中选择「添加插件 → 本地目录」，指向该目录。

目录应至少包含：

```
package.json
cordis.patch.yml
index.js
client.js
contract.d.ts
locale/en.json
locale/zh.json
icon.svg
docs/
README.md
CHANGELOG.md
LICENSE
```

也可以通过带 `plugin_manager` 工具的 DSH 会话安装：

```json
{
  "action": "install_bundle",
  "target": "<本仓库的绝对路径>"
}
```

- `target` 必须是**绝对包目录**，不是 `.tgz`。
- 安装后刷新页面；若侧栏未出现入口，重启 DSH 再试。

## 3. 安装后验收清单

| # | 查看位置 | 通过标准 |
|---|---|---|
| 1 | 设置侧栏 | 出现「第三方插件设置」入口 |
| 2 | 打开该页 | 顶部有工具栏：排序方式 / 列数 / 行密度 / 每页行数 / 搜索 |
| 3 | 列表区 | 已安装且带配置的插件显示为卡片 |
| 4 | 修改「列数」 | 卡片网格列数变化，刷新后保持 |
| 5 | 点击卡片「配置设置」 | 进入该插件的配置表单 |
| 6 | 修改字段后失焦 | 无报错，重新打开值保持 |
| 7 | 插件页 | 条目名称、描述、图标显示正常 |

若第 1 或第 5 项不符：先确认 bundle 已成功安装（`applied`），强制刷新；仍异常则重启 DSH。

## 4. 卸载

在 DSH 插件管理中禁用或移除本插件即可。

手工清理时请先备份 profile 的 `package.json`，再移除对应依赖与 bundle 登记项。**不要**直接改 `node_modules` 或手写 profile 的 `cordis.patch.yml`。

## 5. 注意事项

- 本插件按 DSH 0.x 设计（`engines.dsh: >=0.1.7-rc.1 <1.0.0-0`）；不同小版本的界面细节可能略有差异。
- 内部契约（客户端服务 `settingsHub`、设置分区 `third-party-settings`）保持稳定，插件升级不影响已接入的第三方。
