# DSH Settings Hub 架构说明

> 固定名（已定稿）：发布包 / DSH bundle 名 `@weerkuon/dsh-settings-hub`；设置分区 id `third-party-settings`；对外服务名 `settingsHub`；子槽 id `third-party-settings.item`。

## 1. 分层

```
设置侧栏 (sidebar.settings)
  └─ settings.section（本插件注册 id=third-party-settings, order 由 navPosition 决定：置顶 1 / 默认 30 / 置底 9999）
       └─ 页面壳：工具栏 + 卡片网格
            ├─ 数据源 A：自动发现（ctx.configForms.describe()，只有 ns/schema，无人类可读标题）
             ├─ 数据源 C：展示元数据（ctx.remote.pluginInventory.list()，经 @deepseek-ai/dsh-api-remotes 注入）——按 ns/模块名匹配填充卡片名称/介绍/图标
              ├─ 数据源 D：版本号（ctx.remote.pluginManager.listBundles()，同由 dsh-api-remotes 挂载）——按 bundle 名/rows.moduleName/entryId 匹配填充卡片版本徽章
            └─ 数据源 B：显式注册
                 ├─ 客户端服务 ctx.get('settingsHub').register(entry)
                 └─ 子槽 third-party-settings.item（声明式）
```

## 2. 两层数据与偏好

- **插件条目**（要展示的“设置项”）：来自自动发现与显式注册的合并结果，按 `id` 去重。M1 只搭壳，列表为空。
- **本插件偏好**（布局）：由 Host `Config` 声明，命名空间 `settings-hub`，客户端用 `ctx.configForms.get('settings-hub')` 读写：

| 字段 | 类型 | 默认 | 含义 |
|---|---|---|---|
| sortMode | `custom|title|order|recent` | `custom` | 排序方式 |
| columns | 1–4 | 2 | 列数 |
| density | `comfortable|compact` | `comfortable` | 行密度 |
| rowsPerPage | 1–100 | 8 | 每页行数 |
| customOrder | string[] | [] | 拖拽自定义顺序（条目 id） |
| hidden | string[] | [] | 隐藏的条目 id |
| pinned | string[] | [] | 本页置顶的条目 id（仅视图，卡片固定在列表最前） |
| archived | string[] | [] | 已归档条目 id（仅在本页折叠，不禁用插件、不删数据） |
| showUnintegrated | boolean | true | 未调用 settingsHub.register 的插件收进「未接入本插件」专组（默认开启） |
| groupAssign | Record<string,string> | {} | 条目→分组 |
| groupOrder | string[] | [] | 分组显示顺序（`__ungrouped__` 恒在末尾） |
| exposeToolInCreativeMode | boolean | true | 是否向 Agent 暴露 `settings_hub_guide` 工具（默认开启） |
| inspectCallHint | boolean | false | 是否向所有 Agent 系统提示注入 `cordis_inspect_query` 避坑约定（默认关闭） |
| markdownRendering | boolean | true | 开发文档是否按 Markdown 渲染（默认开启） |
| showPluginMeta | boolean | true | 卡片沿用 DSH 插件页的名称/介绍/图标（默认开启，走 `ctx.remote.pluginInventory.list()` 读取宿主已备好的 `meta`） |
| showHubMeta | Record<string,boolean> | {} | 每张卡是否显示 `settingsHub.register` 里写的 `hubTitle`/`hubDescription`（默认关闭，在卡片设置里按条目开启） |
| nativeListCollapse | boolean | true | 内置命名空间名单自动折叠（半展开，默认开启） |
| nativeListInitial | 1–1000 | 5 | 折叠前显示的命名空间条数（默认 5） |
| nativeListStep | 1–1000 | 5 | 每次展开增加的条数（默认 5） |
| nativeListExpandAll | boolean | false | 展开到底（默认关闭，逐批展开；开启后一次显示剩余全部） |
| cardShowDescription | boolean | true | 全局默认：卡片显示简介（逐卡可覆盖） |
| cardShowVersion | boolean | true | 全局默认：卡片显示版本号徽章（逐卡可覆盖） |
| cardDescription | Record<string,string> | {} | 按条目手填简介（覆盖自动简介） |
| cardVersion | Record<string,string> | {} | 按条目手填版本号（覆盖自动版本） |
| cardShowDescriptionOverride | Record<string,boolean> | {} | 按条目覆盖简介显示（缺省跟随全局） |
| cardShowVersionOverride | Record<string,boolean> | {} | 按条目覆盖版本显示（缺省跟随全局） |
| toolAllowedPresets | `standard|ptc|minimal|cordis`[] | `['cordis']` | `settings_hub_guide` 工具可见的 Agent 模式白名单（默认仅创造模式）；改动热生效、新建会话生效 |
| autoPinIntegrated | boolean | true | 主动调用 `settingsHub.register` 接入本页的插件自动归入「已接入本插件（自动置顶）」分组 |
| showValueSource | boolean | true | 被用户配置覆盖层改过的字段显示「用户覆盖」徽章 |
| cardIdPolicy | `both|nameOnly|idOnly` | `both` | 卡片插件 ID 显示策略（全局）：名称 + ID / 只名称 / 只 ID |
| sortStrategy | `buttons|drag` | `buttons` | 排序模式的交互方式：按钮（稳妥）或拖拽（实验性） |
| includeNativePlugins | boolean | false | 是否把 DSH 内置插件命名空间纳入排序列表 |
| nativeNamespaces | string[] | 内置名单 | 视为内置插件的命名空间（按已装插件反向推导，DSH 无来源标记，名单可编辑修正） |
| navPosition | `default|top|bottom` | `default` | 本入口在侧栏的位置，映射 order = 30 / 1 / 9999 |
| showMainSidebarEntry | boolean | false | 是否在 DSH 主侧边栏显示「第三方插件设置」入口（默认关闭）；开启后注册 `main` 面板与 `sidebar.panellist` 行，关闭即移除 |

所有字段标了 `volatile()`，设置改动热生效，不重启插件行。`navPosition` 变化时客户端重新注册 `settings.section`（仅在位置真正变化时才重挂，避免误卸载页面）。

### Host 半职责（0.18.0 起）

- `apply(ctx)` 经 `ctx.inject(['tools','agentPresets'])` 按 `exposeToolInCreativeMode`（总开关）注册/注销 `settings_hub_guide` 工具。工具以单参数 `tools.register(def)` 注册（0.3.0 起 `register` 不再接受第二参）；白名单在两层执行：`tools.guard`（服务提供时，同步按 `presetForSession` 拦截非白名单会话）与工具 `execute()` 内的最终判定（兼容 `presetForSession` / `remoteComposedPreset`）。命中 `toolAllowedPresets`（默认 `['cordis']`）才可用；preset 解析失败时 fail-open（放行，不让工具消失）。白名单改动热生效，新建会话生效。
- 通过 `ctx.inject(['systemPrompt'], ...)` 按 `inspectCallHint`（默认关）注册/注销全局系统提示段，注入 `cordis_inspect_query` 调用约定，避免 Agent 重复传 `input` 报错浪费 Token。
- 注册 `/api/settings-hub/doc` 路由，读取包内 `docs/人工开发者指南.md` 与 `docs/AI-Agent接入指南.md`，以 `{ docs: { human, agent } }` 返回给页面顶部「开发文档」按钮（作为客户端内嵌副本 `BUNDLED_DOCS` 的兜底刷新；DSH Web 下裸 fetch 会 401，故客户端恒以内嵌版为先）。文档 UI 为列表（两张卡）+ 详情。

## 3. 对外注册 API（`settingsHub`）

```ts
interface SettingsHubApi {
  register(entry: SettingsHubEntry): () => void
  list(): SettingsHubEntry[]
  subscribe(listener: () => void): () => void
}
```

消费方写法：

```js
const hub = ctx.get('settingsHub')
if (hub) ctx.effect(() => hub.register({ id: 'my-panel', title: '我的设置', settingsNs: 'my-plugin' }))
```

- 条目类型定义见 `contract.d.ts`。

## 4. 关键依赖与约束

- 客户端模块只声明 `inject: ['slots', 'locale']`（`remote` 不是独立 client 服务，写进 inject 会让 fiber 停在 waiting for activation；`ctx.remote` 是懒加载代理，运行时探测 + 重试）。`package.json` 的 `dsh.client.inject` 列出包级依赖：`@deepseek-ai/dsh-client-ui-settings` / `dsh-client-ui-slots` / `dsh-client-locale` / `@deepseek-ai/dsh-api-remotes`；不自带 React。
- 只能用 `--dsw-alias-*` 主题 token；控件全部自绘，不 require 任何 DSH 私有 UI 包。
- Markdown 渲染器为零依赖的自绘实现（见 client.js `renderMarkdown` / `mdInline`），不引第三方库。
- 卡片图标为零依赖 16px SVG（见 client.js `Icon`），用 `--dsw-alias-*` token 着色；无 Emoji、无逐卡图片，减少性能开销。
- 目录数据只读，不写其他插件或程序的文件。

## 5. 里程碑

- M1（已完成）：骨架、入口、偏好读写、注册服务骨架、子槽声明。
- M2（已完成）：自动发现 + 通用表单（Schemastery schema → 控件），详情页编辑与写回。
- M3（已完成）：深色高亮修复、右上角设置页、分组（默认未分组）、拖拽排序、分页、开发文档入口、可选创造模式工具入口。
- M3+（0.3.1/0.4.0，已完成）：inspect 调用提示注入；内置插件纳入排序（默认关闭、名单可编辑）；侧栏入口默认/置顶/置底（DSH 无官方 pin，用 order 控制）。
- M3++（0.5.0，已完成）：Markdown 渲染开关与轻量渲染器；开发文档改为客户端内嵌（规避 Web 401）；默认开关调整（工具入口开、inspect 提示关）；内置名单按已装插件反向推导（含第三方额外注册/改名命名空间的排查）。
- M3+++（0.6.0，已完成）：卡片专属设置页（本页置顶 `pinned` / 归档 `archived` / 分组归属）；「未接入本插件」专组 `showUnintegrated`（默认开）；置顶/归档/接入/插件图标改为 16px SVG（无 Emoji）；全局设置新增归档恢复入口。
- M3++++（0.7.0，已完成）：卡片显示名称/介绍/图标——全局 `showPluginMeta`（默认开，经 `dsh-api-remotes` 调 `ctx.remote.pluginInventory.list()` 读宿主 `meta`，按 ns/模块名规范化匹配，用 `ctx.locale.resolveText` 按当前语言取文本）；每张卡 `showHubMeta`（默认关，`settingsHub.register` 可写 `hubTitle`/`hubDescription`，两者都开时本插件接口优先）；图标为插件自带 base64 小图（仅命中时）或内置 SVG 占位，无 Emoji。
- M3+++++（0.8.0，已完成）：内置命名空间名单自动折叠（半展开：初始 5 条、逐批展开 5 条、可收起），相关设置集中在全局设置页独立分组「命名空间列表折叠」（`nativeListCollapse` / `nativeListInitial` / `nativeListStep` / `nativeListExpandAll`）；折叠仅影响显示，不动名单数据。
- M3++++++（0.9.0，已完成）：卡片显示简介与版本号——全局默认 `cardShowDescription`/`cardShowVersion`（均开），逐卡三态覆盖 `cardShowDescriptionOverride`/`cardShowVersionOverride` 与手填 `cardDescription`/`cardVersion`（手填优先）；版本号走 `ctx.remote.pluginManager.listBundles()` 的 bundle `version`，按 bundle 名/rows 匹配，DSH 只为 bundle 提供版本（非 bundle 需手填）；两处远程读取均防御式，失败静默回退。
- M3++++++++（0.10.0–0.20.0，已完成）：工具白名单、语义化工具门控、卡片 ID 策略 `cardIdPolicy`、配置来源标记 `showValueSource`、只接受同组内排序的按钮/拖拽两种策略、搜索、自动置顶 `autoPinIntegrated`、乐观写入与重置排序按钮；开发文档同时覆盖人工与 AI 两份接入指南。
- M3+++++++（0.10.0，已完成）：`settings_hub_guide` 工具按 Agent 模式白名单显示——修复此前注册到全局 `ctx.tools` 导致所有会话可见的问题；用 `tools.register(def,{when})` + `agentPresets.presetForSession(agent.session)` 判定，新增 `toolAllowedPresets`（默认 `['cordis']` 创造模式）与全局设置「工具可见模式」勾选；`exposeToolInCreativeMode` 保留为总开关。preset id：standard/ptc/minimal/cordis（已按安装源码修正，旧文档误写为 code）。
- M4：搜索/过滤、`third-party-settings.item` 子槽内容实际渲染。（条目展示名/图标映射已在 0.7.0 通过 DSH 插件元数据实现。）
- M5：验收、发布 1.0.0 评估。

### 0.1.0-beta.3 计划项（进行中）

- 按钮「配置设置」改名「插件设置」，调大按钮并调整位置（卡片底部、卡片设置页顶部靠右）。
- 全局设置页拆为三个页签：常规设置 / 其他设置 / 高级设置。
- 可选的主侧边栏入口 `showMainSidebarEntry`（默认关闭）：注册 `main` 与 `sidebar.panellist`。
- 开发文档补充 DSH 插件开发踩坑手册（npm 包名与 client id 一致性、插件详情页入口认领规则、inject 红线、双入口含义）。
