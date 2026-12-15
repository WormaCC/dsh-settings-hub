# 安装指南

本插件是 DeepSeek Harness（DSH）的一个 bundle，同时包含 Host 半（`index.js`）与 Client 半（`client.js`）。安装后在 DSH 设置侧栏「第三方插件设置」以及 DSH 插件详情页出现入口。

## 1. 在 DSH 界面中安装（推荐）

打开 DSH 的插件管理（设置 → 插件），点击「添加插件」，输入 npm 包名：

```text
@weerkuon/dsh-settings-hub
```

「添加插件」也接受 Git 地址、压缩包（`.tgz`）或本地目录的绝对路径：

- Git 地址：`github:WormaCC/dsh-settings-hub`
- 本地目录：克隆本仓库后填写源码目录的绝对路径
- 压缩包：填写本机 `.tgz` 文件路径

- 包名：`@weerkuon/dsh-settings-hub`
- 当前版本：`0.1.0-beta.2`（`0.1.0-beta.0` 存在 DSH 插件详情页入口失效的缺陷，已从发布渠道撤下，请使用 beta.2 或更高版本）

安装完成后确认 bundle 已启用；若界面提示需要重启，请重启 DSH。刷新设置页面即可看到入口。

> 依赖（`@deepseek-ai/cordis`、`@deepseek-ai/schemastery`）由 DSH 本体提供，无需也不应在插件目录中执行 `npm install`。
> DSH Desktop 的 `desktop` profile 由桌面应用独占管理，请使用应用内插件页安装，不要用命令行指定该 profile。

## 2. 使用命令行安装

官方 CLI 的插件管理命令会把参数转发给 profile 的包管理器（把 `web` 换成你的 profile 名）：

```sh
dsh plugin --profile web add @weerkuon/dsh-settings-hub
```

从本地源码目录安装：

```sh
git clone https://github.com/WormaCC/dsh-settings-hub.git
dsh plugin --profile web add ./dsh-settings-hub
```

从压缩包安装：

```sh
npm pack
dsh plugin --profile web add ./weerkuon-dsh-settings-hub-0.1.0-beta.2.tgz
```

安装后确认插件在插件列表中处于启用状态，并重启 DSH。卸载：

```sh
dsh plugin --profile web remove @weerkuon/dsh-settings-hub
```

## 3. 从源码目录安装（手动）

克隆本仓库到任意目录，然后在 DSH 插件管理中选择「添加插件」，填写该目录的绝对路径；或使用带 `plugin_manager` 工具的 DSH 会话安装：

```json
{
  "action": "install_bundle",
  "target": "<本仓库的绝对路径>"
}
```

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

- `target` 必须是**绝对包目录**，不是 `.tgz`。
- 安装后刷新页面；若侧栏未出现入口，重启 DSH 再试。
- 本插件是纯 JavaScript，无需构建。

## 4. 安装后验收清单

| # | 查看位置 | 通过标准 |
|---|---|---|
| 1 | 设置侧栏 | 出现「第三方插件设置」入口 |
| 2 | DSH 插件详情页 | 显示本插件的设置入口，可进入配置页 |
| 3 | 打开该页 | 顶部有工具栏：排序方式 / 列数 / 行密度 / 每页行数 / 搜索 |
| 4 | 列表区 | 已安装且带配置的插件显示为卡片 |
| 5 | 修改「列数」 | 卡片网格列数变化，刷新后保持 |
| 6 | 点击卡片「配置设置」 | 进入该插件的配置表单 |
| 7 | 修改字段后失焦 | 无报错，重新打开值保持 |
| 8 | 插件页 | 条目名称、描述、图标显示正常 |

若第 1 或第 6 项不符：先确认 bundle 已成功安装（`applied`），强制刷新；仍异常则重启 DSH。

## 5. 卸载

在 DSH 插件管理中禁用或移除本插件即可；命令行方式见第 2 节。

手工清理时请先备份 profile 的 `package.json`，再移除对应依赖与 bundle 登记项。**不要**直接改 `node_modules` 或手写 profile 的 `cordis.patch.yml`。

## 6. 注意事项

- 本插件按 DSH 0.x 设计（`engines.dsh: >=0.1.7-rc.1 <1.0.0-0`）；不同小版本的界面细节可能略有差异。
- 内部契约（客户端服务 `settingsHub`、设置分区 `third-party-settings`）保持稳定，插件升级不影响已接入的第三方。
