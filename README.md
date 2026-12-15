# DSH Settings Hub

一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 基础插件：在设置侧栏提供统一的「第三方插件设置」入口，让各个插件的配置集中在一处管理，并提供一套注册 API 供第三方插件挂载自己的设置面板。本插件同时在 DSH 的插件详情页提供该插件的设置入口。

- 当前版本：`0.1.0-beta.2`（公开测试版；修复了插件详情页入口失效问题）
- 源码版本：`0.1.0-beta.3`（界面调整、可选主侧边栏入口与开发文档补强；尚未发布到 npm）
- 发布包：`@weerkuon/dsh-settings-hub`（npm）／ [GitHub 源码](https://github.com/WormaCC/dsh-settings-hub)
- 许可证：[MIT](LICENSE)
- 适用 DSH 版本：`>=0.1.7-rc.1 <1.0.0-0`（覆盖 0.x；1.x 未声明支持）

> 版本说明：`0.1.0-beta.0` 是首个面向公众的测试版，存在 **DSH 插件详情页入口**失效的缺陷（设置侧栏的「第三方插件设置」主入口未受影响），已从发布渠道撤下。`0.1.0-beta.2` 为修复版（beta.1 的 Release 也已撤下）。此前的 `0.1.0`–`0.21.0` 为 Alpha 内测系列，仅在开发环境中使用，未对外发布。版本演进记录见 [CHANGELOG.md](CHANGELOG.md)。

## 功能

- **双入口**：设置侧栏提供「第三方插件设置」主入口；在 DSH 的插件详情页也能打开本插件的设置页。
- **可选主侧边栏入口**：可在全局设置中开启「在主侧边栏显示入口」，在 DSH 主侧边栏直接打开本页（默认关闭）。
- **自动发现**：插件 Host 半导出 Schemastery `Config` 即被自动发现为通用表单，零代码接入。
- **自定义面板**：插件 Client 半可通过 `settingsHub.register({ render })` 挂载自己的 React 设置面板。
- **卡片管理**：按插件名 / ID / 命名空间 / 描述搜索，支持分组、排序（按钮或拖拽模式）、本页置顶、归档、重置排序、列数与行密度调整。
- **分组设置页**：全局设置分为「常规设置 / 其他设置 / 高级设置」三个页签。
- **元数据展示**：卡片可沿用 DSH 插件页的名称 / 介绍 / 图标，也可使用插件接口提供的专用元数据；可显示简介与版本号。
- **开发者文档**：内置面向人工开发者与 AI Agent 的两份接入指南，含两套提示词与双入口兜底模板。
- **开发辅助工具**：`settings_hub_guide` 工具按 Agent 模式白名单显示，默认仅在创造模式可见。

## 安装

### 方式一：在 DSH 界面中安装（推荐）

打开 DSH 的插件管理（设置 → 插件），点击「添加插件」，在输入框中填写 npm 包名：

```text
@weerkuon/dsh-settings-hub
```

「添加插件」也接受 Git 地址、压缩包（tarball）或本地目录的绝对路径：

- npm 包：`@weerkuon/dsh-settings-hub`
- Git 地址：`github:WormaCC/dsh-settings-hub`
- 本地源码目录：先用 `git clone` 克隆本仓库，再填写该目录的绝对路径
- 压缩包：填写 `.tgz` 文件的路径

安装完成后确认本插件处于启用状态；若界面提示需要重启，请重启 DSH。安装后在「设置 → 第三方插件设置」可见主入口，在 DSH 的插件详情页也可见本插件的设置入口。

> DSH Desktop 的 `desktop` profile 由桌面应用独占管理，请使用应用内的插件页安装，不要用下面的命令行指定该 profile。

### 方式二：使用命令行安装

官方 CLI 的插件管理命令会把参数转发给 profile 的包管理器（把示例中的 `web` 换成你的 profile 名）：

```sh
dsh plugin --profile web add @weerkuon/dsh-settings-hub
```

从源码目录或压缩包安装：

```sh
git clone https://github.com/WormaCC/dsh-settings-hub.git
dsh plugin --profile web add ./dsh-settings-hub
```

```sh
npm pack
dsh plugin --profile web add ./weerkuon-dsh-settings-hub-0.1.0-beta.2.tgz
```

安装后重启 DSH。卸载命令：

```sh
dsh plugin --profile web remove @weerkuon/dsh-settings-hub
```

### 安装说明

- 本插件是纯 JavaScript 的 DSH bundle（Host 半 `index.js` + Client 半 `client.js`），无需构建。
- 运行依赖 `@deepseek-ai/cordis` 与 `@deepseek-ai/schemastery` 由 DSH 本体提供，无需也不应在插件目录中执行 `npm install`。
- 通过本地目录安装时，DSH 会链接该目录；移动或删除源码目录后插件将无法加载。
- 更详细的安装说明见 [安装指南](docs/安装指南-外部Agent执行.md)。

## 接入自己的插件

- 人工开发者：见 [人工开发者指南](docs/人工开发者指南.md)
- AI Agent：见 [AI Agent 接入指南](docs/AI-Agent接入指南.md)
- 其他模式：见 [其他模式接入指南](docs/其他模式接入指南.md)
- 类型契约：`@weerkuon/dsh-settings-hub/contract` 的 `SettingsHubEntry`

接入要点：插件导出 `Config` 即可自动发现；需要自定义面板时用 `ctx.get('settingsHub').register({ ... })`（可选依赖，取不到时降级即可，不要硬依赖）。内部服务名 `settingsHub`、分区 `third-party-settings` 保持稳定。

## 文档

- 架构说明：[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- 功能与限制：[docs/DETAIL.md](docs/DETAIL.md)
- 版本记录：[CHANGELOG.md](CHANGELOG.md)

## 开发方式

本项目**全部由 AI 开发**：源代码、文档（含本文与 `docs/` 下的指南）、版本记录均由 AI 编写，代码提交与 GitHub 仓库维护也由 AI 完成。开发所使用的工具是 [DeepSeek Harness（DSH）](https://github.com/deepseek-ai/deepseek-harness) 本身——即"用 DSH 开发 DSH 插件"。人工维护者**仅负责下达命令**，例如登录 npm、发布包、启动或重启 DeepSeek Harness 等依赖本机环境或凭据的步骤，不直接编写代码或文档。

## 许可证

[MIT](LICENSE)
