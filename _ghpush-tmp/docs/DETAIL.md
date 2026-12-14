# 第三方插件设置（@weerkuon/dsh-settings-hub）

## 它做什么

在 DSH 设置侧栏新增一个入口「第三方插件设置」，把各个插件自己的设置集中到同一个页面，并提供一套简单的注册接口，让其他插件把自己的设置面板挂进来。

- 列表可按不同方式排序（自定义拖拽 / 名称 / 注册顺序 / 最近使用）；可设置是否把 DSH 内置插件一并纳入排序。
- 列数与行密度可自由调整；侧栏入口可置顶或置底。
- 偏好保存在本机 profile 的 DSH 设置文档里（命名空间 `settings-hub`）。

## 当前版本（0.10.0，M3）

已实现：

- 设置入口与页面；中英文案；导航图标；**深色模式高亮修复**（选中态文字用主题 token）。
- **自动发现**：读取 `ctx.configForms.describe()`，列出全部带 Config 的设置命名空间（排除本插件自身 `settings-hub`）。
- 列表卡片 + 详情页；详情页按插件的 Schemastery 序列化 schema **自动生成通用表单**。
- 通用表单覆盖：字符串 / 数字 / 布尔 / 常量 / 常量枚举下拉 / 标量数组（增删）/ 嵌套对象 / 字典与复杂结构（JSON 文本域）。
- 编辑经路径化 `mutate` 写回；字段级校验与失败提示；密钥字段只显示“已设置/未设置”，留空不改。
- 排序方式 / 列数 / 行密度 / 每页行数 / 自定义顺序 / 分组归属 / 分组顺序 / 置顶 / 归档偏好，经 `settings-hub` 命名空间持久化。
- **每张卡片专属设置页**：点卡片齿轮进入该条目的专属设置，而非本插件全局设置；可设**本页置顶**（`pinned`，卡片固定在本页列表最前、带 SVG 图钉徽章）、**归档**（`archived`，仅在本页折叠进「已归档」分组，不禁用插件、不删数据）、**归属分组**（下拉复用 `groupAssign`）；保留「编辑该插件配置」按钮。
- **分组**：条目按 `groupAssign` 分组，默认「未分组」；右上角齿轮进入本插件全局设置页可新建/重命名/删除分组，也有统一的归档恢复入口。
- **「未接入本插件」专组**（`showUnintegrated`，默认开启）：只有 Config 自动发现、从未调用 `settingsHub.register` 的插件自动收进本页末尾的专组；主动接入的条目留主列表。判定依据：显式注册条目的 id 或 `settingsNs` 命中自动发现命名空间即视为已接入。
- **SVG 图标**：置顶/归档/接入/插件/展开等图标全部用 16px SVG + 主题 token 绘制，不用 Emoji、不用逐卡图片（0.7.0 起命中 DSH 元数据时额外显示插件自己的 20px 小图）。
- **卡片显示名称/介绍/图标（0.7.0）**：每张卡默认显示插件名称（拿不到回退插件 ID）、一句简介，命中时显示图标。全局 `showPluginMeta`（默认开启）通过 `ctx.remote.pluginInventory.list()` 沿用插件在 DSH 插件页写好的 `meta.title`/`meta.description`/`meta.icon`（宿主已备好 locale/package 回退），按命名空间/模块名规范化匹配；每张卡 `showHubMeta`（默认关闭）可启用 `settingsHub.register` 里写的 `hubTitle`/`hubDescription`，两者都开时本插件接口内容优先。图标为插件自己的 base64 小图（仅命中时），未命中用内置 SVG 占位，无 Emoji。
- **拖拽排序 + 分页**：自定义模式下拖拽卡片调整顺序；每页行数生效。
- 右上角齿轮打开本插件专属设置页；顶部「开发文档」按钮进入列表（两张卡）：《人工开发者指南》（`docs/人工开发者指南.md`）与《AI Agent 接入指南》（`docs/AI-Agent接入指南.md`，含面向未暴露工具对话的两套提示词），点卡片进正文、可返回列表。
- **开发辅助工具（默认仅创造模式）**：注册 `settings_hub_guide` 工具，返回接入指南给 AI Agent。0.10.0 起用 `tools.register(def, { when })` 按会话 Agent preset 限制可见模式：`toolAllowedPresets`（默认 `['cordis']` 创造模式），普通聊天/标准会话不再出现；`exposeToolInCreativeMode` 为总开关（默认开）。全局设置页「工具可见模式」可勾选 standard/ptc/minimal/cordis 四种，白名单改动热生效，新建会话生效。
- **inspect 调用提示（默认关闭）**：开启后向所有 Agent 系统提示注入 `cordis_inspect_query` 调用约定——参数放最外层、不包 `input`；收到 `rejected input` 去掉 `input` 重试一次，避免重复试错浪费 Token。设置页可开启。
- **Markdown 渲染（默认开启）**：`markdownRendering` 开启时，开发文档按 Markdown 渲染（标题/列表/代码块/引用/粗体/行内代码/链接/图片/分割线）；关闭则显示原始文本。文档随客户端一起打包，点「开发文档」即时显示，不依赖会被 Web 认证拦截的 HTTP 路由。
- **内置插件纳入排序（可选、默认关闭）**：`includeNativePlugins` 开启后，DSH 内置插件命名空间也进入排序列表，卡片带「内置插件」徽章；内置身份通过可编辑的 `nativeNamespaces` 名单判定（DSH 的 `SettingsNamespaceView` 未提供来源标记，漏判可在设置页增删名单修正）。默认名单按已装插件反向推导：官方 `@deepseek-ai/*` 行与 stock bundles 视为内置，用户自装插件（含其额外注册/改名的命名空间，如 `windows-computer-use`、`MARKET_SETTINGS_NS`）均不进内置名单。
- **命名空间名单自动折叠（0.8.0）**：名单条目多时默认半展开（先显示 5 条，其余折叠，点「展开剩余 N 条」逐批显示，可「收起」）。折叠相关设置集中在全局设置页独立分组「命名空间列表折叠」：`nativeListCollapse`（自动折叠开关，默认开）、`nativeListInitial`（初始条数，默认 5）、`nativeListStep`（每次展开条数，默认 5）、`nativeListExpandAll`（展开到底，默认关；开后一次显示剩余全部）。折叠只影响显示，不改动名单数据、不禁用插件。
- **卡片显示简介与版本号（0.9.0）**：全局 `cardShowDescription` / `cardShowVersion`（均默认开启，在全局设置页独立分组「卡片显示内容默认」）；每张卡在卡片设置里有三态覆盖（跟随全局 / 开 / 关）与手填框（`cardDescription` / `cardVersion`，手填优先于自动）。简介默认沿用 0.7.0 的 DSH 插件页简介，手填可覆盖/补充。版本号自动读取 `ctx.remote.pluginManager.listBundles()` 的 `BundleInfo.version`，按 bundle 名与 `rows[].moduleName/entryId` 规范化匹配，命中显示 `vX.Y.Z` 徽章；DSH 只为 bundle 提供版本，非 bundle 插件匹配不到时用手填或留空。
- **侧栏入口位置**：`navPosition` 可选默认 / 置顶 / 置底，通过 `settings.section` 的 `order`（30 / 1 / 9999）实现，热切换无需重启。DSH 官方无 pin 机制。
- `settingsHub` 注册服务（`register` / `list` / `subscribe`）；已注册条目支持 `render` 自定义渲染或 `settingsNs` 走通用表单。
- 声明 `third-party-settings.item` 子槽。

尚未实现（后续里程碑）：

- 搜索 / 过滤、`third-party-settings.item` 子槽内容的实际渲染。（条目展示名/图标映射已在 0.7.0 通过 DSH 插件元数据实现。）
- 复杂控件（如颜色、密钥显隐、深层数组对象）的友好编辑器。

## 已知限制

- 偏好是“每个已认证浏览器共享同一份”的 DSH 设置文档语义，不是每浏览器各自。
- 密钥类字段只显示“是否已设置”，不显示明文。
- 内置插件靠名单判定而非 DSH 官方来源标记，名单需随版本维护；置顶/置底靠 order 数字（侧栏入口），若其他插件使用极端 order 值可能同级。
- 卡片「本页置顶」与「归档」只影响本插件页的视图，不改动插件在 DSH 侧栏的位置，也不会禁用插件；DSH 侧栏入口位置仍由全局设置的 `navPosition` 控制。
- 「已接入/未接入」的判定依据是插件是否调用 `settingsHub.register`；纯 Config 插件即便显示正常也被归为未接入（可在其卡片设置里改分组/归档）。
- 内嵌的 `BUNDLED_DOCS`（`{ human, agent }`）是两份开发文档的发布时快照；修改 `docs/人工开发者指南.md` 或 `docs/AI-Agent接入指南.md` 后需同步 `client.js` 中的 `BUNDLED_DOCS` 常量。
- Markdown 渲染器是轻量实现，仅覆盖常用语法；复杂 Markdown（表格、任务列表、脚注等）会按普通文本显示。
- 卡片名称/介绍走 `ctx.remote.pluginInventory.list()`：需在 `dsh.client.inject` 里含 `@deepseek-ai/dsh-api-remotes`（本插件已声明）。宿主不可达/读取失败时回退技术 ID，不影响卡片可用性。命名空间与插件模块名并非一一对应（如某些插件注册名不同于包名），匹配不到时显示 ID，属预期。
- 版本号走 `ctx.remote.pluginManager.listBundles()`（同由 `@deepseek-ai/dsh-api-remotes` 挂载）：DSH 只为 **bundle** 提供版本，非 bundle 的独立包/仅 Config 命名空间可能匹配不到版本，属预期，可在卡片设置里手填。两个远程读取都做了防御，失败时静默回退、不白屏。
