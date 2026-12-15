# Changelog

本项目自 **2026-12-09** 起启用三段式版本号（`x.y.z` = 主版本.新功能.修复），此前历史不计入本文件。

## 版本性质判定

**测试版**，从 `0.1.0` 起：

- 这是一个仍在按里程碑搭建的基础框架插件，对外注册 API 与数据模型尚未冻结。
- 早期会频繁增删能力，API 可能破坏性变更，按社区惯例在 `0.x` 阶段演进。
- 当注册 API（`settingsHub` / `third-party-settings.item`）冻结、核心流程稳定后，再升为 `1.0.0`。

## 版本策略

- `0.x.y`：`x` 增量为新功能/结构性变化，`y` 增量为问题修复与小改动。
- `1.0.0` 之后：主版本号用于破坏性变更，次版本号加功能，修订号修问题。

## [0.1.0-beta.3] - 2026-12-16 — 界面调整与开发文档补强（源码版本，尚未发布到 npm）

### 改进

- **「配置设置」按钮改名「插件设置」**：卡片与卡片设置页的按钮统一改名；卡片按钮调大并改为卡片底部左侧的醒目主按钮，卡片设置页顶部按钮调大并靠右对齐。
- **全局设置页分组为三个页签**：常规设置（布局、分组、卡片显示等）、其他设置（归档恢复、Markdown 渲染、元数据展示等）、高级设置（内置插件名单、工具与开发辅助选项），减少一次展示的条目数量。
- **新增可选的主侧边栏入口**：全局设置 → 常规设置新增「在主侧边栏显示入口」（`showMainSidebarEntry`，默认关闭）。开启后在 DSH 主侧边栏注册「第三方插件设置」入口（`sidebar.panellist`），点击后在主区域渲染本页（`main`，key `dsh-settings-hub`）；关闭后立即移除，不影响设置侧栏入口。改动热切换，无需重启。

### 文档

- 开发文档新增「踩坑手册」：系统整理 npm 包名与 client 模块 id 一致性、DSH 插件详情页入口按模块名认领、`inject` 红线、双入口含义、本地 link 安装与发布前检查清单。
- README 补充 DSH 界面与命令行安装方式，更正 beta.0 仅 DSH 插件详情页入口失效（设置侧栏主入口未受影响）的描述；说明 Git tag 可删除；插件详情页 `docs/DETAIL.md` 与 `locale/*.json` 更新到当前功能。
- `client.js` 内嵌的两份接入指南同步重新生成。

## [0.1.0-beta.2] - 2026-12-14 — 正式修复版（已被 beta.3 取代）

本版本修复 `0.1.0-beta.0` 中 **DSH 插件详情页入口失效**的问题（`0.1.0-beta.0` 的 DSH 设置侧边栏「第三方插件设置」主入口未受影响）。beta.1 的修复不完整（仅对齐 client id，未同步本地 link 安装目录与 profile 条目），两者均已从 GitHub Release 撤下。beta.2 在 beta.1 基础上完成全链路 scope 对齐（client id、安装目录、profile 依赖键与 bundles、pnpm-lock、cordis.patch.yml name 统一为 `@weerkuon/dsh-settings-hub`），并实测确认设置侧边栏入口、点标题进配置页、重置排序按钮三项功能全部正常。旧版 `v0.1.0-beta.0`、`v0.1.0-beta.1` 的 Release 已撤下；对应的 Git tag 仍可用 `git push origin --delete <tag>` 或在 GitHub 仓库的 Tags 页面手动删除（tag 可以删除，并非只能保留），请使用 `v0.1.0-beta.3`。

## [0.1.0-beta.1] - 2026-12-14 — 修复尝试（Release 已撤下）

本版本曾尝试替换 beta.0，但修复不完整（只改了 client id，未同步本地 link 安装目录与 profile 条目），**DSH 插件详情页入口**依旧失效；DSH 设置侧边栏主入口不受影响。其 Release 已撤下，保留条目仅供版本演进参考。

### 修复

- **DSH 插件详情页入口失效（根因）**：beta.0 只把 `package.json` 的发布名改成了 scope 名 `@weerkuon/dsh-settings-hub`，但 `client.js` 中 `window.__ModuleLoader__.load({ id })` 的值、本地 link 安装的目录名、profile 依赖键与 bundle 条目、`cordis.patch.yml` 的 name 仍是旧的无 scope 名 `dsh-settings-hub`，彼此不一致。设置侧栏直接列出 `settings.section` 条目，所以「第三方插件设置」主入口在 beta.0 仍可用；而 DSH 插件管理页是按**包名**认领设置入口的（只有当注册 `settings.section` 的模块名等于该组合包/行的包名时，才会在插件详情页显示配置入口），名称不一致使 **DSH 插件详情页入口**无法正常工作。需注意：插件详情页的"包含的组件"只是静态扫描 manifest，不代表运行时入口可用。本版本将全链路统一为 scope 名：client id、安装目录（`node_modules/@weerkuon/dsh-settings-hub/`）、profile 依赖键与 bundles、pnpm-lock、cordis.patch.yml name 全部对齐，与正常工作的 scope 插件（如 `@nagi-ovo/dsh-visualize`）一致。内部契约（服务 `settingsHub`、分区 `third-party-settings`、偏好命名空间 `settings-hub`）不变，接入方无需改动。

- **`inject` 声明了不存在的服务导致 fiber 卡在 waiting**：client half 的 `inject` 曾声明 `remote`，但 `remote` 不是独立的 client 服务——DSH 0.3.0 的 client 服务目录只有 layout/locale/sessions/slots/theme/timer/uiWorkspace/workspaces。加载器把 `inject` 中运行时不存在的服务记为 `waitingFor`，使 fiber 永久停在 `waiting for activation`，`apply()` 永不执行。`ctx.remote` 是懒加载代理，代码里所有访问本就有 try/catch + 重试保护，无需声明进 `inject`。本版本把 `inject` 收敛为 `['slots', 'locale']`。

  定位依据：`settings.section` 的 occupants 中有 account/general/models、dsh-connect-workbuddy、dsh-visualize、better-sidebar 等，唯独没有 `third-party-settings`；client 服务目录无 `settingsHub`；DSH client-runner 源码 `waitingFor: Object.keys(fiber.inject).filter(name => ctx.get(name) === void 0)` 直接证实了卡死机制。对照正常工作的 scope 插件（`@nagi-ovo/dsh-visualize`：包名、安装目录、client id 三者一致）确认了全链路对齐的必要性。

- **profile patch 重复条目**：`cordis.patch.yml` 中曾有历史遗留的第二条 `id: settings-hub`（指向早已不存在的 `dsh-settings-center`），造成 id 冲突，已删除。

### 新增

- **「重置排序」按钮**：位于卡片区上方的排序栏，点击后一次性清除自定义顺序、置顶、隐藏、归档与分组偏好，恢复默认排序并回到第一页。仅在偏好可写时显示；带确认性提示文案（`title`）。

## [0.1.0-beta.0] - 2026-12-13 — 首个公开测试版

本版本是首个面向公众发布的测试版（Beta）。在此之前的所有版本（`0.1.0` ~ `0.21.0`）均为 **Alpha 内测系列**，仅在开发者的本地环境中使用，未对外发布。本次公开测试版对发布渠道做了如下调整：

- **发布名**：采用 npm scope 包 `@weerkuon/dsh-settings-hub`。非 scope 名 `dsh-settings-hub` 已被社区其他项目占用，scope 包名可避免冲突。
- **内部契约保持不变**：客户端服务 `settingsHub`、设置分区 / 子槽 `third-party-settings`、偏好命名空间 `settings-hub`、client 模块 id 均沿用，无需接入方做任何改动。
- **源码开源**：采用 MIT 许可证公开源码，发布渠道为 GitHub 仓库与 npm 包。
- **接入文档补充 `inject` 红线**：明确禁止把 `dsh-settings-hub` / `settingsHub` 这类跨插件服务写进插件 client 的 `inject` 依赖——硬依赖会让 fiber 停在 `waiting for activation`（页面报"本页插件未能完成同步"）；接入只能靠可选 `ctx.get('settingsHub')`，拿不到就跳过或轮询。同步到人工/AI/其他模式三份指南、client 内嵌文档与工具指南。

下文 `[0.1.0]` ~ `[0.21.0]` 的条目记录了 Alpha 内测期间的功能演进，保留供参考。

## [0.19.0] - 2026-12-13

### 优化

- **设置页响应延迟 / "选了没反应"**：所有偏好写入改为**乐观更新**——写入时界面即时响应，提交在后台异步进行，成功保持、失败回滚并给出提示。此前界面值完全依赖 `form.set` → profile 落盘 → 快照订阅回流的整条链路，慢且偶尔丢更新。
  - 新增 `useOptimisticPrefs`：维护 overlay + 失败标记 + ticket 机制，防止旧写入结果覆盖新值；两处重复的 `writePref` 定义统一到这一套（PluginSettings 不再自带写入函数）。
  - 第三方插件通用表单（`FieldRow`）的 select/checkbox/开关加局部乐观显示与 ticket 防竞态，避免快速连点时旧结果把新值闪回。
  - 保存失败横幅文案改为如实描述（"改动已撤销，请稍后重试"），不再暗示会自动重试。

### 改进

- **"配置"改名为"配置设置"**，并移到第三方插件专属设置页最顶部（detail-head），去掉原底部按钮。
- **点击插件卡片即可进入该插件的配置设置**：整卡可点击（拖拽排序模式下自动禁用以免冲突），键盘可达（role/tabIndex + Enter/Space），内部按钮（齿轮/配置/排序/拖拽手柄）不再误触发卡片点击。

### 验证

- 经 UI/UX 子 Agent 审查并修复：失败标记清除、写入竞态、事件冒泡、键盘可达性、只读态入口回归等问题。
- `node --check client.js` 通过；界面效果经浏览器刷新验证。

## [0.21.0] - 2026-12-13

### 变更（发布名，Alpha 阶段记录）

- Alpha 阶段曾短时将发布名改为 `dsh-settings-center`：非 scope 名 `dsh-settings-hub` 已被社区其他项目占用（Amengclass 的 npm 包与 MrXiongBear 的 GitHub 仓库）。该发布名在 Beta 公测版最终调整为 scope 包 `@weerkuon/dsh-settings-hub`，详见 Beta 0.1.0 说明。
- **内部契约始终未变**：客户端服务 `settingsHub`、设置分区 / 子槽 `third-party-settings`、偏好命名空间 `settings-hub`、client 模块 id 全部保留，已接入的第三方插件无需改动。

## [0.20.0] - 2026-12-13

### 新增

- **插件搜索**：工具栏新增搜索框，按插件名称 / 技术 ID / 命名空间 / 描述实时过滤（大小写不敏感）；分组、计数、分页自动跟随过滤结果，无匹配时显示提示。
- **双入口兜底开发文档**：人工 / AI Agent 两份指南及 client 内嵌文档新增「统一页 + 独立页」双注册模板——第三方把设置面板抽成唯一 `render()`/`settingsNs`，既接入 `settingsHub` 统一页，也用 `settings.section` slot 注册自己的独立页，两条入口共用同一实现；本插件缺失或加载失败时用户仍可从独立页配置。文档如实标注能力边界（防「本插件没了/坏了」，不防「client apply 失败导致 web boot 中止」）。顺带把过时的工具门控描述更新为 0.18.0 的实际机制。

## [0.19.0] - 2026-12-13

### 优化 / 改进

- **设置响应优化（乐观更新）**：偏好写入不再干等快照回流；界面先即时更新、后台异步提交，成功保持、失败回滚并给出准确提示。两处重复的 `writePref` 统一为一套乐观写入；第三方表单的 select / 开关加局部乐观显示与 ticket 防竞态。
- **「配置设置」按钮与卡片点击**：专属设置页「配置」按钮改名「配置设置」并置顶到页面顶部；整张卡片可点击进入配置（键盘可达、内部按钮与排序/拖拽不误触）。

## [0.18.0] - 2026-12-13

### 修复

- **跨 DSH 版本兼容加固**：为兼容更多 DSH 版本提前适配，对照 0.1.7→0.3.0 的全部升级指南逐项审计所依赖的 surface，并把版本敏感 API 改为能力探测 + 降级，任何版本都不整体崩溃。
  - **工具白名单门控修复（当前 0.3.0 带病运行点）**：`settings_hub_guide` 原先靠 `ctx.tools.register(def, { when })` 的第二参按 agent preset 隐藏工具；0.3.0 的 `register` 只接受一个参数，第二参被静默忽略，导致白名单对普通会话失效、工具被无条件暴露。改为单参数注册 + 可选 `tools.guard` 执行期拦截 + `execute()` 内版本无关门控三重保险；preset 解析同时支持旧的 `presetForSession`（同步）与 0.3.0 新增的 `remoteComposedPreset`（异步），解析失败时 fail-open（放行，不让工具消失）。`guard` 仅拦截本工具，不误伤其它工具。
  - **Client 硬依赖收敛**：`inject` 从 `slots/locale/remote/remote.pluginInventory/remote.pluginManager` 收敛为 `slots/locale/remote`。后两个远端命名空间在旧版本可能不存在，作为硬依赖会永久阻塞 `apply()`；现改为运行时探测（原有重试逻辑已具备）。
  - **防御式降级**：locale 注册/绑定、settings.section slot 注册、自身表单读取全部加 `typeof` 能力探测与 try/catch；任一 API 形态变化只降级对应功能（如无侧栏入口、无图标、标签回退中文），不中断整个客户端运行。
  - `engines.dsh` 上界从 `<0.4.0-0` 放宽为 `<1.0.0-0`，覆盖整个 0.x（含未来 0.4+）。仍是测试版，未声明对 1.0.0 的支持。
  - 验证口径：已在 DSH 0.3.0-rc.1 实测；旧版本通过源码对照与能力探测适配，未逐版本真机验证。

## [0.17.1] - 2026-12-13

### 修复

- **适配 DSH 0.3.0-rc.1**：DSH 升级到 0.3.0 后本插件被启动拒绝（`engines.dsh` 上限 `<0.3.0-0` 排除了 0.3.0-rc.1，插件页显示「异常」）。将 `engines.dsh` 放宽为 `>=0.1.7-rc.1 <0.4.0-0`。已核对插件所依赖的宿主 API 面（client-ui-settings / client-ui-slots / client-locale / api-remotes / settings / config-editor / approval 服务）在 0.3.0-rc.1 中均存在，属陈旧声明而非破坏面变更；本构建未随附 upgrade-guide 文档，无法逐条核对官方升级指南。

## [0.17.0] - 2026-12-12

### 新功能

- **配置来源标记**：受一个 Agent 关于「用户配置覆盖层盖住 patch.yml 默认值」的排障启发，配置表单里被用户覆盖层改过的字段右侧现在显示「用户覆盖」徽章（悬停说明该值优先于默认值）。依据宿主 `SettingsNamespaceView.user` 原始层判断——字段存在即为被覆盖，与具体值无关。默认值字段不显示徽章，保持界面清爽。
  - 全局设置新增「显示配置来源标记」开关（`showValueSource`，默认开启），可关闭这些徽章。
  - 说明：保存链路仍由宿主负责（本插件仅转发 `form.mutate`），覆盖层优先于默认值是 DSH 原生设计；本标记只帮助辨认来源，不改变任何保存行为。

## [0.16.0] - 2026-12-12

### 修复

- **重复卡合并**：插件既导出 `Config`（自动发现命名空间）又调用 `settingsHub.register` 且 `settingsNs` 绑定同一命名空间时，原先会生成两张卡（一张带「自动」、一张带「插件」徽章，点「配置」却是同一份表单）。现构造条目时按 `settingsNs` 命中自动发现行，把注册条目的标题/描述/面板/顺序合进那张卡并直接标为「已接入」，不再生成第二张卡。
  - 合并后保留自动发现行的卡身份（`id`/`key` = `ns:...`），旧的置顶/排序/归档/分组/手填文案/显示开关等偏好继续有效。
  - 合并仅限 `settingsNs` 命中命名空间；只写自定义 `render`、未绑定 `settingsNs` 的条目仍单独成卡。
  - 两份开发文档各补一句「`settingsNs` 绑定时只显示一张合并卡、不重复」，提示词二同步。

## [0.15.0] - 2026-12-12

### 新功能

- **排序模式交互可选，新增按钮方案（默认）**：参照用户提供的 M3 smart-kit 列表规格重做排序交互，并新增更稳妥的按钮方案。全局「排序模式交互方式」可选：
  - **按钮（默认）**：排序模式下每张卡左侧显示「↑ / ↓」按钮，点按在同组内上下移动；到组边界按钮自动禁用，不会出界或跨组。
  - **拖拽（实验性）**：排序模式下用左侧六点手柄拖动，带独立「实验性」徽章（非括号文字）。按 M3 List 规格：单列、行高 ≥56px、分隔线只在行间、其余卡片 200ms 让位过渡、拖拽中锁定页面滚动防手势冲突；仍仅组内排序、不出本页。
- 两种策略都只在「进入排序模式」后生效；退出恢复正常视图。

## [0.14.1] - 2026-12-12

### 改动

- **开发文档强调核心价值**：补上此前被忽略的关键点——本插件不只是展示插件卡片，核心是 `settingsHub` 提供的**统一设置页安放地**，第三方插件借此把自己的设置 UI 放进统一入口（用户不必为每个插件另找设置页、作者不必自建侧栏分区）。
  - 《人工开发者指南》新增「0. 核心目的」，`render` / `settingsNs` 明确为设置面板的安放方式。
  - 《AI Agent 接入指南》在前提与两套提示词里都写明"目的是让设置 UI 有落脚点、不只是展示成卡片"，提示词保持精简且带插件 ID `dsh-settings-hub`。
  - `settings_hub_guide` 工具返回的精简指南同步补上核心价值说明。
  - 客户端内嵌 `BUNDLED_DOCS` 由两份 markdown 重新生成，与文档文件一致。

## [0.14.0] - 2026-12-12

### 修复

- **自定义排序改为专用排序模式**：原先把 `draggable` 挂在整张卡片上，DSH WebView 里只生成拖动影像、无法命中放置目标，表现为「像拖图片但不排序」。现改为：
  - 列表顶部放「进入排序模式」按钮（自定义顺序时可见；非自定义模式点击会自动固化当前顺序并切到自定义）。
  - 排序模式下列表强制单列、隐藏分页，每张卡左侧显示六点拖拽手柄，只从手柄拖动；拖动时不浮起整卡、不左右移动、不出本页。
  - 仅允许**同一分组内**排序；跨组拖动被忽略。松手后写回 `customOrder` 并保持自定义模式。
  - 顶部按钮切为「退出排序模式」，恢复正常多列/分组/分页视图。

## [0.13.0] - 2026-12-12

### 改动

- **开发文档拆为两份并加列表入口**：点顶部「开发文档」先进入列表页，含「人工开发者指南」与「AI Agent 接入指南」两张卡，点卡片进入正文、可返回列表；Markdown 渲染开关仍生效。
  - 《人工开发者指南》：面向人，保留两条接入路径、元数据来源、分组布局、开发辅助工具、红线，去掉旧版「说给 Agent 听的一句话」。
  - 《AI Agent 接入指南》：面向 Agent，开头写明**前提**——仅用于未暴露 `settings_hub_guide` 工具的对话；给两套精简提示词，分别用于**全新开发**（作为开发要求之一）与**已有项目改造**，均直接写明插件 ID `dsh-settings-hub` 便于定位。
- Host 文档 RPC `/api/settings-hub/doc` 改为返回 `{ docs: { human, agent } }`；客户端内嵌两份副本，RPC 401 时仍可读。
- `settings_hub_guide` 工具返回的精简指南不变（服务于能调用工具的对话，与提示词场景互斥）。

## [0.12.0] - 2026-12-12

### 新增

- **已接入本插件的插件自动置顶**：新增全局开关 `autoPinIntegrated`（默认开启）。开启后，主动调用 `settingsHub.register` 接入本页的插件自动进入列表顶部的「已接入本插件（自动置顶）」分组，排在手动置顶之后、用户分组之前；关闭后回归原行为（仍按分组/排序）。不影响侧栏入口与插件本身。本插件自身不进列表、不参与自动置顶。
- 开发文档与接入指南同步说明「主动接入的插件会被自动置顶」。

### 改动

- Card ID 徽标样式调整为胶囊包裹（与 DSH 官方插件页版本号风格一致）。

## [0.11.0] - 2026-12-12

### 新增

- **卡片设置页显示插件完整详细介绍**：点齿轮进入卡片设置时，也会像插件配置页一样懒加载该插件 DSH 插件页的 Markdown 详细介绍（与 `markdownRendering` 偏好一致）。默认只显示前几行（CSS 限高 + 底部渐隐），点「展开全文」取消限高显示完整文档，再点「收起」还原；无对应 bundle/无 Markdown 的插件不显示该区块。
- **卡片显示插件 ID（全局策略）**：新增全局偏好 `cardIdPolicy`，三选一 `both`（名称+ID，默认）/ `nameOnly`（只名称）/ `idOnly`（只 ID）。ID 优先取命名空间 `ns`，回退条目 `id`（即 `dsh-huawei-codearts` 这类）。仅全局设置，不做插件专属覆盖。
- **手填输入框改为「编辑显示文本」按钮**：卡片设置页移除常驻的「简介/版本号」手填输入框，改为「编辑显示文本」按钮点击后展开二级编辑区填写，写入逻辑不变（仍写 `cardDescription`/`cardVersion`）。编辑区内新增「恢复默认」按钮，只清除本卡片的手填简介/版本，不影响显示开关与分组。

### 说明

- 仅新增全局偏好，未改任何已有配置值；`cardIdPolicy` 默认 `both`，无需手动设置即为「名称+ID 同时显示」。
- Host 半 `index.js` 新增字段需 HMR 重组合或重启 DSH 生效；Client 改动热替换即可。

## [0.10.3] - 2026-12-12

### 修复

- **补全 DSH 内置插件命名空间名单**：此前 `DEFAULT_NATIVE_NAMESPACES` 只有约 40 个手工条目，dsh-base / dsh-web-app 内置行的命名空间（如「PowerShell 沙箱执行」`pwsh-sandbox`、`sandbox`、`shell` 等）不在名单中，被误判为第三方插件、默认显示成带 `v0.2.2-rc.5` 的卡片。现从已装 DSH 0.2.2-rc.5 的两个官方 bundle 的 `cordis.patch.yml` 提取全部行 id（dsh-base 99 个 + dsh-web-app 123 个，去重后连同原有条目共 203 个）填入种子名单。判定逻辑仍是原来的「命名空间命中名单」，**不按版本号识别**，不会误伤第三方插件。

### 说明

- 只改了 Host 半 `index.js` 的 schema 默认值。若此前在设置里手动改过「内置插件命名空间名单」（会走 `settings.mutate` 持久化），保存值会覆盖此默认值——此时需在设置页把缺失的内置命名空间补回，或重置该字段。
- 这是 Host 半改动，需 HMR 重组合（或重启 DSH）后生效；Client 无需改。

## [0.10.2] - 2026-12-12

### 修复

- **修复插件卡片不显示名称/简介/版本号、专属设置页不显示详细介绍**：根因是 Client 半 `client.js` 的 `inject` 只声明了 `slots`/`locale`，没有声明 `remote` / `remote.pluginInventory` / `remote.pluginManager`。这两个 Remote 命名空间由 `dsh-api-remotes` 异步 `await ctx.remote.$mount()` 挂载，未声明依赖时 Cordis 不会等待，元数据读取在首次渲染时竞态失败且无重试，导致 `pluginMetaIndex`/`versionIndex` 一直为空——所有卡片都只显示技术 id。现已：
  - `inject` 增加 `remote`/`remote.pluginInventory`/`remote.pluginManager`（与 DSH 自带插件管理页一致），让 Cordis 等命名空间就绪后再 apply。
  - 两个元数据加载改为 8 次、间隔 400ms 的独立重试，覆盖服务晚挂载的竞态。
  - 新增 `buildBundleMetaIndex`，从 `listBundles()` 的 `bundle.meta`/`bundle.description`/`rows[].meta` 也取名称与简介（与 pluginInventory 元数据合并，inventory 优先），这样即使 inventory 行缺失或无 meta 也能显示——与 DSH 内置插件页同源。
  - 详情页简介由原始 schema 描述改为解析后的 `displayDescription`，并新增通过 `pluginManager.readBundleDetail(bundleName, language)` 懒加载插件的详细 Markdown 介绍（按 `markdownRendering` 偏好渲染），缺失时静默不显示。
  - `metaText` 统一走 `resolveText`，正确解析 `LocalizedText`（对象/字符串）。
  - **补充修复（同版本内）**：`normalizeName` 未剥 `include:`/`ns:`/`reg:` 前缀，而 bundle 的 `row.entryId` 全是 `include:xxx`，导致名称/版本索引永远匹配不上（如 `better-sidebar` 对不上 `include:better-sidebar`）。现补剥前缀，并在四个查表函数里统一走 `lookupIndex`：精确匹配优先，其次双方均 ≥4 字符的双向包含兜底（解决 `llm-huawei-codearts` ↔ `dsh-huawei-codearts` 这类命名差异）。
  - **补充修复（同版本内）**：`buildBundleNameIndex` 定义为单参数但被通用加载器以 `(ctx, value)` 两参调用，导致详情文档索引恒为空。现补上 `ctx` 形参。

### 说明

- `package.json` 的 `dsh.client.inject` 已含 `@deepseek-ai/dsh-api-remotes`，无需改动；模块级 inject 才是等待服务就绪的开关。
- 备份在 `backup-0.10.2-meta/`。Client 半改动需刷新页面生效（Host 未改，无需 HMR 重组合）。

## [0.10.1] - 2026-12-12

### 修复

- **修复「很多设置按钮点了没反应」**：0.10.0 引入 `toolAllowedPresets` 时用了 `z.enum(PRESET_IDS)`，但已装 schemastery 3.19.0 没有 `enum` API，导致 Host 半 `index.js` 顶层求值即抛错、整个插件行导入失败（`fiberPhase: null`）。后果：`settings-hub` 配置命名空间不存在，客户端所有写偏好操作（列数/密度/排序/分组增删改/名单增删/各种开关/卡片置顶归档与覆盖）全部被 Host 拒绝并被静默吞掉，界面毫无变化。改用与文件内其他枚举一致的 `z.union(PRESET_IDS.map(v => z.const(v)))`，实测 30 个字段全部构建成功，接受四种 preset、拒绝非法值。
- 顺带纠正 `index.js` 头部「工具对所有模式可见」的过时注释（0.10.0 起已是按模式白名单）。

### 说明

- 这是模板代码错误，不是 DSH 配置问题；未改任何配置值。经 profile 注释标记触发一次 HMR 重组合让 Host 重新加载，未重启 DSH。

## [0.10.0] - 2026-12-11

### 修复

- **`settings_hub_guide` 工具不再污染普通会话**：此前该工具注册到全局 `ctx.tools`，导致标准/聊天等所有模式都能看到。现用 `tools.register(def, { when })` 的激活条件，按会话所属 Agent preset 判定可见性。

### 新增

- `toolAllowedPresets` 偏好（默认 `['cordis']`）：允许看到 `settings_hub_guide` 的 Agent 模式白名单。内置 preset id 为 `standard`（标准）/ `ptc`（PTC）/ `minimal`（极简）/ `cordis`（创造）。默认仅创造模式可见，普通聊天/标准会话不再出现该工具。`exposeToolInCreativeMode` 保留为总开关（默认开）。
- 全局设置页新增独立分组「工具可见模式」，可勾选四个内置模式；总开关关闭时选项禁用。
- `when` 内实时读取 volatile 配置，白名单改动热生效，无需重启插件行；取不到 preset 时保守返回 false（不显示）。

### 说明

- preset id 依据已安装 DSH 0.2.2-rc.5 源码 `@deepseek-ai/dsh-web-app/presets/*.patch.yml` 的 `config.id`：`standard` / `ptc` / `minimal` / `cordis`（旧文档曾写 `code`，实际 PTC 模式 id 为 `ptc`，已修正；创造模式即 `cordis`）。
- 文档内「创造模式工具」章节同步为按模式白名单说明；内嵌 `BUNDLED_DOC` 已同步。
- 未重启 DSH；需刷新页面并**新建会话**验证（运行中会话的工具集在首步已确定）。

## [0.9.0] - 2026-12-11

### 新增

- **卡片显示简介与版本号**：全局默认开启，每张卡可在其「卡片设置」里逐卡覆盖。
  - 全局设置页新增独立分组「卡片显示内容默认」：`cardShowDescription` / `cardShowVersion`（均默认开启）。
  - 卡片专属设置页新增「卡片显示内容」区块：简介与版本号各一个三态选择（跟随全局 / 开 / 关），另有手填框「简介」「版本号」。
  - 显示优先级：手填值 > 自动值。简介默认沿用 0.7.0 的 DSH 插件页简介（`meta.description`），手填可覆盖/补充任何插件。
  - 版本号自动读取 `ctx.remote.pluginManager.listBundles()` 的 `BundleInfo.version`，按 bundle 名与 `rows[].moduleName/entryId` 规范化匹配；DSH 只为 bundle 提供版本，非 bundle 插件匹配不到时显示手填值或留空。
- 读取 `listBundles()` 沿用 0.7.0 的防御式写法（Promise 链 + try/catch），远程不可达时静默回退，不影响页面渲染。

### 说明

- 逐卡覆盖字典（`cardShowDescriptionOverride` / `cardShowVersionOverride`）未设置时跟随全局；删掉覆盖即回到跟随。
- 未重启 DSH；UI 效果需用户刷新页面验收。

## [0.8.0] - 2026-12-11

### 新增

- **内置插件命名空间名单自动折叠**：名单条目多时不再全部铺开。默认开启半展开，先显示 5 条，其余折叠，点「展开剩余 N 条」逐批显示；提供「收起」回到初始状态。
- 折叠相关设置集中在全局设置页新增的独立分组「命名空间列表折叠」，不与其它设置混排：
  - `nativeListCollapse`：是否自动折叠（默认开启）；
  - `nativeListInitial`：初始显示条数（默认 5）；
  - `nativeListStep`：每次展开增加的条数（默认 5）；
  - `nativeListExpandAll`：展开到底（默认关闭，逐批展开；开启后一次显示剩余全部）。
- 折叠只影响显示，不改动名单数据、不禁用插件；增删条目逻辑保持不变。

### 说明

- 未重启 DSH；改完需刷新页面验收 UI。

## [0.7.0] - 2026-12-11

### 新增

- **卡片显示插件名称/介绍/图标，更统一进 DSH**：每张卡片默认显示插件名称（拿不到回退到插件 ID）、一句简介，命中时显示插件图标。
  - **沿用 DSH 插件页元数据**（`showPluginMeta`，全局默认开启）：通过 `ctx.remote.pluginInventory.list()` 读取宿主已准备好的 `meta.title`/`meta.description`/`meta.icon`，即插件在 `locale/<语言>.json` 的 `meta.title`/`meta.description` 里写好的名称与简介（缺失回退 `package.json` 的 name/description，图标来自导出的 `./icon`）。按命名空间/模块名规范化匹配，匹配不到回退 ID。
  - **本插件接口专用元数据**（`showHubMeta`，每张卡默认关闭）：插件可在 `settingsHub.register` 里写 `hubTitle`/`hubDescription`，在该卡「卡片设置」里开启后优先显示；两者都开时本插件接口内容优先。
  - 图标为插件自己的 base64 小图（20px，仅命中时显示），未命中仍用内置 SVG 占位；全程无 Emoji。
- `dsh.client.inject` 增加 `@deepseek-ai/dsh-api-remotes` 以启用 `ctx.remote.pluginInventory`。

### 说明

- 元数据是"最佳努力"增强：宿主不可达或读取失败时，卡片回退到技术 ID，不影响可用性。
- DSH 的 Config 命名空间 (`configForms.describe()`) 本身不带人类可读标题，故名称/介绍/图标必须走 pluginInventory，不能只靠 Config。

## [0.6.0] - 2026-12-11

### 新增

- **每张卡片专属设置页**：点击卡片的齿轮不再打开本插件全局设置，而是打开该条目自己的设置页，可设置：
  - **本页置顶**（`pinned`）：卡片固定显示在本页列表最前，带 SVG 图钉徽章与高亮边框；不影响插件本身，也不改 DSH 侧栏位置。
  - **归档**（`archived`）：仅在本页折叠隐藏（收进可展开的「已归档」分组），**不禁用、不卸载、不删数据**，全局设置里有统一的恢复入口。
  - **归属分组**：下拉选择该条目归入哪个分组（复用 `groupAssign`）。
  - 保留「编辑该插件配置」按钮，仍走原来的通用表单。
- **「未接入本插件」专组**（`showUnintegrated`，默认开启）：自动把只有 Config 自动发现、从未调用 `settingsHub.register` 的插件收进本页末尾的「未接入本插件」专组；主动接入的条目留在主列表。判定依据：`source==='explicit'` 或用 `settingsNs` 绑定了已注册条目的命名空间。
- 图标全部改为 **16px SVG**（图钉、归档、链接、插件、展开箭头），用 `--dsw-alias-*` token 着色，按常规分辨率矢量绘制，无 Emoji、无逐卡图片。

### 说明

- 归档与置顶都是本插件 `settings-hub` 偏好里的视图状态（`volatile`），不写 profile、不动 node_modules；误操作可从「已归档」分组或全局设置恢复。
- 未重启 DSH、未在浏览器实测新增 UI；需刷新页面验收。

## [0.5.0] - 2026-12-10

### 新增

- `markdownRendering` 偏好（默认开启）：开发文档按 Markdown 渲染（标题/列表/代码块/引用/粗体/行内代码/链接/图片/分割线）；关闭则显示原始文本。这样其他插件把自己的插件介绍页做成 Markdown 格式也能正常渲染。
- 文档改为**客户端内嵌**：原 `/api/settings-hub/doc` 在 DSH Web 被认证层拦截（实测裸 fetch 返回 401），现改为把 `docs/其他模式接入指南.md` 打包进客户端常量，点击「开发文档」即时显示；HTTP 路由仅作为新文档兜底刷新，失败静默回退内嵌版。

### 变更

- 默认值调整：`exposeToolInCreativeMode` 默认 `false → true`（工具入口默认开启）；`inspectCallHint` 默认 `true → false`（inspect 提示注入默认关闭）。当前 profile 行未显式配置这两个字段，改默认值即时生效。
- `nativeNamespaces` 默认名单按「已装插件反向推导」重写：官方 `@deepseek-ai/*` 行与 stock bundles 视为内置；用户自装插件一律不进内置名单。

### 调研（避坑）

- 深查第三方插件包，发现两个「私底下」注册的设置命名空间：`dsh-computer-use-win` 额外注册 `windows-computer-use`（`ctx.settings.register()`），`dshmarket` 注册自身 `MARKET_SETTINGS_NS`；另有多个插件的 `Config` 行 id 与包名不一致（如 `guard-newline-degeneration`、`compaction-spine`、`llm-huawei-codearts`、`dsh-market`）。默认内置名单已排除全部这些第三方命名空间。

### 说明

- 未重启 DSH；UI 效果需用户刷新页面验收。

## [0.4.0] - 2026-12-10

### 新增

- `includeNativePlugins` 偏好（默认关闭）：开启后把 DSH 内置插件命名空间也纳入排序列表，卡片带「内置插件」徽章。
- `nativeNamespaces` 名单：内置插件通过名单判定（DSH 的 `SettingsNamespaceView` 无来源标记），可在设置页增删以修正漏判。
- `navPosition` 偏好（默认 `default`）：本插件侧栏入口可选默认位置 / 置顶 / 置底，通过 `settings.section` 的 `order`（30 / 1 / 9999）实现，热切换无需重启。
- 设置页新增「侧边栏入口位置」「排序包含内置插件」「内置插件命名空间名单」三个区块。
- 手动排序沿用「自定义（拖拽）」模式，与内置插件开关正交。

### 说明

- DSH 官方 `settings.section` 没有 pin/置顶机制（见 `dsh-client-ui-settings/src/client/contract/slots.ts`），位置只能用 order 数字控制。
- 未重启 DSH；UI 效果需用户刷新页面验收。

## [0.3.1] - 2026-12-10

### 新增

- `inspectCallHint` 偏好（默认开启）：通过 `ctx.systemPrompt.section()` 向所有 Agent 注入一条 `cordis_inspect_query` 调用约定——参数直接放最外层、不要包 `input`；收到 `rejected input` 去掉 `input` 重试一次即可，避免重复试错浪费 Token。
- 设置页新增「注入 inspect 调用提示」开关。
- `settings_hub_guide` 工具与 `docs/其他模式接入指南.md` 增补同一避坑约定作为兜底。

### 说明

- 该提示只影响本 profile 下挂载了本插件的 Agent；可随时在设置页关闭。
- 未重启 DSH、未在浏览器实测提示是否进入其他会话的系统提示。

## [0.3.0] - 2026-12-10

### 修复

- 深色模式高亮：分段控件选中态改用 `var(--dsw-alias-bg-base)` 文字色，去掉写死的 `#fff`，亮/暗主题均正确。

### 新增

- 右上角齿轮打开本插件专属设置页（布局偏好、分组管理、创造模式工具开关）。
- 分组功能：条目按 `groupAssign` 分组显示，默认「未分组」；可新建/重命名/删除分组，调整分组顺序。
- 开发文档入口：页面顶部「开发文档」按钮展示 `docs/其他模式接入指南.md`（经 `/api/settings-hub/doc` 读取）。
- 创造模式工具入口（可选、默认关闭）：偏好 `exposeToolInCreativeMode` 开启后注册 `settings_hub_guide` 工具，返回接入指南，便于 AI Agent 在开发阶段提前规划。
- 自定义（拖拽）排序、分页（每页行数生效）、卡片与页头设置按钮。

### 说明

- 工具入口是 Host 侧服务注册；当前 profile 未把本插件加入任何 Agent 预设，需在目标模式的预设中挂载本插件才会对 Agent 可见。
- 未重启 DSH、未在浏览器实测新增 UI，需重新安装后验收。

## [0.2.0] - 2026-12-09

### 新增

- M2：自动发现全部带 `Config` 的设置命名空间（`ctx.configForms.describe()`），排除本插件自身 `settings-hub`。
- 每个命名空间渲染为一张卡片，点开进入详情页；详情页按 Schemastery 序列化 schema 自动生成通用表单。
- 通用表单支持：字符串 / 数字 / 布尔 / 常量 / 常量枚举（下拉）/ 标量数组（增删）/ 嵌套对象 / 字典与复杂结构（JSON 文本域）。
- 写入经 `form.mutate([{op:'set', path, value}])`，字段级校验（`ctx.settingsSchema.validate`）与失败提示。
- 支持插件通过 `settingsHub` 注册的条目：有 `render` 用自定义渲染，有 `settingsNs` 用通用表单。
- 排序（自定义/名称/注册顺序/最近使用）、列数、行密度、每页行数偏好继续生效。

### 说明

- “每页行数”暂只保存偏好，分页交互留到后续；当前列出全部条目。
- 尚未安装、未在浏览器验证。

## [0.1.0] - 2026-12-09

### 新增

- 初始化 `dsh-settings-hub` bundle 骨架：Host 半（Config 偏好命名空间 `settings-hub`）+ Client 半（`settings.section` 入口）。
- 设置入口 id `third-party-settings`，order `30`，配中英文案与导航图标。
- 页面壳：排序方式 / 列数 / 行密度 / 每页行数 四个偏好，经 `ctx.configForms` 读写并持久化。
- `settingsHub` 客户端注册服务骨架（register / list / subscribe）。
- 声明 `third-party-settings.item` 子槽，供后续原生接入。
- 建立 `Logs/` 工作日志规范与首份日志 `AI-Log-001.txt`。

### 说明

- 本版本为骨架，未安装、未在页面验证；条目列表为空。
