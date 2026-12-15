# 第三方插件设置（@weerkuon/dsh-settings-hub）

## 它做什么

在 DSH 设置侧栏新增一个入口「第三方插件设置」，把各个插件自己的设置集中到同一个页面，并提供一套简单的注册接口，让其他插件把自己的设置面板挂进来。同时，DSH 的插件详情页也会显示本插件的设置入口（在已列出的组合包行上提供「插件设置」控件）。

- 列表可按不同方式排序（自定义 / 名称 / 注册顺序 / 最近使用）；排序交互可选按钮（默认）或拖拽（实验性）；可设置是否把 DSH 内置插件一并纳入排序。
- 列数（1–4）与行密度（舒适 / 紧凑）可自由调整；侧栏入口可置顶或置底。
- 偏好保存在本机 profile 的 DSH 设置文档里（命名空间 `settings-hub`），跨浏览器会话共享。

## 主要功能

### 入口与页面

- 设置侧栏入口（`settings.section` id `third-party-settings`，中英文案 + 导航图标）以及 DSH 插件详情页入口。
- 可选的主侧边栏入口：全局设置 → 常规设置 → 「在主侧边栏显示入口」（`showMainSidebarEntry`，默认关闭）。开启后在 DSH 主侧边栏出现「第三方插件设置」，点击后直接打开本页；关闭后立即移除，不影响设置侧栏入口。该入口复用同一组件，注册到 `main`（key `dsh-settings-hub`）与 `sidebar.panellist`（id `dsh-settings-hub`）。
- 卡片显示名称、简介、插件 ID（全局策略：名称 + ID / 只名称 / 只 ID）与版本号徽章；每张卡有专属「卡片设置」页（本页置顶 / 归档 / 归属分组 / 编辑显示文本 / 显示开关逐卡覆盖）。
- 顶部工具栏：排序方式、排序模式交互方式（按钮 / 拖拽）、列数、行密度、每页行数、搜索框。
- 卡片操作按钮「插件设置」已调大并调整为卡片底部通栏对齐；卡片设置页顶部的同一按钮调大并靠右。
- 全局设置页分为三个页签：常规设置（排序、列数、行密度、每页行数等）、其他设置（文档与元数据展示）、高级设置（内置插件名单、工具与开发辅助选项）。
- 搜索按插件名称 / 技术 ID / 命名空间 / 描述实时过滤（大小写不敏感），分组、计数、分页自动跟随。
- 分页、分组、本页置顶、归档（仅本页折叠，不禁用插件）、手动隐藏条目。
- 「重置排序」按钮：一键清除自定义顺序、置顶、隐藏、归档与分组偏好，恢复默认排序并回到第一页（偏好可写时显示）。

### 数据来源

- **自动发现**：读取 `ctx.configForms.describe()`，列出全部带 `Config` 的设置命名空间（排除本插件自身 `settings-hub`）。
- **显式注册**：其他插件通过客户端服务 `ctx.get('settingsHub').register(entry)` 注册条目，可用 `render` 自定义面板或 `settingsNs` 绑定已有 Config 命名空间走通用表单。
- **元数据**：卡片名称 / 介绍 / 图标优先沿用 DSH 插件页的 `meta`（经 `ctx.remote.pluginInventory.list()`，按命名空间 / 模块名规范化匹配，找不到回退技术 ID）；也可按条目开启 `settingsHub.register` 里写的 `hubTitle` / `hubDescription`。
- **版本号**：自动读取 `ctx.remote.pluginManager.listBundles()` 的 bundle 版本；非 bundle 插件匹配不到时可在卡片设置里手填。
- **插件详细介绍**：卡片详情页和卡片设置页懒加载该插件 DSH 插件页的 Markdown 详细介绍（默认只显示前几行，可展开全文）。

### 通用表单

- 按 Schemastery 序列化 schema 自动生成：字符串 / 数字 / 布尔 / 常量 / 下拉枚举 / 标量数组（增删）/ 嵌套对象 / 字典与复杂结构（JSON 文本域）。
- 编辑经路径化 `mutate` 写回；字段级校验与失败提示；密钥字段只显示「已设置 / 未设置」，留空不改。
- 配置来源标记：被用户配置覆盖层改过的字段显示「用户覆盖」徽章（`showValueSource`，默认开启）。
- 偏好写入采用乐观更新：界面即时响应，失败回滚并给出提示。

### 分组与排序

- `autoPinIntegrated`（默认开启）：主动调用 `settingsHub.register` 接入本页的插件自动归入「已接入本插件（自动置顶）」分组。
- `showUnintegrated`（默认开启）：仅 `Config` 自动发现、未调用 `settingsHub.register` 的插件收进「未接入本插件」专组，排在主列表之后。
- 分组管理（全局设置页）：新建 / 重命名 / 删除分组，调整分组顺序，归档统一恢复。
- 自定义排序只允许同一分组内移动；排序模式交互可选按钮（默认，稳妥）或拖拽（实验性）。

### 内置插件与开发文档

- `includeNativePlugins`（默认关闭）：开启后 DSH 内置插件命名空间也进入排序列表，卡片带「内置插件」徽章。
- `nativeNamespaces`：可编辑的内置插件命名空间名单（DSH 无来源标记，名单按已装插件反向推导）；名单条目多时自动折叠（`nativeListCollapse` / `nativeListInitial` / `nativeListStep` / `nativeListExpandAll`）。
- 顶部「开发文档」按钮：列表页展示《人工开发者指南》与《AI Agent 接入指南》，可进正文并返回；文档随客户端内嵌打包，可切换 Markdown 渲染（`markdownRendering`，默认开启）。
- 开发辅助工具 `settings_hub_guide`：调用即返回接入指南；按会话所属 Agent preset 白名单显示（`toolAllowedPresets`，默认仅创造模式 `cordis`）；`exposeToolInCreativeMode` 为总开关（默认开启）。白名单改动热生效，新建会话生效。
- `inspectCallHint`（默认关闭）：开启后向所有 Agent 系统提示注入 `cordis_inspect_query` 调用约定，避免重复试错。

## 已知限制

- 偏好是「每个已认证浏览器共享同一份」的 DSH 设置文档语义，不是每浏览器各自。
- 密钥类字段只显示「是否已设置」，不显示明文。
- 内置插件靠名单判定而非 DSH 官方来源标记，名单需随版本维护；置顶 / 置底靠 `settings.section` 的 `order` 数字（30 / 1 / 9999），若其他插件使用极端 order 值可能同级。
- 卡片「本页置顶」与「归档」只影响本插件页的视图，不改动插件在 DSH 侧栏的位置，也不会禁用插件。
- 「已接入 / 未接入」的判定依据是插件是否调用 `settingsHub.register`；纯 `Config` 插件即便显示正常也被归为未接入。
- 内嵌的 `BUNDLED_DOCS`（`{ human, agent }`）是两份开发文档的发布时快照；修改 `docs/人工开发者指南.md` 或 `docs/AI-Agent接入指南.md` 后需同步 `client.js` 中的常量。
- Markdown 渲染器是轻量实现，仅覆盖常用语法；复杂 Markdown（表格、任务列表、脚注等）按普通文本显示。
- 卡片名称 / 介绍走 `ctx.remote.pluginInventory.list()`，版本号走 `listBundles()`（均经 `@deepseek-ai/dsh-api-remotes`）：宿主不可达或读取失败时回退技术 ID / 留空，不影响卡片可用性。命名空间与插件模块名并非一一对应，匹配不到时显示 ID，属预期。
- DSH 只为 bundle 提供版本；非 bundle 的独立包或仅 Config 命名空间可能匹配不到版本，可在卡片设置里手填。
- 已声明子槽 `third-party-settings.item`，但其内容的实际渲染尚未实现，请使用 `settingsHub.register` 接入。
