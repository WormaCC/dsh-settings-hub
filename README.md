# DSH Settings Hub

一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 基础插件：在设置侧栏提供统一的「第三方插件设置」入口，让各个插件的配置集中在一处管理，并提供一套注册 API 供第三方插件挂载自己的设置面板。

- 当前版本：`0.1.0-beta.2`（公开测试版；修复了侧栏入口消失与双入口失效问题）
- 发布包：`@weerkuon/dsh-settings-hub`（npm）／ [GitHub 源码](https://github.com/WormaCC/dsh-settings-hub)
- 许可证：[MIT](LICENSE)
- 适用 DSH 版本：`>=0.1.7-rc.1 <1.0.0-0`（覆盖 0.x；1.x 未声明支持）

> 版本说明：`0.1.0-beta.0` 是首个面向公众的测试版，但存在"侧栏入口消失 / 点标题进不去"的严重缺陷，已从发布渠道撤下。`0.1.0-beta.2` 为全链路修复版（beta.1 的 Release 一并撤下，未正式对外）。此前的 `0.1.0`–`0.21.0` 为 Alpha 内测系列，仅在开发环境中使用，未对外发布。版本演进记录见 [CHANGELOG.md](CHANGELOG.md)。

## 功能

- **统一入口**：设置侧栏新增「第三方插件设置」分区，把所有插件配置集中到一页。
- **自动发现**：插件 Host 半导出 Schemastery `Config` 即被自动发现为通用表单，零代码接入。
- **自定义面板**：插件 Client 半可通过 `settingsHub.register({ render })` 挂载自己的 React 设置面板。
- **卡片管理**：按插件名 / ID / 命名空间 / 描述搜索，支持分组、拖拽排序、本页置顶、归档、列数与行密度调整。
- **元数据展示**：卡片可沿用 DSH 插件页的名称 / 介绍 / 图标，也可使用插件接口提供的专用元数据；可显示简介与版本号。
- **开发者文档**：内置面向人工开发者与 AI Agent 的两份接入指南，含两套提示词与双入口兜底模板。
- **开发辅助工具**：`settings_hub_guide` 工具按 Agent 模式白名单显示，默认仅在创造模式可见。

## 安装

在 DSH 的插件管理中安装本包（npm 包名 `@weerkuon/dsh-settings-hub`），或将源码目录作为本地 bundle 安装。安装后在「设置 → 第三方插件设置」即可看到入口。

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