/**
 * DSH Settings Hub — Client half.
 *
 * Registers one Settings entry, 「第三方插件设置」 / "Third-party plugin
 * settings" (section id `third-party-settings`), and renders:
 *
 *   - A toolbar whose ordering / columns / density / rows controls persist
 *     through the Host settings namespace `settings-hub`.
 *   - A card grid of every discovered plugin settings namespace (from
 *     `ctx.configForms.describe()`), plus any entries other plugins registered
 *     through the `settingsHub` service, grouped (default 「未分组」).
 *   - A detail page per entry that renders a generic form from the serialized
 *     Schemastery schema, writing edits back with path-addressed `mutate` ops.
 *   - A top-right gear opening this plugin's own preferences page, and a
 *     "开发文档" button opening the in-plugin Markdown guide.
 *
 * Visible text goes through the Client locale service. Styling uses only
 * `--dsw-alias-*` theme tokens so light and dark themes both work.
 */

window.__ModuleLoader__.load({
  // The client module id MUST equal package.json "name" (DSH's client-modules
  // keys factories by the package name / row specifier). A mismatch makes the
  // client half never activate, so no settings section/service is registered.
  id: '@weerkuon/dsh-settings-hub',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dshSettingsHub'
    const SECTION_ID = 'third-party-settings'
    const SELF_NS = 'settings-hub'
    const MAIN_PANEL_ID = 'dsh-settings-hub'
    const UNGROUPED = '__ungrouped__'
    const UNINTEGRATED = '__unintegrated__'
    const ARCHIVED = '__archived__'
    const DOC_PATH = '/api/settings-hub/doc'
    const NAV_POSITIONS = ['default', 'top', 'bottom']
    const SORT_STRATEGIES = ['buttons', 'drag']
    // Built-in DSH agent presets a tool can be scoped to (id -> display name).
    const TOOL_PRESETS = [
      { id: 'standard', name: '标准模式（standard）' },
      { id: 'ptc', name: 'PTC 模式（ptc）' },
      { id: 'minimal', name: '极简模式（minimal）' },
      { id: 'cordis', name: '创造模式（cordis）' },
    ]

    /**
     * Bundled copies of both developer guides. The Host doc route is
     * authenticated on DSH Web and returns 401 to a plain browser fetch, so we
     * ship the text with the client bundle and render it directly. Kept in sync
     * with docs/人工开发者指南.md and docs/AI-Agent接入指南.md at release time.
     */
const BUNDLED_DOCS = {"human":"# 人工开发者指南 — 把插件设置接入「第三方插件设置」\n\n面向**人工开发者**：你在任意模式下开发 DSH 插件，希望把设置页面接入统一入口，而不是自建新的设置侧栏分区。如果你要让 AI Agent 来做这件事，请改用《AI Agent 接入指南》里的提示词。\n\n统一入口信息：包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，设置分区 id `third-party-settings`，客户端服务 `settingsHub`。\n\n---\n\n## 0. 核心目的（先读这段）\n\n本插件**不只是展示插件卡片**。它真正提供的，是 `settingsHub` 这个客户端服务——一个**统一的设置页安放地**：第三方插件把自己的设置 UI 放进「第三方插件设置」这个入口，用户不必为每个插件找分散的设置页，插件作者也不必自建设置侧栏分区。\n\n换句话说：只让插件被\"展示成一张卡\"没有意义（那看插件介绍页就够了）。接入的价值在于——**你的设置页面在这里有落脚点**：\n\n- 绑定已有 `Config` 命名空间 → 用户在这个统一入口里直接填你的配置项（通用表单）；\n- 或写 `render` → 把你自己设计的 React 设置面板塞进这个入口；\n- 卡片只是这个落脚点的入口，点「插件设置」即可打开你的设置面板。\n\n---\n\n## 1. 两条接入路径\n\n### 路径 A：插件有 `Config`（推荐，零代码接入）\n\n1. 在插件 Host 半导出 `Config`（Schemastery schema）。\n2. 安装后本插件会自动发现该设置命名空间，生成一张卡片和通用表单——**这张卡就是你的设置在统一入口里的落脚点**。\n3. 若需要自定义标题/分组/图标，仍可用路径 B 注册条目并填 `settingsNs` 绑定同一命名空间。此时本页会把注册条目的标题/描述/面板合并进自动发现的那张卡，**只显示一张卡**（不会重复）；卡 ID 仍是命名空间，`settingsNs` 绑定的表单照常打开。\n\n### 路径 B：客户端注册（自定义面板）\n\n在其他插件的 Client 半：\n\n```js\nconst hub = ctx.get('settingsHub')\nif (hub) {\n  ctx.effect(() => hub.register({\n    id: 'my-plugin-settings',\n    title: '我的插件设置',\n    description: '一句说明',\n    group: '我的分组',\n    settingsNs: 'my-plugin',   // 可选：绑定 Config 命名空间走通用表单\n    hubTitle: '给本页专门写的名称',      // 可选：见第 4 节，默认不显示\n    hubDescription: '给本页专门写的简介', // 可选：见第 4 节，默认不显示\n    render: () => /* 自定义 React 面板：你的设置页面就安放这里 */, // 可选：替代通用表单\n    order: 10,\n  }))\n}\n```\n\n- `render` 是你自定义设置面板的**真正安放地**：点卡片「插件设置」后在统一入口里渲染它；`settingsNs` 则是复用 `Config` 通用表单的安放方式。二者至少有一个，用户才有东西可配。\n- `register` 返回 disposer，务必放进 `ctx.effect`，卸载时自动注销。\n- 只有本插件（`@weerkuon/dsh-settings-hub`）已启用时 `ctx.get('settingsHub')` 才有值；用可选写法，不要硬依赖。\n- 条目类型定义：`import type { SettingsHubEntry } from '@weerkuon/dsh-settings-hub/contract'`。\n\n## 1.5 双入口兜底（推荐：本插件没装/坏了也能配）\n\n只接本页有一个现实风险：用户新机没装本插件（`@weerkuon/dsh-settings-hub`），或本插件自身加载失败时，你的设置就没有入口了。稳妥做法是**两个入口都注册，但共用同一份设置 UI**：\n\n1. 把你的设置面板抽成一个函数 `render()`（或只用 `settingsNs` 绑定你的 `Config`），作为**唯一真源**；\n2. 像第 1 节那样用 `settingsHub.register({ ..., settingsNs / render })` 接进统一页；\n3. **同时**用官方 slot 注册你自己的独立设置页，复用同一个 `render` / `settingsNs`：\n\n```js\n// Client 半：自己的独立设置页（即使本插件不存在也能工作）\nctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({\n  name: 'settings.section',\n  id: 'my-plugin-settings-section',       // 用你自己稳定的前缀，避免撞名\n  order: 30,\n  label: () => '我的插件设置',             // 走你的 locale.bind，别硬编码\n  children: { 'my-plugin-settings.detail': { kind: 'list', scope: 'root' } },\n}), render()))                            // render 与统一页共用同一个函数\n```\n\n- 两个入口指向**同一个 render / settingsNs**，只维护一份设置实现，不会重复或不一致。\n- `settingsHub` 仍用可选写法：拿不到就只注册独立页，照样能用。\n- 从统一页的条目可以跳到独立页：在 `settingsHub.register` 的条目里给出跳转动作，调用设置外壳的 `actions.openSection('my-plugin-settings-section')`（落地前用 `cordis_inspect` 核对当前版本的 slot action 形态；不可用时用普通入口替代）。\n\n**能力边界（如实说明，别把它当银弹）**：\n\n| 情况 | 双入口是否救得了 |\n|---|---|\n| 本插件被禁用/卸载，或只接了统一页 | 救得了——独立页仍在 |\n| 本插件 client 逻辑出错但 DSH 其余正常 | 大概率救得了——两条 section 注册彼此独立 |\n| 本插件 client `apply` 失败导致 web boot 中止 | 救不了——客户端启动对任一非 active 条目零容忍，整个设置页都起不来 |\n\n所以双入口防的是「本插件没了/坏了」，不是「整个设置体系崩了」。disposer 都放进 `ctx.effect`，卸载时自动清理。\n\n## 1.6 踩坑手册（DSH 插件开发与发布）\n\n以下是本项目在 DSH 插件开发、打包、发布中真实踩过的坑，按「现象 → 原因 → 做法」记录，写给你和你的 AI Agent：\n\n### 1.6.1 npm 包名 vs 客户端模块 id（最容易踩）\n\n- **现象**：DSH 插件详情页「包含的组件」能看到条目，但点击进不去；或设置侧栏入口时有时无。\n- **原因**：`package.json` 的 `name` 改成 `@scope/name` 后，`client.js` 里 `window.__ModuleLoader__.load({ id })` 仍是旧的无 scope 名，profile 的 link 安装目录、依赖键、bundle 列表、`cordis.patch.yml` 的 `name` 也还是旧名。DSH 的 client-modules 以**包名**识别 factory，名称不一致时 client half 不加载。\n- **做法**：发布前把这几处名字统一检查一遍并保持一致：\n  - `package.json` 的 `name`（如 `@weerkuon/dsh-settings-hub`）\n  - `client.js` 里的 `id: '@weerkuon/dsh-settings-hub'`\n  - `package.json` 的 `dsh.client.inject`（包级依赖）与 `peerDependencies`\n  - `cordis.patch.yml` 中行的 `name`\n  - 本地安装：`node_modules/@scope/name` 的目录名、profile 的 `package.json` 依赖键与 `dsh.profile.bundles`、`pnpm-lock.yaml`\n- **本项目的真实教训**：`0.1.0-beta.0` 发布时只改了 `package.json`，漏了上述所有地方，结果 **DSH 插件详情页入口失效**；但设置侧栏的 `settings.section` 主入口仍可用（因为侧栏直接列出 section，不依赖插件页认领）。`0.1.0-beta.2` 才把全链路统一为 scope 名。\n\n### 1.6.2 插件详情页入口是按模块名认领的\n\n- 插件详情页的「配置」入口只在**注册该 `settings.section` 的模块名等于该组合包/行的包名**时才会出现；模块名与包名不一致，入口就不会出现。\n- 组件列表只是静态扫描 manifest，不代表运行时真实加载成功；不要用它判断「入口已注册成功」。\n- 验证方法：打开插件详情页，看是否出现配置入口并能进入，再打开设置侧栏确认主入口也在。\n\n### 1.6.3 「双入口」到底指什么\n\n- 这里的双入口指**两个消费入口**：① 设置侧栏「第三方插件设置」统一页（本插件）；② DSH 插件详情页的配置入口。\n- 不要把它和「第三方插件自己的独立设置页」混为一谈；后者是给其他插件用的兜底（本指南 1.5 节）。\n- 本插件可以为自身在 DSH **主侧边栏**新增一个可选入口（默认关闭，在全局设置 → 常规设置里开启「在主侧边栏显示入口」），用于喜欢把工具放主侧边栏的用户；它不是「双入口」的组成部分。\n\n### 1.6.4 `inject` 里不要写跨插件服务\n\n- 跨插件服务（`settingsHub`）不在 client 依赖图里；写进 `inject` 会让 fiber 永远停在 `waiting for activation`，页面报「本页插件未能完成同步」。\n- 只用可选写法 `ctx.get('settingsHub')`，拿不到就跳过或轮询。\n\n### 1.6.5 本地 link 安装与包目录\n\n- 本地目录安装（`link:`）时，DSH 链接该目录；移动或删除源码目录后插件加载失败。\n- 不要在插件目录里执行 `npm install`（运行依赖由 DSH 本体提供）；发布包用 `npm pack`/`pnpm pack` 验证 `files` 列表。\n- Desktop 的 `desktop` profile 由应用独占管理，请用应用内插件页安装，不要用命令行指定该 profile。\n\n### 1.6.6 发布前检查清单\n\n- `node --check client.js`、`node --check index.js`\n- 版本号、`engines.dsh` 范围、包名/模块 id 一致性\n- `locale/zh.json`、`locale/en.json` 的 `meta.description` 与 `meta.detail`（详情文档）是否反映当前功能\n- 文档内嵌副本（`client.js` 的 `BUNDLED_DOCS`）与 `docs/*.md` 是否同步\n- pack 后检查 `.tgz` 实际包含的文件\n\n## 2. 被识别为「已接入」的判定\n\n- 调用了 `settingsHub.register` 的条目即为「已接入本插件」；全局开关 `autoPinIntegrated`（默认开）会把这些插件自动置顶到分组首位。\n- 只有 `Config` 自动发现、未调用 `settingsHub.register` 的插件会自动收进「未接入本插件」专组（默认开启）。\n- 本插件自身不出现在卡片列表里，其设置走设置侧栏入口。\n\n## 3. 卡片上的名称、介绍与图标（0.7.0）\n\n每张卡片默认会显示插件名称（拿不到就回退到插件 ID 命名空间）、一句简介，命中时还会显示插件图标，更贴近 DSH 插件页的观感。来源与优先级：\n\n1. **DSH 插件页元数据（全局默认开启）**：本插件通过 `ctx.remote.pluginInventory.list()` 读取宿主已经准备好的 `meta.title` / `meta.description` / `meta.icon`——也就是第三方在自己 `locale/<语言>.json` 的 `meta.title`/`meta.description` 里写好的名称和简介（缺失时由宿主回退到 `package.json` 的 name/description，图标来自导出的 `./icon` 或 package manifest）。因此\"插件在 DSH 插件页写好的名称和介绍\"会被原样沿用，无需本插件额外配置。按命名空间/模块名规范化匹配，匹配不到才回退到 ID。\n2. **本插件接口专用元数据（每张卡默认关闭）**：若插件在 `settingsHub.register` 里额外写了 `hubTitle` / `hubDescription`，可在该卡的「卡片设置」里开启「使用本插件接口写的名称/介绍」；两者都开时**本插件接口的内容优先**。\n3. 以上都没有时，显示命名空间 ID + Config schema 的描述。\n\n开关位置：全局「沿用 DSH 插件页名称/介绍/图标」在右上角齿轮（默认开启）；每张卡的「使用本插件接口写的名称/介绍」在卡片设置里（默认关闭，仅当该插件写了 `hubTitle`/`hubDescription` 时出现）。图标为插件自己的 base64 小图（20px），未命中时仍用本插件内置 SVG 占位，全程无 Emoji。\n\n## 4. 分组与布局\n\n- 每个条目可被分配到分组，默认分组为「未分组」。\n- 排序、列数、行密度、每页行数、卡片 ID 显示策略在本插件偏好页调整。\n- 每张卡片有自己的「卡片设置」齿轮：可在本页置顶、归档（仅本页折叠、不禁用插件）、改归属分组、编辑显示文本（简介/版本手填覆盖、可恢复默认）、查看插件详细介绍。\n- 偏好保存在设置文档 `settings-hub` 命名空间，跨浏览器会话共享（不是按浏览器本地存储）。\n\n## 5. 开发辅助工具（按模式白名单）\n\n本插件提供 `exposeToolInCreativeMode`（总开关，默认开启）与 `toolAllowedPresets`（默认 `['cordis']`）两个偏好。工具 `settings_hub_guide` 调用即返回精简指南，便于在开发阶段提前规划接入。该工具按会话所属 Agent preset 限制可见模式，**默认仅创造模式 `cordis` 可见**——普通聊天/标准会话不会再看到它；如不需要可关闭总开关。（0.18.0 起门控改为注册单参数 + execute 内版本无关判定，不再依赖 `register` 的第二参。）\n\n内置 preset id：`standard`（标准）/ `ptc`（PTC）/ `minimal`（极简）/ `cordis`（创造）。白名单改动热生效，但**新建会话才应用**（运行中会话的工具集在首步已确定）。\n\n开关位置：`设置 → 第三方插件设置 → 右上角齿轮 → 「创造模式工具入口」` 与「工具可见模式」。\n\n## 6. cordis_inspect_query 调用约定（省 Token）\n\n`cordis_inspect_query` 的参数**直接放在工具入参最外层，不要包一层 `input`**：\n\n- 无参方法（如 `Theme.listTokens`）只传 `platform` / `provider` / `method`，不传任何 `input`；\n- 若收到 `rejected input: \"input\" must be an object`，说明多传了 `input` 容器——去掉它重试一次即可，**不要重复同一调用**。\n\n本插件的 `inspectCallHint` 偏好（默认关闭）开启后会把这条约定注入所有 Agent 的系统提示，从源头避免重复试错；右上角齿轮可开启。\n\n## 7. 红线\n\n- 不要在文档或代码里写入明文 API Key；密钥字段只显示「已设置/未设置」。\n- 不要直接修改 profile 的 `cordis.patch.yml` 或 `node_modules`；用完整的 bundle 安装/更新。\n- 设置页只使用 `--dsw-alias-*` 主题 token，保证亮/暗主题都正确。\n- **不要把跨插件服务（如 `dsh-settings-hub` / `settingsHub`）写进 client 的 `inject` 依赖**：`inject` 只能声明宿主提供的模块，跨插件服务不在 client 依赖图里，硬依赖会让 fiber 永久停在 `waiting for activation`（页面报「本页插件未能完成同步」）。接入 `settingsHub` 只能用可选写法 `const hub = ctx.get('settingsHub')`，拿不到就跳过，必要时轮询等待，绝不能作为激活前提。\n","agent":"# AI Agent 接入指南 — 把插件设置接入「第三方插件设置」\n\n面向 **AI Agent 开发者**：把下面对应的提示词发给 Agent，让它把插件设置页面规划到统一入口。人工开发者请改用《人工开发者指南》。\n\n统一入口信息：包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，服务 `settingsHub`，设置分区 `third-party-settings`。\n\n---\n\n## 前提（重要）\n\n**以下两套提示词只用于「没有暴露 `settings_hub_guide` 工具」的对话**（普通聊天、Standard、PTC 或未给工具暴露口的自定义预设）。\n\n如果当前对话能调用 `settings_hub_guide` 工具，直接调用它即可拿到接入指南，**无需粘贴下面的提示词**。工具默认仅在创造模式 `cordis` 可见，可用右上角齿轮的「工具可见模式」调整。\n\n**关键红线（务必转达给 Agent）**：不要把 `dsh-settings-hub` 或 `settingsHub` 这类跨插件服务写进插件的 client `inject` 依赖。`inject` 只能声明宿主提供的模块；跨插件服务不在 client 依赖图里，写成硬依赖会让 fiber 永久停在 `waiting for activation`，页面报「本页插件未能完成同步」。接入 `settingsHub` 只能用可选写法 `const hub = ctx.get('settingsHub')`，拿不到就跳过或轮询，绝不能作为激活前提。\n\n---\n\n## 提示词一 — 全新开发（还没开始，作为开发要求之一）\n\n> 插件设置必须放进「第三方插件设置」这个**统一设置页安放地**（包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，客户端服务 `settingsHub`，设置分区 `third-party-settings`）——目的不是被展示成卡片，而是让你的设置 UI 在这里有落脚点，用户不用为你的插件另找设置入口。不要自建新的设置侧栏分区。从一开始就按此规划：Host 导出 Schemastery `Config` 即被自动发现成通用表单；需要自定义面板或标题/分组时，Client 用 `ctx.get('settingsHub').register({ id, title, settingsNs?, group?, render? })` 注册条目（`render` 放你自己的 React 设置面板），disposer 放进 `ctx.effect`。契约见 `@weerkuon/dsh-settings-hub/contract` 的 `SettingsHubEntry`。\n\n## 提示词二 — 已有项目（改造接入）\n\n> 请把现有插件的设置页面放进「第三方插件设置」统一入口（包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，服务 `settingsHub`，分区 `third-party-settings`）——不只是生成卡片，而是让你已有的设置 UI 在这里有安放地，用户不用为你的插件另找设置页。不要新建设置侧栏分区。已有 `Config` 会自动生成通用表单、无需改代码；要在统一入口里自定义面板或标题/分组，就在 Client 用 `ctx.get('settingsHub').register({ id, title, settingsNs: '<现有命名空间>', render? })` 绑定它（`render` 填自定义 React 设置面板），disposer 放进 `ctx.effect`。`settingsNs` 绑定已有命名空间时，本页只显示一张合并卡、不会与 Config 自动发现的卡重复。契约见 `@weerkuon/dsh-settings-hub/contract` 的 `SettingsHubEntry`。\n\n## 提示词三 — 双入口兜底（推荐，与上面任一版叠加）\n\n> 在接入统一入口的同时，再给你的插件注册一个**独立设置页**做兜底：把设置面板抽成一个 `render()` 函数（或只绑定你的 `Config` 命名空间）作为唯一真源，既传给 `settingsHub.register({ ..., settingsNs / render })`，也用 `ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: '<你的稳定前缀>-settings-section', order: 30, label: <你的 locale>, children: { '<你的前缀>.detail': { kind: 'list', scope: 'root' } } }), render)` 注册自己的独立页（id 用你自己稳定的前缀，避免撞名；disposer 放进 `ctx.effect`）。两入口共用同一个 `render` / `settingsNs`，只维护一份实现。这样即使本插件没装或被禁用，用户仍能从你自己的独立页配置插件；`settingsHub` 仍用可选写法，拿不到就只保留独立页。注意能力边界：这只能防「本插件没了/坏了」，若本插件 client `apply` 失败导致 web boot 中止则整个设置页都起不来。落地前用 `cordis_inspect` 核对当前版本的 slot action 形态。\n\n## 提示词四 — 踩坑自查（发布/改造前必看）\n\n> 在发布或改造 DSH 插件前，请自查以下点：① npm 包名与 `client.js` 的 `window.__ModuleLoader__.load({ id })`、DSH profile 依赖键/链接目录、`cordis.patch.yml` 的 `name` 必须一致（本项目 beta.0 因只改 `package.json` 导致 DSH 插件详情页入口失效）；② 插件详情页的配置入口按**模块名=包名**认领，组件列表只是静态扫描，不能证明运行时加载成功；③ 不要把 `settingsHub` 这类跨插件服务写进 client `inject`，只能用可选 `ctx.get('settingsHub')`；④ 不要把「双入口」（设置侧栏统一页 + 插件详情页入口）与第三方插件自己的独立设置页兜底混为一谈。完整教训见《人工开发者指南》1.6 节。\n\n---\n\n## 两套提示词对应的接入路径\n\n- **全新开发**：导出 `Config` 是最省事的路径（零代码，通用表单即落脚点）；只有需要自定义 React 面板或标题/分组/图标时才走 `settingsHub.register` 的 `render`。\n- **已有项目**：优先复用现有 `Config` 命名空间（`settingsNs` 绑定，不重复造表单）；要自定义面板就用 `render`。`settingsNs` 命中自动发现的命名空间时会合并成一张卡，不会出现两张重复卡。\n- 凡调用 `settingsHub.register` 的插件即视为「已接入」，全局开关 `autoPinIntegrated`（默认开）会把它自动置顶；卡片上的「插件设置」按钮（或点整张卡片）就是打开这块安放地的入口。\n- **双入口兜底**（提示词三）与上面任一版叠加：多注册一个自己的独立设置页、共用同一份 `render`/`settingsNs`，防止本插件缺失时用户无处配置；不增加第二份设置实现。\n"}

    const zh = {
      nav: '第三方插件设置',
      title: '第三方插件设置',
      intro: '集中管理各个插件自己的设置。排序方式、列数与行密度都可以按你的习惯调整；点开任意一项即可直接编辑它的配置。',
      sortLabel: '排序方式',
      sortCustom: '自定义（拖拽）',
      sortTitle: '按名称',
      sortOrder: '按注册顺序',
      sortRecent: '最近使用',
      columnsLabel: '列数',
      densityLabel: '行密度',
      densityComfortable: '舒适',
      densityCompact: '紧凑',
      rowsLabel: '每页行数',
      searchLabel: '搜索插件',
      searchPlaceholder: '按名称 / ID / 描述筛选…',
      noMatch: '没有匹配「{q}」的插件。',
      loading: '正在读取设置…',
      unavailable: '设置服务不可用（未挂载 ui-settings），当前只能查看界面，无法保存偏好。',
      saveFailed: '保存失败，已保留当前值。请稍后重试。',
      saveFailedHint: '部分设置保存失败，改动已撤销，请稍后重试。',
      readOnly: '当前设置文档只读，改动不会被保存。',
      empty: '还没有可显示的插件设置。装入带配置的插件后，会出现在这里。',
      registered: '共 {n} 项',
      apiHint: '其他插件可通过 settingsHub 服务或 third-party-settings.item 子槽接入。',
      config: '插件设置',
      back: '返回列表',
      sourceAuto: '自动发现',
      sourcePlugin: '插件注册',
      noFields: '这个插件没有可编辑的设置字段。',
      schemaError: '无法解析该插件的设置结构。',
      customNoForm: '这个条目没有提供可编辑的表单。',
      autoOff: '插件已关闭自动页',
      secretSet: '已设置，留空表示不修改',
      secretEmpty: '未设置',
      clear: '清除',
      add: '添加',
      remove: '删除',
      jsonHint: '复杂结构：请直接编辑 JSON。',
      invalidJson: 'JSON 格式不正确',
      invalidValue: '值不合法：{msg}',
      saved: '已保存',
      itemN: '第 {n} 项',
      recentNone: '还没有打开过任何条目。',
      descriptionFallback: '来自命名空间 {ns}',
      settings: '本插件设置',
      settingsHint: '这里调整本插件的外观与接入偏好，改动即时生效。',
      doc: '开发文档',
      docTitle: '开发文档',
      docBackToList: '返回列表',
      docHumanTitle: '人工开发者指南',
      docHumanHint: '面向人工：两条接入路径、元数据来源、分组布局与红线。',
      docAgentTitle: 'AI Agent 接入指南',
      docAgentHint: '面向 Agent：前提说明 + 全新开发 / 已有项目两套提示词。',
      docLoading: '正在读取文档…',
      docFailed: '文档读取失败。',
      docClose: '关闭文档',
      groupLabel: '分组',
      ungrouped: '未分组',
      groupNone: '所有条目默认归入「未分组」。',
      groupAdd: '新建分组',
      groupRename: '重命名',
      groupDelete: '删除分组',
      groupAssign: '条目归属',
      groupMoveTo: '移动到…',
      groupNamePrompt: '输入分组名称',
      groupExists: '分组名已存在',
      creativeTool: '创造模式工具入口',
      creativeToolHint: '总开关：开启后，仅在下方勾选的模式里可见 settings_hub_guide 工具，调用即返回本指南（默认开启）。',
      toolModesSection: '工具可见模式',
      toolModesHint: '勾选哪些 Agent 模式可以看到 settings_hub_guide 工具（默认仅创造模式）。普通聊天/标准会话建议不勾选，避免干扰。',
      inspectHint: '注入 inspect 调用提示',
      inspectHintHint: '开启后向所有 Agent 注入一条提示，避免 cordis_inspect_query 因多传 input 反复报错（默认关闭）。',
      markdownRendering: 'Markdown 渲染',
      markdownRenderingHint: '开启后，开发文档按 Markdown 格式渲染（标题/列表/代码块/链接等）；关闭则显示原始文本（默认开启）。',
      settingsTabGeneral: '常规设置',
      settingsTabOther: '其他设置',
      settingsTabAdvanced: '高级设置',
      mainSidebarEntry: '在主侧边栏显示入口',
      mainSidebarEntryHint: '开启后，DSH 主侧边栏新增「第三方插件设置」入口，点击后直接打开本页；默认关闭。关闭后主侧边栏入口立即移除，不影响设置侧栏主入口。',
      dragHint: '自定义顺序时，点「进入排序模式」后可用按钮或拖动调整顺序。',
      enterSorting: '进入排序模式',
      exitSorting: '退出排序模式',
      resetSorting: '重置排序',
      resetSortingHint: '清除自定义顺序、置顶、隐藏和分组，恢复默认排序。',
      sortingHint: '按住卡片左侧手柄上下拖动调整顺序；只能在同一分组内排序。',
      sortStrategy: '排序模式交互方式',
      sortStrategyHint: '按钮：用每张卡的「上移/下移」调整顺序（稳妥，默认）。拖动：手柄拖动，实验性。仅进入排序模式后生效。',
      sortButtons: '按钮（默认）',
      sortDrag: '拖拽（实验性）',
      experimental: '实验性',
      moveUp: '上移',
      moveDown: '下移',
      sortButtonsHint: '点卡片左侧的「↑ / ↓」按钮调整顺序；只能在同一分组内移动。',
      sortDragHint: '按住卡片左侧手柄上下拖动调整顺序；只能在同一分组内排序。',
      sourceNative: '内置插件',
      navPosition: '侧边栏入口位置',
      navDefault: '默认位置',
      navTop: '置顶',
      navBottom: '置底',
      navPositionHint: '调整本入口在设置侧栏中的位置；置顶排在最前，置底排在最后。',
      includeNative: '排序包含内置插件',
      includeNativeHint: '开启后，DSH 内置插件也会出现在下方的排序列表中（默认关闭）。',
      nativeList: '内置插件命名空间名单',
      nativeListHint: '命中名单的插件视为内置插件。DSH 未提供来源标记，若发现漏判可在此手动增删。',
      nativeListPlaceholder: '命名空间，如 llm-deepseek',
      pageLabel: '页码',
      prevPage: '上一页',
      nextPage: '下一页',
      itemSettings: '卡片设置',
      pinTop: '在本页置顶',
      pinTopHint: '开启后该卡片固定显示在本页列表最前，不影响插件本身与 DSH 侧栏位置。',
      unpinTop: '取消置顶',
      archive: '归档（仅本页折叠）',
      archiveHint: '归档后卡片从本页主列表折叠进「已归档」，不会禁用或卸载插件，数据也不会删除。',
      unarchive: '取消归档',
      archivedGroup: '已归档（{n}）',
      showArchived: '展开已归档',
      hideArchived: '收起已归档',
      unintegratedGroup: '未接入本插件（{n}）',
      unintegratedHint: '下列插件只有 Config 自动发现，未调用 settingsHub.register 接入本页；可在其卡片设置里归档或分组。',
      integrated: '已接入本页',
      notIntegrated: '未接入本页',
      showUnintegrated: '未接入插件单独分组',
      showUnintegratedHint: '开启后，未主动接入本页的插件收进「未接入本插件」专组（默认开启）。',
      autoPinIntegrated: '已接入本插件的插件自动置顶',
      autoPinIntegratedHint: '开启后，主动调用 settingsHub.register 接入本页的插件自动置顶显示（默认开启）；不影响侧栏与插件本身。',
      autoPinGroup: '已接入本插件（自动置顶，{n}）',
      archivedEmpty: '暂无已归档插件。',
      groupAssignItem: '归入分组',
      moveToGroup: '移动到',
      showPluginMeta: '沿用 DSH 插件页名称/介绍/图标',
      showPluginMetaHint: '开启后，卡片直接沿用插件在 DSH 插件页写好的名称、简介与图标（没有则回退到插件 ID）。默认开启。',
      showValueSource: '显示配置来源标记',
      showValueSourceHint: '开启后，被用户配置覆盖层改过的字段会显示「用户覆盖」徽章，方便区分默认值与自定义值（默认开启）。',
      valueOverridden: '用户覆盖',
      valueSourceHint: '该值来自用户配置覆盖层，优先于 patch.yml 中的默认值。',
      showHubMeta: '使用本插件接口写的名称/介绍',
      showHubMetaHint: '开启后，优先使用第三方通过 settingsHub.register 专门写的名称和简介（若有）。默认关闭，仅在有此类数据时显示。',
      hubMetaPriority: '同时开启时，本插件接口写的内容优先于 DSH 插件页内容。',
      nativeListCollapse: '自动折叠命名空间名单',
      nativeListCollapseHint: '开启后名单超过设定条数时自动折叠，仅显示前若干条（默认开启）。',
      nativeListInitial: '初始显示条数',
      nativeListStep: '每次展开条数',
      nativeListExpandAll: '展开到底',
      nativeListExpandAllHint: '开启后点「展开」一次显示全部剩余条目；关闭则按「每次展开条数」逐批展开（默认关闭）。',
      expandRemaining: '展开剩余 {n} 条',
      collapseList: '收起',
      cardDisplaySection: '卡片显示内容',
      cardDisplayHint: '只影响这张卡片在本页的显示；「跟随全局」时使用全局设置里的默认值。',
      cardShowDescription: '显示简介',
      cardDescription: '简介（手填覆盖）',
      cardDescriptionPlaceholder: '留空则自动沿用插件简介',
      cardShowVersion: '显示版本号',
      cardVersion: '版本号（手填覆盖）',
      cardVersionPlaceholder: '留空则自动匹配 DSH 版本',
      followGlobal: '跟随全局',
      cardDisplayGlobalSection: '卡片显示内容默认',
      cardDisplayGlobalHint: '这里设全局默认；每张卡可在其「卡片设置」里单独覆盖。',
      cardDisplayOverrideHint: '简介默认沿用插件在 DSH 写的介绍；版本号自动读取 DSH 插件包版本（找不到时可在卡片设置里手填）。',
      cardIdPolicy: '卡片插件 ID 显示策略',
      cardIdPolicyHint: '全局生效：同时显示名称与 ID / 只显示名称 / 只显示 ID。ID 优先取命名空间，回退到条目 ID。',
      cardIdBoth: '名称 + ID',
      cardIdNameOnly: '只显示名称',
      cardIdIdOnly: '只显示 ID',
      editDisplayText: '编辑显示文本',
      editDisplayTextHint: '手动指定这张卡片显示的简介与版本号；留空则自动沿用插件信息与 DSH 版本。',
      restoreDefault: '恢复默认',
      restoreDefaultHint: '清除本卡片的手填简介与版本号，恢复自动获取（不影响显示开关与分组）。',
      detailIntro: '插件详细介绍',
      detailIntroHint: '来自 DSH 插件页的 Markdown 文档，默认显示前几行。',
      expandFull: '展开全文',
      collapseFull: '收起',
      noDetailIntro: '该插件暂无详细介绍。',
      on: '开启',
      off: '关闭',
    }

    const en = {
      nav: 'Third-party plugin settings',
      title: 'Third-party plugin settings',
      intro: 'One place for every plugin’s own settings. Adjust ordering, columns, and row density to taste; open any entry to edit its configuration in place.',
      sortLabel: 'Ordering',
      sortCustom: 'Custom (drag)',
      sortTitle: 'By name',
      sortOrder: 'Registration order',
      sortRecent: 'Recently used',
      columnsLabel: 'Columns',
      densityLabel: 'Row density',
      densityComfortable: 'Comfortable',
      densityCompact: 'Compact',
      rowsLabel: 'Rows per page',
      searchLabel: 'Search plugins',
      searchPlaceholder: 'Filter by name / ID / description…',
      noMatch: 'No plugin matches "{q}".',
      loading: 'Reading settings…',
      unavailable: 'The settings service is unavailable (ui-settings is not mounted); the page renders but preferences cannot be saved.',
      saveFailed: 'Could not save; the current value was kept. Try again shortly.',
      saveFailedHint: 'Some changes failed to save and were reverted. Please try again.',
      readOnly: 'The settings document is read-only; changes will not be saved.',
      empty: 'No plugin settings to show yet. Plugins with configuration will appear here.',
      registered: '{n} entries',
      apiHint: 'Other plugins can plug in through the settingsHub service or the third-party-settings.item slot.',
      config: 'Plugin settings',
      back: 'Back to list',
      sourceAuto: 'Auto-discovered',
      sourcePlugin: 'Plugin-registered',
      noFields: 'This plugin has no editable settings fields.',
      schemaError: 'Could not parse this plugin’s settings schema.',
      customNoForm: 'This entry does not provide an editable form.',
      autoOff: 'Plugin opted out of auto pages',
      secretSet: 'Already set; leave blank to keep it',
      secretEmpty: 'Not set',
      clear: 'Clear',
      add: 'Add',
      remove: 'Remove',
      jsonHint: 'Complex structure: edit JSON directly.',
      invalidJson: 'Invalid JSON',
      invalidValue: 'Invalid value: {msg}',
      saved: 'Saved',
      itemN: 'Item {n}',
      recentNone: 'Nothing opened yet.',
      descriptionFallback: 'From namespace {ns}',
      settings: 'Plugin settings',
      settingsHint: 'Adjust this plugin’s appearance and integration here; changes apply immediately.',
      doc: 'Developer guide',
      docTitle: 'Developer guide',
      docBackToList: 'Back to list',
      docHumanTitle: 'Guide for human developers',
      docHumanHint: 'For humans: two integration paths, metadata sources, layout and ground rules.',
      docAgentTitle: 'Guide for AI Agents',
      docAgentHint: 'For agents: the prerequisite plus two prompt templates — new project and existing project.',
      docLoading: 'Loading document…',
      docFailed: 'Could not load the document.',
      docClose: 'Close document',
      groupLabel: 'Groups',
      ungrouped: 'Ungrouped',
      groupNone: 'All entries start in 「Ungrouped」.',
      groupAdd: 'New group',
      groupRename: 'Rename',
      groupDelete: 'Delete group',
      groupAssign: 'Entry assignment',
      groupMoveTo: 'Move to…',
      groupNamePrompt: 'Enter a group name',
      groupExists: 'Group name already exists',
      creativeTool: 'Creative-mode tool entry',
      creativeToolHint: 'Master switch: when on, the settings_hub_guide tool is visible only in the modes checked below and returns this guide (on by default).',
      toolModesSection: 'Tool visibility by mode',
      toolModesHint: 'Pick which Agent modes may see the settings_hub_guide tool (default: Creator mode only). Leave ordinary chat/standard sessions unchecked to avoid noise.',
      inspectHint: 'Inject inspect-call hint',
      inspectHintHint: 'When on, injects a hint to all agents so cordis_inspect_query is not mis-called with an input wrapper (off by default).',
      markdownRendering: 'Markdown rendering',
      markdownRenderingHint: 'When on, the developer guide renders as Markdown (headings, lists, code blocks, links); off shows raw text (on by default).',
      settingsTabGeneral: 'General settings',
      settingsTabOther: 'Other settings',
      settingsTabAdvanced: 'Advanced settings',
      mainSidebarEntry: 'Show entry in main sidebar',
      mainSidebarEntryHint: 'When on, adds a Third-party plugin settings entry to the DSH main sidebar that opens this page; off by default. Turning it off removes the main-sidebar entry immediately without affecting the Settings sidebar entry.',
      dragHint: 'In custom order, click “Enter sorting mode” to reorder cards with buttons or dragging.',
      enterSorting: 'Enter sorting mode',
      exitSorting: 'Exit sorting mode',
      resetSorting: 'Reset ordering',
      resetSortingHint: 'Clear custom order, pins, hidden entries and groups; restore the default ordering.',
      sortingHint: 'Drag the handle on the left of a card to reorder within its group.',
      sortStrategy: 'Sorting-mode interaction',
      sortStrategyHint: 'Buttons: use each card’s “Up/Down” to reorder (safe, default). Drag: handle dragging, experimental. Applies only in sorting mode.',
      sortButtons: 'Buttons (default)',
      sortDrag: 'Drag (experimental)',
      experimental: 'Experimental',
      moveUp: 'Move up',
      moveDown: 'Move down',
      sortButtonsHint: 'Click the “↑ / ↓” buttons on a card to reorder; only within the same group.',
      sortDragHint: 'Drag the handle on the left of a card to reorder within its group.',
      sourceNative: 'Built-in',
      navPosition: 'Sidebar entry position',
      navDefault: 'Default position',
      navTop: 'Pin to top',
      navBottom: 'Pin to bottom',
      navPositionHint: 'Move this entry within the settings sidebar; top sorts first, bottom sorts last.',
      includeNative: 'Include built-in plugins in ordering',
      includeNativeHint: 'When on, DSH built-in plugins also appear in the ordering list below (off by default).',
      nativeList: 'Built-in plugin namespace list',
      nativeListHint: 'Namespaces matching this list count as built-in. DSH exposes no origin flag, so edit here if a plugin is missed.',
      nativeListPlaceholder: 'Namespace, e.g. llm-deepseek',
      pageLabel: 'Page',
      prevPage: 'Previous',
      nextPage: 'Next',
      itemSettings: 'Card settings',
      pinTop: 'Pin to top of this page',
      pinTopHint: 'When on, this card is pinned to the top of the list on this page only; the plugin itself and the sidebar are unaffected.',
      unpinTop: 'Unpin',
      archive: 'Archive (collapsed on this page)',
      archiveHint: 'Archived cards fold into the Archived section on this page only; the plugin is not disabled or uninstalled and no data is deleted.',
      unarchive: 'Unarchive',
      archivedGroup: 'Archived ({n})',
      showArchived: 'Show archived',
      hideArchived: 'Hide archived',
      unintegratedGroup: 'Not integrated with this hub ({n})',
      unintegratedHint: 'These plugins were auto-discovered from Config but never called settingsHub.register to integrate with this page; archive or group them from their card settings.',
      integrated: 'Integrated with this page',
      notIntegrated: 'Not integrated',
      showUnintegrated: 'Group unintegrated plugins separately',
      showUnintegratedHint: 'When on, plugins that have not actively integrated with this page are collected under a dedicated group (on by default).',
      autoPinIntegrated: 'Auto-pin plugins integrated with this hub',
      autoPinIntegratedHint: 'When on, plugins that called settingsHub.register to integrate with this page are pinned to the top (on by default); the sidebar and the plugins themselves are unaffected.',
      autoPinGroup: 'Integrated with this hub (auto-pinned, {n})',
      archivedEmpty: 'Nothing archived yet.',
      groupAssignItem: 'Assign to group',
      moveToGroup: 'Move to',
      showPluginMeta: 'Reuse DSH plugin-page name/description/icon',
      showPluginMetaHint: 'When on, each card reuses the name, description and icon the plugin already wrote for its DSH plugin page (falls back to the plugin id). On by default.',
      showValueSource: 'Show config source markers',
      showValueSourceHint: 'When on, fields overridden by the user config layer show a "User override" badge, distinguishing them from defaults (on by default).',
      valueOverridden: 'User override',
      valueSourceHint: 'This value comes from the user config layer and takes precedence over the default in patch.yml.',
      showHubMeta: 'Use name/description written for this hub',
      showHubMetaHint: 'When on, prefer the name and description a plugin wrote through settingsHub.register (if any). Off by default; shown only when such data exists.',
      hubMetaPriority: 'When both are on, hub-API text takes priority over the DSH plugin-page text.',
      nativeListCollapse: 'Auto-collapse namespace list',
      nativeListCollapseHint: 'When on, the list collapses beyond a threshold and only shows its first rows (on by default).',
      nativeListInitial: 'Rows shown initially',
      nativeListStep: 'Rows per expand',
      nativeListExpandAll: 'Expand all at once',
      nativeListExpandAllHint: 'When on, clicking expand reveals every remaining row; off reveals in batches (off by default).',
      expandRemaining: 'Show {n} more',
      collapseList: 'Collapse',
      cardDisplaySection: 'Card display',
      cardDisplayHint: 'Affects only this card on this page. "Follow global" uses the default from global settings.',
      cardShowDescription: 'Show description',
      cardDescription: 'Description (manual override)',
      cardDescriptionPlaceholder: 'Blank falls back to the plugin description',
      cardShowVersion: 'Show version',
      cardVersion: 'Version (manual override)',
      cardVersionPlaceholder: 'Blank falls back to the DSH bundle version',
      followGlobal: 'Follow global',
      cardDisplayGlobalSection: 'Card display defaults',
      cardDisplayGlobalHint: 'Set the global defaults here; each card can override them in its own card settings.',
      cardDisplayOverrideHint: 'Descriptions default to the plugin\'s DSH description; versions come from the DSH bundle version (fill in manually on a card when unavailable).',
      cardIdPolicy: 'Card plugin id policy',
      cardIdPolicyHint: 'Applies globally: show name and id / name only / id only. The id prefers the namespace and falls back to the entry id.',
      cardIdBoth: 'Name + ID',
      cardIdNameOnly: 'Name only',
      cardIdIdOnly: 'ID only',
      editDisplayText: 'Edit display text',
      editDisplayTextHint: 'Manually set this card\'s description and version; leave blank to reuse plugin info and the DSH version.',
      restoreDefault: 'Restore default',
      restoreDefaultHint: 'Clear this card\'s manual description and version to resume auto detection (display toggles and groups are untouched).',
      detailIntro: 'Plugin introduction',
      detailIntroHint: 'Markdown document from the plugin\'s DSH page; the first few lines are shown by default.',
      expandFull: 'Expand full text',
      collapseFull: 'Collapse',
      noDetailIntro: 'This plugin has no detailed introduction.',
      on: 'On',
      off: 'Off',
    }

    const CSS = `
      .dsh-hub { display:flex; flex-direction:column; gap:16px; color:var(--dsw-alias-label-primary); }
      .dsh-hub-standalone { padding:24px; box-sizing:border-box; }
      .dsh-hub-tabs { display:flex; gap:4px; border-bottom:1px solid var(--dsw-alias-border-l1); }
      .dsh-hub-tab { border:0; border-bottom:2px solid transparent; background:transparent; color:var(--dsw-alias-label-secondary); padding:8px 12px; font-size:13px; cursor:pointer; margin-bottom:-1px; }
      .dsh-hub-tab:hover { color:var(--dsw-alias-label-primary); }
      .dsh-hub-tab[data-active="true"] { color:var(--dsw-alias-brand-primary); border-bottom-color:var(--dsw-alias-brand-primary); font-weight:600; }
      .dsh-hub-tabpanel { display:flex; flex-direction:column; gap:14px; }
      .dsh-hub-head { display:flex; align-items:flex-start; gap:10px; }
      .dsh-hub-head-main { flex:1; min-width:0; }
      .dsh-hub-head-actions { display:flex; gap:8px; flex-shrink:0; }
      .dsh-hub-title { margin:0; font-size:18px; font-weight:600; }
      .dsh-hub-intro { margin:0; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.6; }
      .dsh-hub-toolbar { display:flex; flex-wrap:wrap; gap:12px 20px; align-items:flex-end; padding:12px 14px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
      .dsh-hub-field { display:flex; flex-direction:column; gap:6px; }
      .dsh-hub-label { font-size:12px; color:var(--dsw-alias-label-secondary); }
      .dsh-hub-select, .dsh-hub-input { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:6px 8px; font-size:13px; box-sizing:border-box; }
      .dsh-hub-select { min-width:140px; }
      .dsh-hub-input { width:96px; }
      .dsh-hub-input-wide { width:100%; }
      .dsh-hub-search .dsh-hub-input { width:180px; }
      .dsh-hub-textarea { width:100%; box-sizing:border-box; min-height:64px; resize:vertical; font-family:inherit; }
      .dsh-hub-seg { display:inline-flex; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; overflow:hidden; }
      .dsh-hub-seg button { border:0; background:transparent; color:var(--dsw-alias-label-secondary); padding:6px 10px; font-size:13px; cursor:pointer; }
      .dsh-hub-seg button[data-active="true"] { background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); font-weight:600; }
      .dsh-hub-seg button:disabled, .dsh-hub-select:disabled, .dsh-hub-input:disabled { opacity:.5; cursor:not-allowed; }
      .dsh-hub-count { margin-left:auto; font-size:12px; color:var(--dsw-alias-label-secondary); align-self:center; }
      .dsh-hub-grid { display:grid; gap:12px; grid-template-columns:repeat(var(--dsh-hub-cols,2), minmax(0,1fr)); }
      .dsh-hub-grid[data-density="compact"] { gap:8px; }
      .dsh-hub-empty { grid-column:1 / -1; border:1px dashed var(--dsw-alias-border-l2); border-radius:10px; padding:28px 16px; text-align:center; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.6; background:var(--dsw-alias-bg-layer-1); }
      .dsh-hub-note { margin:0; color:var(--dsw-alias-label-secondary); font-size:13px; }
      .dsh-hub-error { margin:0; color:var(--dsw-alias-state-error-primary); font-size:13px; }
      .dsh-hub-hint { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; }
      .dsh-hub-sortbar { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
      .dsh-hub-sortbar-left { display:flex; align-items:center; gap:8px; }
      .dsh-hub-grid[data-sort="true"] { grid-template-columns:minmax(0,1fr); }
      .dsh-hub-card { display:flex; flex-direction:column; gap:8px; padding:14px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
      .dsh-hub-card:hover { border-color:var(--dsw-alias-border-l2); }
      .dsh-hub-card[data-clickable="true"] { cursor:pointer; }
      .dsh-hub-card[data-clickable="true"] .dsh-hub-card-title:hover { color:var(--dsw-alias-brand-primary); }
      .dsh-hub-card[data-sortable="true"] { border-style:dashed; cursor:default; }
      .dsh-hub-card.drag-over { border-color:var(--dsw-alias-brand-primary); box-shadow:inset 0 2px 0 var(--dsw-alias-brand-primary); }
      /* Sorting mode: M3-list style — one column, >=56px rows, dividers between rows, 200ms settle. */
      .dsh-hub-grid[data-sort="true"] { gap:0; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; overflow:hidden; }
      .dsh-hub-grid[data-sort="true"] .dsh-hub-card { border:0; border-bottom:1px solid var(--dsw-alias-border-l1); border-radius:0; min-height:56px; justify-content:center; transition:transform 200ms cubic-bezier(.2,0,0,1); }
      .dsh-hub-grid[data-sort="true"] .dsh-hub-card:last-child { border-bottom:0; }
      .dsh-hub-grid[data-sort="true"] > .dsh-hub-section-title,
      .dsh-hub-grid[data-sort="true"] > .dsh-hub-group-head { padding:8px 14px; background:var(--dsw-alias-bg-layer-2); }
      .dsh-hub-sort-buttons { display:inline-flex; flex-direction:column; gap:2px; flex-shrink:0; }
      .dsh-hub-sort-btn { display:inline-flex; align-items:center; justify-content:center; width:22px; height:20px; padding:0; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); border-radius:4px; font-size:12px; line-height:1; cursor:pointer; }
      .dsh-hub-sort-btn:hover:not(:disabled) { color:var(--dsw-alias-brand-primary); border-color:var(--dsw-alias-brand-primary); }
      .dsh-hub-sort-btn:disabled { opacity:.35; cursor:not-allowed; }
      .dsh-hub-drag-handle { display:inline-flex; align-items:center; justify-content:center; width:20px; height:22px; flex-shrink:0; border-radius:4px; cursor:grab; color:var(--dsw-alias-label-secondary); }
      .dsh-hub-drag-handle:hover { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-brand-primary); }
      .dsh-hub-drag-handle:active { cursor:grabbing; }
      .dsh-hub-badge[data-experimental="true"] { border-color:var(--dsw-alias-state-warning-primary, #d99a2b); color:var(--dsw-alias-state-warning-primary, #d99a2b); }
      /* Lock page scrolling while dragging so touchpad gestures don't fight the drag. */
      body.dsh-hub-dragging, body.dsh-hub-dragging * { overflow:hidden !important; user-select:none !important; }
      .dsh-hub-card-title { font-size:14px; font-weight:600; word-break:break-word; }
      .dsh-hub-card-id { font-size:11px; font-weight:400; color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-layer-2); border:1px solid var(--dsw-alias-border-l1); border-radius:999px; padding:1px 7px; line-height:1.5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:60%; }
      .dsh-hub-doc-preview { max-height:150px; overflow:hidden; position:relative; padding:12px 16px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font-size:13px; }
      .dsh-hub-doc-preview::after { content:''; position:absolute; left:0; right:0; bottom:0; height:48px; background:linear-gradient(to bottom, transparent, var(--dsw-alias-bg-layer-1)); pointer-events:none; }
      .dsh-hub-doc-preview[data-expanded="true"] { max-height:60vh; overflow:auto; }
      .dsh-hub-doc-preview[data-expanded="true"]::after { display:none; }
      .dsh-hub-card-desc { font-size:12px; color:var(--dsw-alias-label-secondary); line-height:1.5; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; margin:0; }
      .dsh-hub-badges { display:flex; flex-wrap:wrap; gap:6px; }
      .dsh-hub-badge { font-size:11px; padding:1px 6px; border-radius:999px; border:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
      .dsh-hub-source-badge { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); cursor:help; margin-left:6px; }
      .dsh-hub-badge[data-native="true"] { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
      .dsh-hub-card-actions { margin-top:auto; display:flex; justify-content:space-between; align-items:center; gap:8px; }
      .dsh-hub-btn { border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); border-radius:8px; padding:6px 12px; font-size:13px; cursor:pointer; }
      .dsh-hub-btn:hover { border-color:var(--dsw-alias-border-l2); }
      .dsh-hub-btn:disabled { opacity:.5; cursor:not-allowed; }
      .dsh-hub-icon-btn { border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); border-radius:8px; width:30px; height:30px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; padding:0; }
      .dsh-hub-icon-btn:hover { border-color:var(--dsw-alias-border-l2); }
      .dsh-hub-detail { display:flex; flex-direction:column; gap:14px; }
      .dsh-hub-detail-head { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
      .dsh-hub-detail-title { font-size:16px; font-weight:600; margin:0; }
      .dsh-hub-detail-config { margin-left:auto; padding:8px 16px; font-size:14px; font-weight:600; }
      .dsh-hub-card-config { padding:8px 16px; font-size:13px; font-weight:600; }
      .dsh-hub-form { display:flex; flex-direction:column; }
      .dsh-hub-row { display:flex; flex-direction:column; gap:5px; padding:10px 0; border-bottom:1px solid var(--dsw-alias-border-l1); }
      .dsh-hub-row:last-child { border-bottom:0; }
      .dsh-hub-row-head { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
      .dsh-hub-fieldname { font-size:13px; font-weight:600; }
      .dsh-hub-hintline { font-size:12px; color:var(--dsw-alias-label-secondary); line-height:1.5; margin:0; }
      .dsh-hub-row-error { font-size:12px; color:var(--dsw-alias-state-error-primary); margin:0; }
      .dsh-hub-arr { display:flex; flex-direction:column; gap:6px; }
      .dsh-hub-arr-row { display:flex; gap:6px; align-items:center; }
      .dsh-hub-mini { border:0; background:transparent; color:var(--dsw-alias-state-error-primary); font-size:12px; cursor:pointer; padding:2px 4px; }
      .dsh-hub-group { border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:6px 10px; }
      .dsh-hub-group-title { font-size:12px; color:var(--dsw-alias-label-secondary); margin:2px 0 4px; }
      .dsh-hub-switch { display:inline-flex; align-items:center; gap:8px; font-size:13px; }
      .dsh-hub-section { display:flex; flex-direction:column; gap:10px; padding:14px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); }
      .dsh-hub-section-title { margin:0; font-size:14px; font-weight:600; }
      .dsh-hub-group-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:6px 0; border-bottom:1px solid var(--dsw-alias-border-l1); }
      .dsh-hub-group-row:last-of-type { border-bottom:0; }
      .dsh-hub-group-name { font-size:13px; font-weight:600; min-width:80px; }
      .dsh-hub-group-actions { display:flex; gap:6px; flex-wrap:wrap; }
      .dsh-hub-pager { display:flex; align-items:center; justify-content:center; gap:12px; font-size:12px; color:var(--dsw-alias-label-secondary); }
      .dsh-hub-doc { max-height:60vh; overflow:auto; padding:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.7; white-space:pre-wrap; word-break:break-word; }
      .dsh-hub-doc-list { display:flex; flex-direction:column; gap:10px; }
      .dsh-hub-doc-card { display:flex; flex-direction:column; gap:4px; text-align:left; padding:14px 16px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-bg-layer-1); cursor:pointer; }
      .dsh-hub-doc-card:hover { border-color:var(--dsw-alias-brand-primary); }
      .dsh-hub-doc-card-title { font-size:14px; font-weight:600; color:var(--dsw-alias-label-primary); }
      .dsh-hub-doc-card-hint { font-size:12px; color:var(--dsw-alias-label-secondary); line-height:1.5; }
      .dsh-hub-md { display:flex; flex-direction:column; gap:10px; }
      .dsh-hub-md > * { margin:0; }
      .dsh-hub-md h1, .dsh-hub-md h2, .dsh-hub-md h3 { font-weight:600; line-height:1.4; }
      .dsh-hub-md h1 { font-size:20px; }
      .dsh-hub-md h2 { font-size:17px; border-bottom:1px solid var(--dsw-alias-border-l1); padding-bottom:6px; }
      .dsh-hub-md h3 { font-size:15px; }
      .dsh-hub-md p { color:var(--dsw-alias-label-primary); }
      .dsh-hub-md ul, .dsh-hub-md ol { padding-left:22px; }
      .dsh-hub-md li { margin:3px 0; }
      .dsh-hub-md code { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-size:12px; background:var(--dsw-alias-bg-layer-2); padding:1px 5px; border-radius:4px; }
      .dsh-hub-md pre { background:var(--dsw-alias-bg-layer-2); border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:12px; overflow:auto; }
      .dsh-hub-md pre code { background:transparent; padding:0; }
      .dsh-hub-md blockquote { border-left:3px solid var(--dsw-alias-brand-primary); padding:4px 12px; color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-layer-2); border-radius:0 6px 6px 0; }
      .dsh-hub-md a { color:var(--dsw-alias-brand-primary); }
      .dsh-hub-md img { max-width:100%; border-radius:6px; }
      .dsh-hub-md hr { border:0; border-top:1px solid var(--dsw-alias-border-l1); }
      .dsh-hub-md strong { font-weight:600; }
      .dsh-hub-card-title-row { display:flex; align-items:center; gap:6px; min-width:0; }
      .dsh-hub-item-icon { flex-shrink:0; color:var(--dsw-alias-label-secondary); }
      .dsh-hub-plugin-icon { width:20px; height:20px; flex-shrink:0; border-radius:4px; object-fit:contain; }
      .dsh-hub-card[data-pinned="true"] { border-color:var(--dsw-alias-brand-primary); }
      .dsh-hub-badge[data-pin="true"] { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
      .dsh-hub-group-head { grid-column:1 / -1; display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
      .dsh-hub-group-head.dsh-hub-collapse { cursor:pointer; }
      .dsh-hub-section-note { grid-column:1 / -1; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.5; margin:0; }
      .dsh-hub-toggle-row { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid var(--dsw-alias-border-l1); }
      .dsh-hub-toggle-row:last-child { border-bottom:0; }
      .dsh-hub-mini-btn { border:0; background:var(--dsw-alias-brand-primary); color:var(--dsw-alias-bg-base); border-radius:6px; padding:3px 9px; font-size:12px; cursor:pointer; }
      .dsh-hub-mini-btn[data-active="false"] { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); border:1px solid var(--dsw-alias-border-l1); }
      .dsh-hub-mini-btn:disabled { opacity:.5; cursor:not-allowed; }
    `

    const FALLBACK_SNAPSHOT = { status: 'unavailable', value: undefined, base: undefined, user: undefined, revision: undefined, writable: false }
    const FALLBACK_DESCRIBE = { status: 'idle', view: undefined, error: null }

    /** Translate through the locale service; re-renders when the locale changes. */
    function useT(ctx) {
      const [, bump] = React.useState(0)
      React.useEffect(() => ctx.locale.subscribe(() => bump((value) => value + 1)), [ctx])
      return (key) => ctx.locale.bind(NS)(key)
    }

    /** Follow one ConfigForm snapshot. */
    function useFormSnapshot(form) {
      const [snap, setSnap] = React.useState(() => (form ? form.getSnapshot() : FALLBACK_SNAPSHOT))
      React.useEffect(() => {
        if (!form) return undefined
        setSnap(form.getSnapshot())
        return form.subscribe(() => setSnap(form.getSnapshot()))
      }, [form])
      return snap
    }

    /**
     * Optimistic overlay over a ConfigForm snapshot. Writes update the UI
     * synchronously and commit in the background; on failure the field is
      * rolled back and reported through `failed`. This removes the
     * "slow / no response" feeling caused by waiting for the snapshot to
     * round-trip through profile persistence on every toggle.
     *
     * Returns { value, failed, write }, where `value` is the merged prefs
     * object and `write(field, next)` is the optimistic setter.
     */
    function useOptimisticPrefs(form, baseValue) {
      const [overlay, setOverlay] = React.useState({})
      const [failed, setFailed] = React.useState({})
      const pending = React.useRef({})
      const write = React.useCallback((field, next) => {
        if (!form) return
        pending.current[field] = (pending.current[field] || 0) + 1
        const ticket = pending.current[field]
        setOverlay((prev) => ({ ...prev, [field]: next }))
        setFailed((prev) => (prev[field] ? { ...prev, [field]: false } : prev))
        Promise.resolve()
          .then(() => form.set(field, next))
          .then(() => {
            // Clear the overlay for this field only if no newer write superseded it.
            if (pending.current[field] === ticket) {
              setOverlay((prev) => {
                const copy = { ...prev }
                delete copy[field]
                return copy
              })
              setFailed((prev) => {
                if (!prev[field]) return prev
                const copy = { ...prev }
                delete copy[field]
                return copy
              })
            }
          })
          .catch(() => {
            if (pending.current[field] === ticket) {
              setOverlay((prev) => {
                const copy = { ...prev }
                delete copy[field]
                return copy
              })
              setFailed((prev) => ({ ...prev, [field]: true }))
            }
          })
      }, [form])
      const value = React.useMemo(() => ({ ...(baseValue || {}), ...overlay }), [baseValue, overlay])
      return { value, failed, write }
    }

    /** Follow the shared settings-describe mirror. */
    function useDescribe(face) {
      const [snap, setSnap] = React.useState(() => (face ? face.getSnapshot() : FALLBACK_DESCRIBE))
      React.useEffect(() => {
        if (!face) return undefined
        try { face.ensure() } catch { /* read errors surface through the snapshot */ }
        setSnap(face.getSnapshot())
        return face.subscribe(() => setSnap(face.getSnapshot()))
      }, [face])
      return snap
    }

    /** Small in-memory registry backing the settingsHub service. */
    function createRegistry() {
      const entries = new Map()
      const listeners = new Set()
      const emit = () => { for (const listener of [...listeners]) listener() }
      const api = {
        register(entry) {
          if (entry === null || typeof entry !== 'object' || typeof entry.id !== 'string' || entry.id === '') {
            throw new Error('settingsHub.register: an entry with a non-empty string id is required')
          }
          entries.set(entry.id, entry)
          emit()
          return () => {
            if (entries.get(entry.id) === entry) { entries.delete(entry.id); emit() }
          }
        },
        list() { return [...entries.values()] },
        subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener) } },
      }
      return { api, count: () => entries.size }
    }

    function metaText(ctx, text) {
      return resolveText(ctx, text)
    }

    function stable(value) {
      try { return JSON.stringify(value) } catch { return String(value) }
    }

    function namespaceTitle(ns) {
      return ns
    }

    /**
     * Normalize a plugin/module name to a comparable key so a Config namespace
     * can be matched against a plugin-inventory entry's moduleName / entryId.
     * Strips scope, common dsh-/cordis- prefixes, the include:/ns:/reg:
     * qualifiers, and the -bundle suffix.
     */
    function normalizeName(value) {
      if (typeof value !== 'string') return ''
      let name = value.trim().toLowerCase()
      const slash = name.lastIndexOf('/')
      if (slash >= 0) name = name.slice(slash + 1)
      name = name.replace(/^(?:include|ns|reg):/, '')
      name = name.replace(/^@[^/]+\//, '')
      name = name.replace(/^(?:dsh|cordis)[-_]?(?:host|client|ui|api)?[-_]?/g, '')
      name = name.replace(/^cordis[-_]plugin[-_]?/g, '')
      name = name.replace(/-bundle$/, '')
      return name
    }

    /** Resolve a LocalizedText to a string using the active locale. */
    function resolveText(ctx, text) {
      if (text === null || text === undefined) return undefined
      if (typeof text === 'function') {
        try { return resolveText(ctx, text()) } catch { return undefined }
      }
      if (typeof text === 'string') return text
      if (typeof ctx.locale.resolveText === 'function') {
        try {
          const value = ctx.locale.resolveText(text)
          return typeof value === 'string' && value ? value : undefined
        } catch { /* fall through to manual lookup */ }
      }
      if (typeof text === 'object') {
        for (const value of Object.values(text)) if (typeof value === 'string' && value) return value
      }
      return undefined
    }

    /**
     * Build a lookup from normalized plugin name -> display metadata
     * ({ title, description, icon }) out of a pluginInventory snapshot.
     */
    function buildPluginMetaIndex(ctx, snapshot) {
      const index = new Map()
      if (!snapshot || typeof snapshot !== 'object') return index
      const add = (row) => {
        if (!row || !row.meta) return
        const title = resolveText(ctx, row.meta.title)
        const description = resolveText(ctx, row.meta.description)
        const icon = typeof row.meta.icon === 'string' && row.meta.icon ? row.meta.icon : undefined
        if (!title && !description && !icon) return
        const meta = { title, description, icon }
        for (const candidate of [row.moduleName, row.entryId]) {
          const key = normalizeName(candidate)
          if (key && !index.has(key)) index.set(key, meta)
        }
      }
      const entries = Array.isArray(snapshot.entries) ? snapshot.entries : []
      for (const row of entries) add(row)
      const presets = Array.isArray(snapshot.agentPresets) ? snapshot.agentPresets : []
      for (const preset of presets) {
        const rows = Array.isArray(preset && preset.rows) ? preset.rows : []
        for (const row of rows) add(row)
      }
      return index
    }

    /**
     * Build a lookup from normalized bundle/row name -> display metadata out of
     * a pluginManager.listBundles() snapshot. Bundle meta and package description
     * are the same source DSH's own plugin page shows; rows[].meta covers bundles
     * whose patch declares rows under a different module name. This is merged
     * with the pluginInventory index so metadata shows even when the inventory
     * row is absent or carries no meta (e.g. a disabled but installed bundle).
     */
    function buildBundleMetaIndex(ctx, snapshot) {
      const index = new Map()
      const list = Array.isArray(snapshot) ? snapshot : (snapshot && Array.isArray(snapshot.value) ? snapshot.value : [])
      const add = (meta, candidates, fallbackDescription) => {
        const title = meta && resolveText(ctx, meta.title)
        const description = (meta && resolveText(ctx, meta.description)) || (typeof fallbackDescription === 'string' && fallbackDescription) || undefined
        const icon = meta && typeof meta.icon === 'string' && meta.icon ? meta.icon : undefined
        if (!title && !description && !icon) return
        const value = { title, description, icon }
        for (const candidate of candidates) {
          const key = normalizeName(candidate)
          if (key && !index.has(key)) index.set(key, value)
        }
      }
      for (const bundle of list) {
        if (!bundle) continue
        const candidates = [bundle.name]
        const rows = Array.isArray(bundle.rows) ? bundle.rows : []
        for (const row of rows) {
          if (!row) continue
          candidates.push(row.moduleName, row.entryId)
        }
        add(bundle.meta, candidates, bundle.description)
        for (const row of rows) if (row && row.meta) add(row.meta, [row.moduleName, row.entryId])
      }
      return index
    }

    /** Merge several normalized-name -> metadata maps; earlier maps win on conflict. */
    function mergeMetaIndexes(...indexes) {
      const merged = new Map()
      for (const index of indexes) {
        if (!index) continue
        for (const [key, value] of index) if (!merged.has(key)) merged.set(key, value)
      }
      return merged
    }

    /**
     * Build a lookup from normalized bundle/row name -> version string out of a
     * pluginManager.listBundles() snapshot. DSH only carries versions on bundles,
     * so a plugin without a bundle patch simply has no entry here.
     */
    function buildVersionIndex(ctx, snapshot) {
      const index = new Map()
      const list = Array.isArray(snapshot) ? snapshot : (snapshot && Array.isArray(snapshot.value) ? snapshot.value : [])
      for (const bundle of list) {
        if (!bundle || typeof bundle.version !== 'string' || !bundle.version) continue
        const candidates = [bundle.name]
        const rows = Array.isArray(bundle.rows) ? bundle.rows : []
        for (const row of rows) {
          if (!row) continue
          candidates.push(row.moduleName, row.entryId)
        }
        for (const candidate of candidates) {
          const key = normalizeName(candidate)
          if (key && !index.has(key)) index.set(key, bundle.version)
        }
      }
      return index
    }

    /**
     * Look a hub row up in a normalized-name index. Exact match first; then a
     * conservative bidirectional contains match (both keys >= 4 chars) so a
     * namespace like `llm-huawei-codearts` resolves to a bundle named
     * `dsh-huawei-codearts` without colliding with short/ambiguous names.
     */
    function lookupIndex(index, row) {
      if (!index || index.size === 0) return undefined
      const keys = []
      for (const candidate of [row.ns, row.id, row.key]) {
        const raw = typeof candidate === 'string' ? candidate : ''
        const key = normalizeName(raw)
        if (key) keys.push(key)
      }
      for (const key of keys) if (index.has(key)) return index.get(key)
      for (const key of keys) {
        if (key.length < 4) continue
        for (const [indexed, value] of index) {
          if (indexed.length >= 4 && (indexed.includes(key) || key.includes(indexed))) return value
        }
      }
      return undefined
    }

    /** Find display metadata for one hub row: try its own ns/id, then base names. */
    function lookupPluginMeta(index, row) {
      return lookupIndex(index, row)
    }

    /** Find a DSH bundle version for one hub row. */
    function lookupVersion(index, row) {
      return lookupIndex(index, row)
    }

    /**
     * Map normalized name -> real bundle package name, so a detail view can ask
     * pluginManager.readBundleDetail(bundleName, language) for the full Markdown.
     */
    function buildBundleNameIndex(ctx, snapshot) {
      const index = new Map()
      const list = Array.isArray(snapshot) ? snapshot : (snapshot && Array.isArray(snapshot.value) ? snapshot.value : [])
      for (const bundle of list) {
        if (!bundle || typeof bundle.name !== 'string') continue
        const candidates = [bundle.name]
        const rows = Array.isArray(bundle.rows) ? bundle.rows : []
        for (const row of rows) if (row) candidates.push(row.moduleName, row.entryId)
        for (const candidate of candidates) {
          const key = normalizeName(candidate)
          if (key && !index.has(key)) index.set(key, bundle.name)
        }
      }
      return index
    }

    /** Find the real bundle package name for a hub row. */
    function lookupBundleName(index, row) {
      return lookupIndex(index, row)
    }

    function defaultValueFor(node) {
      if (!node) return ''
      switch (node.type) {
        case 'string': return ''
        case 'number': case 'natural': case 'percent': return typeof node.meta?.default === 'number' ? node.meta.default : 0
        case 'boolean': return typeof node.meta?.default === 'boolean' ? node.meta.default : false
        case 'const': return node.value
        default: return null
      }
    }

    function isScalar(node) {
      if (!node) return false
      return ['string', 'number', 'natural', 'percent', 'boolean', 'const', 'date', 'regExp', 'bitset'].includes(node.type)
    }

    function constOptions(node) {
      if (!node || node.type !== 'union' || !Array.isArray(node.list)) return undefined
      const options = []
      for (const item of node.list) {
        if (!item || item.type !== 'const') return undefined
        options.push(item.value)
      }
      return options
    }

    function GearIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, 'aria-hidden': true },
        h('circle', { cx: 12, cy: 12, r: 3 }),
        h('path', { d: 'M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.63 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.63a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.37 9c.12.4.5.7.91.7H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.3Z' }),
      )
    }

    /** Small 16px SVG glyphs — no emoji, theme-token stroke, no per-card images. */
    function Icon({ name, size = 16, active }) {
      const color = active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)'
      const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: 'dsh-hub-item-icon' }
      switch (name) {
        case 'pin':
          return h('svg', common,
            h('path', { d: 'M12 17v5' }),
            h('path', { d: 'M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z' }))
        case 'archive':
          return h('svg', common,
            h('rect', { x: 3, y: 4, width: 18, height: 4, rx: 1 }),
            h('path', { d: 'M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8' }),
            h('path', { d: 'M10 12h4' }))
        case 'link':
          return h('svg', common,
            h('path', { d: 'M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1' }),
            h('path', { d: 'M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1' }))
        case 'plugin':
          return h('svg', common,
            h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 2 }),
            h('path', { d: 'M9 9h6v6H9z' }))
        case 'chevron':
          return h('svg', common, h('path', { d: 'M6 9l6 6 6-6' }))
        case 'drag':
          return h('svg', common,
            h('circle', { cx: 9, cy: 6, r: 1.4, fill: color, stroke: 'none' }),
            h('circle', { cx: 15, cy: 6, r: 1.4, fill: color, stroke: 'none' }),
            h('circle', { cx: 9, cy: 12, r: 1.4, fill: color, stroke: 'none' }),
            h('circle', { cx: 15, cy: 12, r: 1.4, fill: color, stroke: 'none' }),
            h('circle', { cx: 9, cy: 18, r: 1.4, fill: color, stroke: 'none' }),
            h('circle', { cx: 15, cy: 18, r: 1.4, fill: color, stroke: 'none' }))
        default:
          return null
      }
    }

    /** One settings entry rendered in the detail page. */
    function FieldRow({ ctx, t, schemaService, form, node, value, path, depth, overridden, showSource }) {
      const [error, setError] = React.useState(null)
      // Optimistic display for controlled widgets (select/checkbox): show the
      // picked value immediately instead of waiting for the snapshot round-trip.
      const [local, setLocal] = React.useState(null)
      const commitTicket = React.useRef(0)
      const shown = local ? local.value : value

      const commit = (next) => {
        const schemaError = schemaService ? schemaService.validate(node, next) : undefined
        if (schemaError !== undefined) { setError(t('invalidValue').replace('{msg}', schemaError)); return }
        setError(null)
        const ticket = ++commitTicket.current
        setLocal({ value: next, ticket })
        Promise.resolve(form.mutate([{ op: 'set', path, value: next }])).then(
          (ok) => {
            if (commitTicket.current !== ticket) return
            setLocal(null)
            if (!ok) setError(t('saveFailed'))
          },
          () => {
            if (commitTicket.current !== ticket) return
            setLocal(null); setError(t('saveFailed'))
          },
        )
      }

      const hint = metaText(ctx, node?.meta?.description)
      const label = path[path.length - 1]
      const control = renderControl()

      return h('div', { className: 'dsh-hub-row' },
        h('div', { className: 'dsh-hub-row-head' },
          h('span', { className: 'dsh-hub-fieldname' }, label),
          showSource && overridden ? h('span', { className: 'dsh-hub-badge dsh-hub-source-badge', title: t('valueSourceHint') }, t('valueOverridden')) : null,
          node?.meta?.role === 'secret' ? h('span', { className: 'dsh-hub-badge' }, value === undefined ? t('secretEmpty') : t('secretSet')) : null,
          node?.meta?.role === 'secret' && value !== undefined ? h('button', { className: 'dsh-hub-mini', type: 'button', onClick: () => commit(undefined) }, t('clear')) : null,
        ),
        hint ? h('p', { className: 'dsh-hub-hintline' }, hint) : null,
        control,
        error ? h('p', { className: 'dsh-hub-row-error', role: 'alert' }, error) : null,
      )

      function renderControl() {
        const disabled = node?.meta?.disabled === true
        const options = constOptions(node)
        if (options !== undefined) {
          return h('select', {
            className: 'dsh-hub-select', value: stable(shown), disabled,
            onChange: (event) => {
              const picked = options.find((option) => stable(option) === event.target.value)
              commit(picked)
            },
          }, options.map((option, index) => h('option', { key: index, value: stable(option) }, String(option))))
        }
        switch (node?.type) {
          case 'boolean':
            return h('label', { className: 'dsh-hub-switch' },
              h('input', { type: 'checkbox', checked: shown === true, disabled, onChange: (event) => commit(event.target.checked) }),
              h('span', null, shown === true ? '✓' : '—'),
            )
          case 'number':
          case 'natural':
          case 'percent':
            return h('input', {
              className: 'dsh-hub-input', type: 'number', disabled,
              min: typeof node.meta?.min === 'number' ? node.meta.min : undefined,
              max: typeof node.meta?.max === 'number' ? node.meta.max : undefined,
              step: typeof node.meta?.step === 'number' ? node.meta.step : 'any',
              defaultValue: typeof value === 'number' ? value : '',
              onBlur: (event) => {
                const parsed = Number(event.target.value)
                if (!Number.isFinite(parsed)) { event.target.value = typeof value === 'number' ? String(value) : ''; return }
                if (parsed !== value) commit(parsed)
              },
            })
          case 'string':
            return h('input', {
              className: 'dsh-hub-input dsh-hub-input-wide', type: node?.meta?.role === 'secret' ? 'password' : 'text', disabled,
              defaultValue: typeof value === 'string' ? value : '',
              placeholder: node?.meta?.role === 'secret' ? t('secretSet') : '',
              onBlur: (event) => {
                const next = event.target.value
                if (node?.meta?.role === 'secret' && next === '') return
                if (next !== value) commit(next)
              },
            })
          case 'const':
            return h('span', { className: 'dsh-hub-hintline' }, String(node.value))
          case 'array':
            return renderArray()
          case 'dict':
            return renderJson()
          case 'object':
            return renderObject()
          case 'union':
            return renderJson()
          default:
            return renderJson()
        }
      }

      function renderArray() {
        const items = Array.isArray(value) ? value : []
        const inner = node?.inner
        const kids = items.map((item, index) => h('div', { className: 'dsh-hub-arr-row', key: index },
          isScalar(inner)
            ? h(ScalarInput, {
              node: inner, value: item,
              onCommit: (next) => commit(items.map((entry, i) => (i === index ? next : entry))),
              className: 'dsh-hub-input dsh-hub-input-wide',
            })
            : h('span', { className: 'dsh-hub-hintline' }, stable(item)),
          h('button', { className: 'dsh-hub-mini', type: 'button', onClick: () => commit(items.filter((_, i) => i !== index)) }, t('remove')),
        ))
        kids.push(h('div', { key: '__add' },
          h('button', { className: 'dsh-hub-btn', type: 'button', onClick: () => commit([...items, defaultValueFor(inner)]) }, t('add')),
        ))
        return h('div', { className: 'dsh-hub-arr' }, ...kids)
      }

      function renderObject() {
        const dict = node?.dict || {}
        const fields = Object.keys(dict).filter((childKey) => dict[childKey]?.meta?.hidden !== true)
        if (fields.length === 0) return h('span', { className: 'dsh-hub-hintline' }, t('noFields'))
        return h('div', { className: 'dsh-hub-group' },
          fields.map((childKey) => h(FieldRow, {
            key: childKey,
            ctx, t, schemaService, form,
            node: dict[childKey],
            value: value === null || typeof value !== 'object' ? undefined : value[childKey],
            path: [...path, childKey],
            depth: depth + 1,
          })),
        )
      }

      function renderJson() {
        return h('div', null,
          h('textarea', {
            className: 'dsh-hub-textarea', disabled,
            defaultValue: typeof value === 'string' ? value : JSON.stringify(value === undefined ? null : value, null, 2),
            onBlur: (event) => {
              const text = event.target.value
              let parsed
              try { parsed = JSON.parse(text) } catch { setError(t('invalidJson')); return }
              commit(parsed)
            },
          }),
          h('p', { className: 'dsh-hub-hintline' }, t('jsonHint')),
        )
      }
    }

    function ScalarInput({ node, value, onCommit, className }) {
      if (!node) return null
      if (constOptions(node) !== undefined) {
        const options = constOptions(node)
        return h('select', {
          className, value: stable(value),
          onChange: (event) => onCommit(options.find((option) => stable(option) === event.target.value)),
        }, options.map((option, index) => h('option', { key: index, value: stable(option) }, String(option))))
      }
      if (node.type === 'boolean') {
        return h('input', { type: 'checkbox', checked: value === true, onChange: (event) => onCommit(event.target.checked) })
      }
      if (node.type === 'number' || node.type === 'natural' || node.type === 'percent') {
        return h('input', {
          className, type: 'number', defaultValue: typeof value === 'number' ? value : '',
          onBlur: (event) => { const parsed = Number(event.target.value); if (Number.isFinite(parsed)) onCommit(parsed) },
        })
      }
      return h('input', {
        className, type: 'text', defaultValue: typeof value === 'string' ? value : '',
        onBlur: (event) => { if (event.target.value !== value) onCommit(event.target.value) },
      })
    }

    /** Generic form for one settings namespace. */
    function NamespaceForm({ ctx, t, form, nsView, showSource }) {
      const schemaService = ctx.get('settingsSchema')
      const snap = useFormSnapshot(form)
      const [rootError, setRootError] = React.useState(null)

      let root
      try {
        root = schemaService ? schemaService.rehydrate(nsView.schema) : undefined
      } catch {
        root = undefined
        if (rootError === null) setTimeout(() => setRootError(t('schemaError')), 0)
      }

      const value = (snap && snap.value) || nsView.value || {}
      if (root === undefined) return h('p', { className: 'dsh-hub-error' }, t('schemaError'))
      const dict = root.type === 'object' ? (root.dict || {}) : {}
      const keys = Object.keys(dict).filter((key) => dict[key]?.meta?.hidden !== true)
      if (keys.length === 0) return h('p', { className: 'dsh-hub-note' }, t('noFields'))
      // A field present in the raw user layer is user-overridden; presence, not value, is the signal.
      const userLayer = nsView && nsView.user && typeof nsView.user === 'object' ? nsView.user : null
      return h('div', { className: 'dsh-hub-form' },
        keys.map((key) => h(FieldRow, {
          key, ctx, t, schemaService, form,
          node: dict[key],
          value: value === null || typeof value !== 'object' ? undefined : value[key],
          path: [key], depth: 0,
          overridden: !!(userLayer && Object.prototype.hasOwnProperty.call(userLayer, key)),
          showSource: showSource !== false,
        })),
      )
    }

    /** This plugin's own preference page: tabbed settings for layout, workflow and tools. */
    function PluginSettings({ ctx, t, prefs, prefsSnap, writable, onDone, writePref, saveFailed, archivedItems = [] }) {
      const archivedIds = Array.isArray(prefs.archived) ? prefs.archived : []
      const [groupDraft, setGroupDraft] = React.useState('')
      const [nativeDraft, setNativeDraft] = React.useState('')
      const [nativeVisibleCount, setNativeVisibleCount] = React.useState(null)
      const [tab, setTab] = React.useState('general')

      const groupOrder = Array.isArray(prefs.groupOrder) ? prefs.groupOrder : []
      const groups = groupOrder.filter((g) => g && g !== UNGROUPED)
      const nativeNamespaces = Array.isArray(prefs.nativeNamespaces) ? prefs.nativeNamespaces : []
      const includeNativePlugins = prefs.includeNativePlugins === true
      const navPosition = typeof prefs.navPosition === 'string' && NAV_POSITIONS.includes(prefs.navPosition) ? prefs.navPosition : 'default'
      const sortStrategy = typeof prefs.sortStrategy === 'string' && SORT_STRATEGIES.includes(prefs.sortStrategy) ? prefs.sortStrategy : 'buttons'

      // Namespace-list folding is display-only: it never touches persisted data.
      const nativeCollapse = prefs.nativeListCollapse !== false
      const nativeInitial = Number.isFinite(prefs.nativeListInitial) && prefs.nativeListInitial >= 1
        ? Math.floor(prefs.nativeListInitial) : 5
      const nativeStep = Number.isFinite(prefs.nativeListStep) && prefs.nativeListStep >= 1
        ? Math.floor(prefs.nativeListStep) : 5
      const nativeExpandAll = prefs.nativeListExpandAll === true
      const nativeCollapsed = nativeCollapse && nativeNamespaces.length > nativeInitial
      const nativeEffectiveVisible = nativeCollapsed
        ? Math.min(Math.max(nativeVisibleCount === null ? nativeInitial : nativeVisibleCount, nativeInitial), nativeNamespaces.length)
        : nativeNamespaces.length
      const nativeVisible = nativeNamespaces.slice(0, nativeEffectiveVisible)

      const tabs = [
        ['general', t('settingsTabGeneral')],
        ['other', t('settingsTabOther')],
        ['advanced', t('settingsTabAdvanced')],
      ]

      return h('div', { className: 'dsh-hub-detail' },
        h('div', { className: 'dsh-hub-detail-head' },
          h('button', { className: 'dsh-hub-btn', type: 'button', onClick: onDone }, '← ' + t('back')),
          h('h2', { className: 'dsh-hub-detail-title' }, t('settings')),
        ),
        h('p', { className: 'dsh-hub-intro' }, t('settingsHint')),
        prefsSnap && prefsSnap.status === 'unavailable' ? h('p', { className: 'dsh-hub-error' }, t('unavailable')) : null,
        prefsSnap && prefsSnap.status === 'ready' && !writable ? h('p', { className: 'dsh-hub-error' }, t('readOnly')) : null,
        saveFailed ? h('p', { className: 'dsh-hub-error', role: 'alert' }, t('saveFailedHint')) : null,

        h('div', { className: 'dsh-hub-tabs', role: 'tablist', 'aria-label': t('settings') },
          ...tabs.map(([id, label]) => h('button', {
            key: id, type: 'button', role: 'tab', className: 'dsh-hub-tab',
            'aria-selected': tab === id ? 'true' : 'false',
            'data-active': tab === id ? 'true' : undefined,
            onClick: () => setTab(id),
          }, label)),
        ),

        tab === 'general' ? h('div', { className: 'dsh-hub-tabpanel', role: 'tabpanel' },
          h('div', { className: 'dsh-hub-section' },
            h('h3', { className: 'dsh-hub-section-title' }, t('groupLabel')),
            h('p', { className: 'dsh-hub-hintline' }, t('groupNone')),
            ...groups.map((group) => h('div', { className: 'dsh-hub-group-row', key: group },
              h('span', { className: 'dsh-hub-group-name' }, group),
              h('div', { className: 'dsh-hub-group-actions' },
                h('button', {
                  className: 'dsh-hub-btn', type: 'button', disabled: !writable,
                  onClick: () => {
                    const name = window.prompt(t('groupNamePrompt'), group)
                    if (name === null || name.trim() === '' || name === group) return
                    const trimmed = name.trim()
                    if (groups.includes(trimmed)) { window.alert(t('groupExists')); return }
                    writePref('groupOrder', groupOrder.map((g) => (g === group ? trimmed : g)))
                    const assign = { ...(prefs.groupAssign || {}) }
                    for (const key of Object.keys(assign)) if (assign[key] === group) assign[key] = trimmed
                    writePref('groupAssign', assign)
                  },
                }, t('groupRename')),
                h('button', {
                  className: 'dsh-hub-btn', type: 'button', disabled: !writable,
                  onClick: () => {
                    const assign = { ...(prefs.groupAssign || {}) }
                    for (const key of Object.keys(assign)) if (assign[key] === group) delete assign[key]
                    writePref('groupAssign', assign)
                    writePref('groupOrder', groupOrder.filter((g) => g !== group))
                  },
                }, t('groupDelete')),
              ),
            )),
            h('div', { className: 'dsh-hub-arr-row' },
              h('input', {
                className: 'dsh-hub-input dsh-hub-input-wide', value: groupDraft, disabled: !writable,
                placeholder: t('groupNamePrompt'),
                onChange: (event) => setGroupDraft(event.target.value),
              }),
              h('button', {
                className: 'dsh-hub-btn', type: 'button', disabled: !writable || groupDraft.trim() === '',
                onClick: () => {
                  const trimmed = groupDraft.trim()
                  if (groups.includes(trimmed)) { window.alert(t('groupExists')); return }
                  writePref('groupOrder', [...groupOrder, trimmed])
                  setGroupDraft('')
                },
              }, t('groupAdd')),
            ),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('navPosition')),
              h('select', {
                className: 'dsh-hub-select', value: navPosition, disabled: !writable,
                onChange: (event) => writePref('navPosition', event.target.value),
              },
                h('option', { value: 'default' }, t('navDefault')),
                h('option', { value: 'top' }, t('navTop')),
                h('option', { value: 'bottom' }, t('navBottom')),
              ),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('navPositionHint')),
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.showMainSidebarEntry === true,
                onChange: (event) => writePref('showMainSidebarEntry', event.target.checked),
              }),
              h('span', null, t('mainSidebarEntry')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('mainSidebarEntryHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('sortStrategy')),
              h('select', {
                className: 'dsh-hub-select', value: sortStrategy, disabled: !writable,
                onChange: (event) => writePref('sortStrategy', event.target.value),
              },
                h('option', { value: 'buttons' }, t('sortButtons')),
                h('option', { value: 'drag' }, t('sortDrag')),
              ),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('sortStrategyHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.showUnintegrated !== false,
                onChange: (event) => writePref('showUnintegrated', event.target.checked),
              }),
              h('span', null, t('showUnintegrated')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('showUnintegratedHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.autoPinIntegrated !== false,
                onChange: (event) => writePref('autoPinIntegrated', event.target.checked),
              }),
              h('span', null, t('autoPinIntegrated')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('autoPinIntegratedHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('h3', { className: 'dsh-hub-section-title' }, t('cardDisplayGlobalSection')),
            h('p', { className: 'dsh-hub-hintline' }, t('cardDisplayGlobalHint')),
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.cardShowDescription !== false,
                onChange: (event) => writePref('cardShowDescription', event.target.checked),
              }),
              h('span', null, t('cardShowDescription')),
            ),
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.cardShowVersion !== false,
                onChange: (event) => writePref('cardShowVersion', event.target.checked),
              }),
              h('span', null, t('cardShowVersion')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('cardDisplayOverrideHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('cardIdPolicy')),
              h('select', {
                className: 'dsh-hub-select', disabled: !writable,
                value: prefs.cardIdPolicy || 'both',
                onChange: (event) => writePref('cardIdPolicy', event.target.value),
              },
                h('option', { value: 'both' }, t('cardIdBoth')),
                h('option', { value: 'nameOnly' }, t('cardIdNameOnly')),
                h('option', { value: 'idOnly' }, t('cardIdIdOnly')),
              ),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('cardIdPolicyHint')),
          ),
        ) : null,

        tab === 'other' ? h('div', { className: 'dsh-hub-tabpanel', role: 'tabpanel' },
          h('div', { className: 'dsh-hub-section' },
            h('h3', { className: 'dsh-hub-section-title' }, t('archive')),
            h('p', { className: 'dsh-hub-hintline' }, t('archiveHint')),
            ...archivedItems.map((item) => h('div', { className: 'dsh-hub-group-row', key: item.id },
              h('span', { className: 'dsh-hub-group-name' }, item.title),
              h('button', {
                className: 'dsh-hub-btn', type: 'button', disabled: !writable,
                onClick: () => writePref('archived', archivedIds.filter((id) => id !== item.id)),
              }, t('unarchive')),
            )),
            archivedItems.length === 0 ? h('p', { className: 'dsh-hub-hintline' }, t('archivedEmpty')) : null,
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.markdownRendering !== false,
                onChange: (event) => writePref('markdownRendering', event.target.checked),
              }),
              h('span', null, t('markdownRendering')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('markdownRenderingHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.showPluginMeta !== false,
                onChange: (event) => writePref('showPluginMeta', event.target.checked),
              }),
              h('span', null, t('showPluginMeta')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('showPluginMetaHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.showValueSource !== false,
                onChange: (event) => writePref('showValueSource', event.target.checked),
              }),
              h('span', null, t('showValueSource')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('showValueSourceHint')),
          ),
        ) : null,

        tab === 'advanced' ? h('div', { className: 'dsh-hub-tabpanel', role: 'tabpanel' },
          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: includeNativePlugins,
                onChange: (event) => writePref('includeNativePlugins', event.target.checked),
              }),
              h('span', null, t('includeNative')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('includeNativeHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('h3', { className: 'dsh-hub-section-title' }, t('nativeList')),
            h('p', { className: 'dsh-hub-hintline' }, t('nativeListHint')),
            ...nativeVisible.map((ns) => h('div', { className: 'dsh-hub-group-row', key: ns },
              h('span', { className: 'dsh-hub-group-name' }, ns),
              h('div', { className: 'dsh-hub-group-actions' },
                h('button', {
                  className: 'dsh-hub-btn', type: 'button', disabled: !writable,
                  onClick: () => writePref('nativeNamespaces', nativeNamespaces.filter((item) => item !== ns)),
                }, t('remove')),
              ),
            )),
            nativeCollapsed ? h('button', {
              className: 'dsh-hub-btn', type: 'button',
              onClick: () => setNativeVisibleCount(nativeExpandAll
                ? nativeNamespaces.length
                : Math.min(nativeEffectiveVisible + nativeStep, nativeNamespaces.length)),
            }, t('expandRemaining').replace('{n}', String(nativeNamespaces.length - nativeEffectiveVisible))) : null,
            nativeCollapsed && nativeEffectiveVisible > nativeInitial ? h('button', {
              className: 'dsh-hub-btn', type: 'button',
              onClick: () => setNativeVisibleCount(nativeInitial),
            }, t('collapseList')) : null,
            h('div', { className: 'dsh-hub-arr-row' },
              h('input', {
                className: 'dsh-hub-input dsh-hub-input-wide', value: nativeDraft, disabled: !writable,
                placeholder: t('nativeListPlaceholder'),
                onChange: (event) => setNativeDraft(event.target.value),
              }),
              h('button', {
                className: 'dsh-hub-btn', type: 'button', disabled: !writable || nativeDraft.trim() === '',
                onClick: () => {
                  const trimmed = nativeDraft.trim()
                  if (!nativeNamespaces.includes(trimmed)) writePref('nativeNamespaces', [...nativeNamespaces, trimmed])
                  setNativeDraft('')
                },
              }, t('add')),
            ),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('h3', { className: 'dsh-hub-section-title' }, t('nativeListCollapse')),
            h('p', { className: 'dsh-hub-hintline' }, t('nativeListCollapseHint')),
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: nativeCollapse,
                onChange: (event) => { writePref('nativeListCollapse', event.target.checked); setNativeVisibleCount(null) },
              }),
              h('span', null, t('nativeListCollapse')),
            ),
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('nativeListInitial')),
              h('input', {
                className: 'dsh-hub-input', type: 'number', min: 1, step: 1, disabled: !writable,
                value: nativeInitial,
                onChange: (event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  if (Number.isFinite(value) && value >= 1) { writePref('nativeListInitial', value); setNativeVisibleCount(null) }
                },
              }),
            ),
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('nativeListStep')),
              h('input', {
                className: 'dsh-hub-input', type: 'number', min: 1, step: 1, disabled: !writable,
                value: nativeStep,
                onChange: (event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  if (Number.isFinite(value) && value >= 1) writePref('nativeListStep', value)
                },
              }),
            ),
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: nativeExpandAll,
                onChange: (event) => writePref('nativeListExpandAll', event.target.checked),
              }),
              h('span', null, t('nativeListExpandAll')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('nativeListExpandAllHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.exposeToolInCreativeMode !== false,
                onChange: (event) => writePref('exposeToolInCreativeMode', event.target.checked),
              }),
              h('span', null, t('creativeTool')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('creativeToolHint')),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('h3', { className: 'dsh-hub-section-title' }, t('toolModesSection')),
            h('p', { className: 'dsh-hub-hintline' }, t('toolModesHint')),
            ...TOOL_PRESETS.map((preset) => {
              const allowed = Array.isArray(prefs.toolAllowedPresets)
                ? prefs.toolAllowedPresets : ['cordis']
              return h('label', { className: 'dsh-hub-switch', key: preset.id },
                h('input', {
                  type: 'checkbox', disabled: !writable || prefs.exposeToolInCreativeMode === false,
                  checked: allowed.includes(preset.id),
                  onChange: (event) => {
                    const next = event.target.checked
                      ? [...new Set([...allowed, preset.id])]
                      : allowed.filter((id) => id !== preset.id)
                    writePref('toolAllowedPresets', next)
                  },
                }),
                h('span', null, preset.name),
              )
            }),
          ),

          h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-switch' },
              h('input', {
                type: 'checkbox', disabled: !writable, checked: prefs.inspectCallHint === true,
                onChange: (event) => writePref('inspectCallHint', event.target.checked),
              }),
              h('span', null, t('inspectHint')),
            ),
            h('p', { className: 'dsh-hub-hintline' }, t('inspectHintHint')),
          ),
        ) : null,
      )
    }

    /**
     * One card's own settings page (not this plugin's global settings).
     * Every control here only changes how that card appears on this page;
     * nothing disables or uninstalls the underlying plugin.
     */
    function ItemSettings({ t, row, prefs, writable, groups, writeList, writePref, onDone, onEdit, hasHubMeta, detailDoc, markdownRendering }) {
      const id = row.id || row.ns || row.key
      const pluginId = row.ns || row.id || row.key
      const [editingText, setEditingText] = React.useState(false)
      const [introExpanded, setIntroExpanded] = React.useState(false)
      const pinned = Array.isArray(prefs.pinned) && prefs.pinned.includes(id)
      const archived = Array.isArray(prefs.archived) && prefs.archived.includes(id)
      const assign = prefs.groupAssign && typeof prefs.groupAssign === 'object' ? prefs.groupAssign : {}
      const currentGroup = assign[id] || UNGROUPED
      const showHubMeta = prefs.showHubMeta && typeof prefs.showHubMeta === 'object' ? prefs.showHubMeta : {}
      const hubMetaOn = showHubMeta[id] === true
      const descOverride = prefs.cardShowDescriptionOverride && typeof prefs.cardShowDescriptionOverride === 'object' ? prefs.cardShowDescriptionOverride : {}
      const versionOverride = prefs.cardShowVersionOverride && typeof prefs.cardShowVersionOverride === 'object' ? prefs.cardShowVersionOverride : {}
      const cardDescription = prefs.cardDescription && typeof prefs.cardDescription === 'object' ? prefs.cardDescription : {}
      const cardVersion = prefs.cardVersion && typeof prefs.cardVersion === 'object' ? prefs.cardVersion : {}
      const globalDesc = prefs.cardShowDescription !== false
      const globalVersion = prefs.cardShowVersion !== false
      const descOn = typeof descOverride[id] === 'boolean' ? descOverride[id] : globalDesc
      const versionOn = typeof versionOverride[id] === 'boolean' ? versionOverride[id] : globalVersion
      const setOverride = (field, value) => {
        const next = { ...(field === 'cardShowDescriptionOverride' ? descOverride : versionOverride) }
        if (value === null) delete next[id]
        else next[id] = value
        writePref(field, next)
      }
      const toggle = (field, enabled) => {
        const list = Array.isArray(prefs[field]) ? prefs[field] : []
        writeList(field, enabled ? [...new Set([...list, id])] : list.filter((item) => item !== id))
      }
      const hasManualText = typeof cardDescription[id] === 'string' && cardDescription[id].trim()
        || typeof cardVersion[id] === 'string' && cardVersion[id].trim()
      const restoreDefaults = () => {
        const nextDesc = { ...cardDescription }
        const nextVer = { ...cardVersion }
        delete nextDesc[id]
        delete nextVer[id]
        writePref('cardDescription', nextDesc)
        writePref('cardVersion', nextVer)
      }

      return h('div', { className: 'dsh-hub-detail' },
        h('div', { className: 'dsh-hub-detail-head' },
          h('button', { className: 'dsh-hub-btn', type: 'button', onClick: onDone }, '← ' + t('back')),
          h('h2', { className: 'dsh-hub-detail-title' }, t('itemSettings')),
          h('button', {
            className: 'dsh-hub-btn dsh-hub-detail-config', type: 'button', onClick: onEdit,
          }, t('config')),
        ),
        h('div', { className: 'dsh-hub-card', style: { cursor: 'default' } },
          h('div', { className: 'dsh-hub-card-title-row' },
            row.displayIcon
              ? h('img', { className: 'dsh-hub-plugin-icon', src: row.displayIcon, alt: '', 'aria-hidden': true })
              : h(Icon, { name: 'plugin' }),
            h('span', { className: 'dsh-hub-card-title' }, row.displayTitle || row.title),
            h('span', { className: 'dsh-hub-card-id' }, pluginId),
          ),
          h('div', { className: 'dsh-hub-badges' },
            h('span', { className: 'dsh-hub-badge' }, row.source === 'auto' ? t('sourceAuto') : t('sourcePlugin')),
            row.integrated ? h('span', { className: 'dsh-hub-badge' }, t('integrated')) : h('span', { className: 'dsh-hub-badge' }, t('notIntegrated')),
            row.native ? h('span', { className: 'dsh-hub-badge', 'data-native': 'true' }, t('sourceNative')) : null,
            row.metaTitle ? h('span', { className: 'dsh-hub-badge' }, t('showPluginMeta')) : null,
            row.showVersion !== false && row.displayVersion ? h('span', { className: 'dsh-hub-badge', 'data-version': 'true' }, 'v' + row.displayVersion) : null,
          ),
          row.showDesc !== false && row.displayDescription ? h('p', { className: 'dsh-hub-card-desc' }, row.displayDescription) : null,
        ),

        detailDoc.name && detailDoc.markdown
          ? h('div', { className: 'dsh-hub-section' },
            h('div', { className: 'dsh-hub-toggle-row' },
              h('div', null,
                h('div', { className: 'dsh-hub-fieldname' }, t('detailIntro')),
                h('p', { className: 'dsh-hub-hintline' }, t('detailIntroHint')),
              ),
              h('button', {
                className: 'dsh-hub-mini-btn', type: 'button',
                'data-active': introExpanded ? 'true' : 'false',
                onClick: () => setIntroExpanded(!introExpanded),
              }, introExpanded ? t('collapseFull') : t('expandFull')),
            ),
            h('div', {
              className: 'dsh-hub-doc-preview', 'data-expanded': introExpanded ? 'true' : 'false',
            }, markdownRendering === false ? detailDoc.markdown : renderMarkdown(detailDoc.markdown)),
          )
          : null,

        h('div', { className: 'dsh-hub-section' },
          h('div', { className: 'dsh-hub-toggle-row' },
            h('div', null,
              h('div', { className: 'dsh-hub-fieldname' },
                h(Icon, { name: 'pin', size: 14, active: pinned }), ' ', t('pinTop')),
              h('p', { className: 'dsh-hub-hintline' }, t('pinTopHint')),
            ),
            h('button', {
              className: 'dsh-hub-mini-btn', type: 'button', disabled: !writable,
              'data-active': pinned ? 'true' : 'false',
              onClick: () => toggle('pinned', !pinned),
            }, pinned ? t('unpinTop') : t('pinTop')),
          ),
          h('div', { className: 'dsh-hub-toggle-row' },
            h('div', null,
              h('div', { className: 'dsh-hub-fieldname' },
                h(Icon, { name: 'archive', size: 14, active: archived }), ' ', t('archive')),
              h('p', { className: 'dsh-hub-hintline' }, t('archiveHint')),
            ),
            h('button', {
              className: 'dsh-hub-mini-btn', type: 'button', disabled: !writable,
              'data-active': archived ? 'true' : 'false',
              onClick: () => toggle('archived', !archived),
            }, archived ? t('unarchive') : t('archive')),
          ),
          hasHubMeta ? h('div', { className: 'dsh-hub-toggle-row' },
            h('div', null,
              h('div', { className: 'dsh-hub-fieldname' }, t('showHubMeta')),
              h('p', { className: 'dsh-hub-hintline' }, t('showHubMetaHint')),
              h('p', { className: 'dsh-hub-hintline' }, t('hubMetaPriority')),
            ),
            h('button', {
              className: 'dsh-hub-mini-btn', type: 'button', disabled: !writable,
              'data-active': hubMetaOn ? 'true' : 'false',
              onClick: () => writePref('showHubMeta', { ...showHubMeta, [id]: !hubMetaOn }),
            }, hubMetaOn ? t('on') : t('off')),
          ) : null,
        ),

        h('div', { className: 'dsh-hub-section' },
          h('h3', { className: 'dsh-hub-section-title' }, t('cardDisplaySection')),
          h('p', { className: 'dsh-hub-hintline' }, t('cardDisplayHint')),
          h('label', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('cardShowDescription')),
            h('select', {
              className: 'dsh-hub-select', disabled: !writable,
              value: typeof descOverride[id] === 'boolean' ? (descOverride[id] ? 'on' : 'off') : 'default',
              onChange: (event) => setOverride('cardShowDescriptionOverride', event.target.value === 'default' ? null : event.target.value === 'on'),
            },
              h('option', { value: 'default' }, t('followGlobal') + '（' + (globalDesc ? t('on') : t('off')) + '）'),
              h('option', { value: 'on' }, t('on')),
              h('option', { value: 'off' }, t('off')),
            ),
          ),
          h('label', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('cardShowVersion')),
            h('select', {
              className: 'dsh-hub-select', disabled: !writable,
              value: typeof versionOverride[id] === 'boolean' ? (versionOverride[id] ? 'on' : 'off') : 'default',
              onChange: (event) => setOverride('cardShowVersionOverride', event.target.value === 'default' ? null : event.target.value === 'on'),
            },
              h('option', { value: 'default' }, t('followGlobal') + '（' + (globalVersion ? t('on') : t('off')) + '）'),
              h('option', { value: 'on' }, t('on')),
              h('option', { value: 'off' }, t('off')),
            ),
          ),
          h('div', { className: 'dsh-hub-toggle-row' },
            h('div', null,
              h('div', { className: 'dsh-hub-fieldname' }, t('editDisplayText')),
              h('p', { className: 'dsh-hub-hintline' }, t('editDisplayTextHint')),
            ),
            h('button', {
              className: 'dsh-hub-mini-btn', type: 'button', disabled: !writable,
              'data-active': editingText ? 'true' : 'false',
              onClick: () => setEditingText(!editingText),
            }, editingText ? t('collapseFull') : t('editDisplayText')),
          ),
          editingText ? h('div', { className: 'dsh-hub-section' },
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('cardDescription')),
              h('input', {
                className: 'dsh-hub-input dsh-hub-input-wide', type: 'text', disabled: !writable,
                value: typeof cardDescription[id] === 'string' ? cardDescription[id] : '',
                placeholder: t('cardDescriptionPlaceholder'),
                onChange: (event) => {
                  const next = { ...cardDescription }
                  if (event.target.value) next[id] = event.target.value
                  else delete next[id]
                  writePref('cardDescription', next)
                },
              }),
            ),
            h('label', { className: 'dsh-hub-field' },
              h('span', { className: 'dsh-hub-label' }, t('cardVersion')),
              h('input', {
                className: 'dsh-hub-input dsh-hub-input-wide', type: 'text', disabled: !writable,
                value: typeof cardVersion[id] === 'string' ? cardVersion[id] : '',
                placeholder: t('cardVersionPlaceholder'),
                onChange: (event) => {
                  const next = { ...cardVersion }
                  if (event.target.value) next[id] = event.target.value
                  else delete next[id]
                  writePref('cardVersion', next)
                },
              }),
            ),
            h('div', { className: 'dsh-hub-toggle-row' },
              h('div', null,
                h('div', { className: 'dsh-hub-fieldname' }, t('restoreDefault')),
                h('p', { className: 'dsh-hub-hintline' }, t('restoreDefaultHint')),
              ),
              h('button', {
                className: 'dsh-hub-mini-btn', type: 'button', disabled: !writable || !hasManualText,
                'data-active': 'false',
                onClick: restoreDefaults,
              }, t('restoreDefault')),
            ),
          ) : null,
        ),

        h('div', { className: 'dsh-hub-section' },
          h('label', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('groupAssignItem')),
            h('select', {
              className: 'dsh-hub-select', value: currentGroup, disabled: !writable,
              onChange: (event) => {
                const next = { ...assign }
                if (event.target.value === UNGROUPED) delete next[id]
                else next[id] = event.target.value
                writePref('groupAssign', next)
              },
            },
              h('option', { value: UNGROUPED }, t('ungrouped')),
              ...groups.map((group) => h('option', { key: group, value: group }, group)),
            ),
          ),
        ),

      )
    }

    /** Inline Markdown: links, `code`, **bold**; everything else stays plain text. */
    function mdInline(text) {
      const parts = String(text).split(/(\[[^\]]+\]\(\s*https?:\/\/[^)\s]+\s*\)|\*\*[^*]+\*\*|`[^`]+`)/g)
      return parts.map((part, index) => {
        const link = /^\[([^\]]+)\]\(\s*(https?:\/\/[^)\s]+)\s*\)$/.exec(part)
        if (link) return h('a', { key: index, href: link[2], target: '_blank', rel: 'noreferrer' }, link[1])
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return h('strong', { key: index }, part.slice(2, -2))
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return h('code', { key: index }, part.slice(1, -1))
        }
        return part
      })
    }

    /**
     * Minimal, dependency-free Markdown renderer for plugin intro pages.
     * Handles headings, bullet/numbered lists, fenced code, blockquotes,
     * horizontal rules, images, and inline links/code/bold. Unknown syntax is
     * shown as plain text, so a plugin's own Markdown page still reads well.
     */
    function renderMarkdown(markdown) {
      const blocks = []
      let list = null
      let fence = null
      const flushList = () => {
        if (!list) return
        const { ordered, items } = list
        const tag = ordered ? 'ol' : 'ul'
        blocks.push(h(tag, { key: 'l' + blocks.length }, items.map((item, i) => h('li', { key: i }, mdInline(item)))))
        list = null
      }
      const flushFence = () => {
        if (fence === null) return
        blocks.push(h('pre', { key: 'c' + blocks.length }, h('code', null, fence.join('\n'))))
        fence = null
      }
      for (const raw of String(markdown).split('\n')) {
        const line = raw.replace(/\s+$/, '')
        const trimmed = line.trim()
        if (fence !== null) {
          if (/^```/.test(trimmed)) flushFence()
          else fence.push(line)
          continue
        }
        if (/^```/.test(trimmed)) { flushList(); fence = []; continue }
        if (trimmed === '') { flushList(); continue }
        if (/^(---+|\*\*\*+|___+)$/.test(trimmed)) { flushList(); blocks.push(h('hr', { key: 'r' + blocks.length })); continue }
        const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed)
        if (heading) {
          flushList()
          const level = Math.min(heading[1].length, 3)
          blocks.push(h('h' + level, { key: 'h' + blocks.length }, mdInline(heading[2])))
          continue
        }
        const image = /^!\[([^\]]*)\]\(\s*(https?:\/\/[^)\s]+)\s*\)$/.exec(trimmed)
        if (image) { flushList(); blocks.push(h('img', { key: 'i' + blocks.length, src: image[2], alt: image[1] })); continue }
        const quote = /^>\s?(.*)$/.exec(trimmed)
        if (quote) { flushList(); blocks.push(h('blockquote', { key: 'q' + blocks.length }, mdInline(quote[1]))); continue }
        const bullet = /^[-*]\s+(.*)$/.exec(trimmed)
        const numbered = /^\d+\.\s+(.*)$/.exec(trimmed)
        if (bullet || numbered) {
          const ordered = Boolean(numbered)
          if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] } }
          list.items.push((bullet || numbered)[1])
          continue
        }
        flushList()
        blocks.push(h('p', { key: 'p' + blocks.length }, mdInline(line)))
      }
      flushList()
      flushFence()
      return h('div', { className: 'dsh-hub-md' }, ...blocks)
    }

    /** Developer-guide viewer: a two-card list plus per-document detail. */
    function DocViewer({ t, docState, view, setView, markdownRendering, onClose }) {
      const DOCS = [
        { id: 'human', title: t('docHumanTitle'), hint: t('docHumanHint') },
        { id: 'agent', title: t('docAgentTitle'), hint: t('docAgentHint') },
      ]
      const current = DOCS.find((d) => d.id === view)
      const body = current && docState.docs && docState.docs[view]
      return h('div', { className: 'dsh-hub-detail' },
        h('div', { className: 'dsh-hub-detail-head' },
          h('button', {
            className: 'dsh-hub-btn', type: 'button',
            onClick: () => (view === 'list' ? onClose() : setView('list')),
          }, '← ' + (view === 'list' ? t('back') : t('docBackToList'))),
          h('h2', { className: 'dsh-hub-detail-title' },
            view === 'list' ? t('docTitle') : (current ? current.title : t('docTitle'))),
        ),
        docState.loading ? h('p', { className: 'dsh-hub-note' }, t('docLoading')) : null,
        docState.error ? h('p', { className: 'dsh-hub-error' }, t('docFailed')) : null,
        view === 'list'
          ? h('div', { className: 'dsh-hub-doc-list' },
            DOCS.map((d) => h('button', {
              key: d.id, className: 'dsh-hub-doc-card', type: 'button',
              onClick: () => setView(d.id),
            },
              h('span', { className: 'dsh-hub-doc-card-title' }, d.title),
              h('span', { className: 'dsh-hub-doc-card-hint' }, d.hint),
            )),
          )
          : (body
            ? h('div', { className: 'dsh-hub-doc' },
              markdownRendering === false ? body : renderMarkdown(body))
            : h('p', { className: 'dsh-hub-note' }, t('docFailed'))),
      )
    }

    /** Draw the section for one client instance. */
    function createSection(ctx, configForms, selfForm, registry) {
      const describeFace = configForms && typeof configForms.describe === 'function' ? configForms.describe() : undefined
      const formCache = new Map()
      const getForm = (ns) => {
        if (!configForms || typeof configForms.get !== 'function') return undefined
        if (!formCache.has(ns)) formCache.set(ns, configForms.get(ns))
        return formCache.get(ns)
      }

      return function SettingsHubSection() {
        const t = useT(ctx)
        const prefsSnap = useFormSnapshot(selfForm)
        const optimistic = useOptimisticPrefs(selfForm, prefsSnap && prefsSnap.value)
        const saveFailed = Object.values(optimistic.failed).some(Boolean)
        const describeSnap = useDescribe(describeFace)
        const [selectedNs, setSelectedNs] = React.useState(null)
        const [selectedEntry, setSelectedEntry] = React.useState(null)
        const [itemSettings, setItemSettings] = React.useState(null)
        const [showArchived, setShowArchived] = React.useState(false)
        const [showSettings, setShowSettings] = React.useState(false)
        const [docState, setDocState] = React.useState({ loading: false, docs: BUNDLED_DOCS, error: null })
        const [docView, setDocView] = React.useState('list')
        const [showDoc, setShowDoc] = React.useState(false)
        const [recent, setRecent] = React.useState({})
        const [tick, setTick] = React.useState(0)
        const [page, setPage] = React.useState(1)
        const [search, setSearch] = React.useState('')
        const [dragKey, setDragKey] = React.useState(null)
        const [sorting, setSorting] = React.useState(false)
        const [pluginMetaIndex, setPluginMetaIndex] = React.useState(null)
        const [bundleMetaIndex, setBundleMetaIndex] = React.useState(null)
        const [versionIndex, setVersionIndex] = React.useState(null)
        const [bundleNameIndex, setBundleNameIndex] = React.useState(null)
        const [detailDoc, setDetailDoc] = React.useState({ name: null, markdown: null })
        React.useEffect(() => registry.api.subscribe(() => setTick((value) => value + 1)), [registry])

        // Read the Host plugin inventory / bundle versions for display metadata.
        // Best-effort enrichment: any lasting failure leaves the technical-id
        // fallback. `ctx.remote` is a lazily mounted proxy that can THROW on
        // access to a namespace that is not ready yet, so every access is wrapped
        // and retried a few times before giving up (empty Map). It is intentionally
        // NOT an inject dependency (see the module's inject note above).
        React.useEffect(() => {
          let active = true
          const timers = new Set()
          // Each loader retries independently until it succeeds or runs out of
          // attempts, so a late-mounting remote namespace still gets picked up.
          const load = (namespace, method, build, setValue, attempts) => {
            if (!active || attempts <= 0) { if (active) setValue(new Map()); return }
            let fn
            try {
              const remote = ctx.remote
              if (!remote) throw new Error('no remote')
              const ns = remote[namespace]
              if (!ns || typeof ns[method] !== 'function') throw new Error('namespace not ready')
              fn = ns[method].bind(ns)
            } catch {
              const timer = setTimeout(() => { timers.delete(timer); load(namespace, method, build, setValue, attempts - 1) }, 400)
              timers.add(timer)
              return
            }
            Promise.resolve().then(() => fn())
              .then((result) => {
                if (!active) return
                const value = result && result.ok === true ? result.value : (result && result.value !== undefined ? result.value : result)
                setValue(build(ctx, value))
              })
              .catch(() => {
                if (!active) return
                const timer = setTimeout(() => { timers.delete(timer); load(namespace, method, build, setValue, attempts - 1) }, 400)
                timers.add(timer)
              })
          }
          load('pluginInventory', 'list', buildPluginMetaIndex, setPluginMetaIndex, 8)
          load('pluginManager', 'listBundles', buildBundleMetaIndex, setBundleMetaIndex, 8)
          load('pluginManager', 'listBundles', buildVersionIndex, setVersionIndex, 8)
          load('pluginManager', 'listBundles', buildBundleNameIndex, setBundleNameIndex, 8)
          return () => { active = false; for (const timer of timers) clearTimeout(timer) }
        }, [ctx])

        // Lazily read the selected plugin's full Markdown detail (its DSH plugin
        // page description). Best-effort: missing/unsupported bundles simply show
        // no long description. Keyed by bundle name so switching cards reloads.
        React.useEffect(() => {
          const focus = selectedEntry || itemSettings
          if (!focus) { setDetailDoc({ name: null, markdown: null }); return undefined }
          const bundleName = lookupBundleName(bundleNameIndex, focus)
          if (!bundleName) { setDetailDoc({ name: null, markdown: null }); return undefined }
          let active = true
          let read
          try {
            const ns = ctx.remote && ctx.remote.pluginManager
            if (ns && typeof ns.readBundleDetail === 'function') read = ns.readBundleDetail.bind(ns)
          } catch { read = undefined }
          if (!read) { setDetailDoc({ name: bundleName, markdown: null }); return undefined }
          setDetailDoc({ name: bundleName, markdown: null })
          const activeLocale = ctx.locale && (typeof ctx.locale.getLocale === 'function' ? ctx.locale.getLocale() : ctx.locale.getSnapshot && ctx.locale.getSnapshot())
          const language = (activeLocale && typeof activeLocale.active === 'string' && activeLocale.active)
            || (typeof navigator !== 'undefined' && navigator.language) || 'zh-CN'
          Promise.resolve().then(() => read(bundleName, language, { npmFileSources: [] }))
            .then((result) => {
              if (!active) return
              const value = result && result.ok === true ? result.value : (result && result.value !== undefined ? result.value : result)
              const markdown = value && value.status === 'found' && typeof value.markdown === 'string' ? value.markdown : null
              setDetailDoc({ name: bundleName, markdown })
            })
            .catch(() => { if (active) setDetailDoc({ name: bundleName, markdown: null }) })
          return () => { active = false }
        }, [selectedEntry, itemSettings, bundleNameIndex, ctx])

        // Preferences are read through the optimistic overlay so toggles and
        // selects respond immediately; the snapshot catches up in the background.
        const prefs = optimistic.value || {}
        const sortMode = prefs.sortMode || 'custom'
        const sortStrategy = typeof prefs.sortStrategy === 'string' && SORT_STRATEGIES.includes(prefs.sortStrategy) ? prefs.sortStrategy : 'buttons'
        const columns = typeof prefs.columns === 'number' ? prefs.columns : 2
        const density = prefs.density || 'comfortable'
        const rowsPerPage = typeof prefs.rowsPerPage === 'number' ? prefs.rowsPerPage : 8
        const hidden = Array.isArray(prefs.hidden) ? prefs.hidden : []
        const pinned = Array.isArray(prefs.pinned) ? prefs.pinned : []
        const archived = Array.isArray(prefs.archived) ? prefs.archived : []
        const showUnintegrated = prefs.showUnintegrated !== false
        const customOrder = Array.isArray(prefs.customOrder) ? prefs.customOrder : []
        const groupAssign = prefs.groupAssign && typeof prefs.groupAssign === 'object' ? prefs.groupAssign : {}
        const groupOrder = Array.isArray(prefs.groupOrder) ? prefs.groupOrder : []
        const includeNativePlugins = prefs.includeNativePlugins === true
        const autoPinIntegrated = prefs.autoPinIntegrated !== false
        const nativeNamespaces = Array.isArray(prefs.nativeNamespaces) ? prefs.nativeNamespaces : []
        const nativeSet = new Set(nativeNamespaces.map((n) => String(n).toLowerCase()))
        const writable = Boolean(prefsSnap && prefsSnap.writable)
        const showPluginMeta = prefs.showPluginMeta !== false
        const showHubMeta = prefs.showHubMeta && typeof prefs.showHubMeta === 'object' ? prefs.showHubMeta : {}
        const cardShowDescription = prefs.cardShowDescription !== false
        const cardShowVersion = prefs.cardShowVersion !== false
        const cardDescription = prefs.cardDescription && typeof prefs.cardDescription === 'object' ? prefs.cardDescription : {}
        const cardVersion = prefs.cardVersion && typeof prefs.cardVersion === 'object' ? prefs.cardVersion : {}
        const descOverride = prefs.cardShowDescriptionOverride && typeof prefs.cardShowDescriptionOverride === 'object' ? prefs.cardShowDescriptionOverride : {}
        const versionOverride = prefs.cardShowVersionOverride && typeof prefs.cardShowVersionOverride === 'object' ? prefs.cardShowVersionOverride : {}
        const cardIdPolicy = ['both', 'nameOnly', 'idOnly'].includes(prefs.cardIdPolicy) ? prefs.cardIdPolicy : 'both'

        const writePref = (field, next) => {
          optimistic.write(field, next)
        }
        const writeList = (field, list) => writePref(field, list)

        const namespaces = describeSnap && describeSnap.view ? describeSnap.view.namespaces.filter((row) => row.ns !== SELF_NS) : []
        const entries = namespaces.map((row, index) => {
          const description = metaText(ctx, row.schema && row.schema.meta && row.schema.meta.description)
          const isNative = nativeSet.has(String(row.ns).toLowerCase())
          return {
            key: 'ns:' + row.ns,
            id: row.ns,
            ns: row.ns,
            title: namespaceTitle(row.ns),
            description,
            source: 'auto',
            integrated: false,
            native: isNative,
            order: index,
            autoOff: row.autoGenerate === false,
            nsView: row,
          }
        })
        // When a plugin both exports Config (auto namespace) and calls
        // settingsHub.register with settingsNs bound to that namespace, merge the
        // explicit registration INTO the auto row so only one card is shown. Keep
        // the auto row's identity (id/key = ns:...) so existing preferences
        // (pin/order/archive/group/custom text) stay valid.
        const autoByNs = new Map(entries.map((row) => [String(row.ns), row]))
        for (const item of registry.api.list()) {
          const title = typeof item.title === 'function' ? item.title() : item.title
          const boundNs = item.settingsNs ? String(item.settingsNs) : null
          const target = boundNs ? autoByNs.get(boundNs) : null
          if (target) {
            // Merge explicit metadata into the auto card, do not push a second card.
            if (title) target.title = title
            if (item.description) target.description = item.description
            if (item.hubTitle) target.hubTitle = item.hubTitle
            if (item.hubDescription) target.hubDescription = item.hubDescription
            if (typeof item.order === 'number') target.order = item.order
            target.entry = item
            target.integrated = true
            continue
          }
          entries.push({
            key: 'reg:' + item.id,
            id: item.id,
            ns: item.settingsNs,
            title: title || item.id,
            description: item.description,
            hubTitle: item.hubTitle,
            hubDescription: item.hubDescription,
            source: 'explicit',
            integrated: true,
            order: typeof item.order === 'number' ? item.order : 1000,
            entry: item,
            autoOff: false,
          })
        }

        // Resolve each card's displayed name/description/icon.
        // Priority: per-card hub-API text (if enabled and present) > DSH plugin-page
        // metadata (if enabled and matched) > the technical id + schema description.
        // Inventory meta wins over bundle meta; both come from DSH's plugin page.
        const mergedMetaIndex = mergeMetaIndexes(pluginMetaIndex, bundleMetaIndex)
        for (const row of entries) {
          const id = row.id || row.ns || row.key
          row.displayTitle = row.title || id
          row.displayDescription = row.description
          row.displayIcon = undefined
          row.metaTitle = undefined
          try {
            const hubOn = showHubMeta[id] === true
            const pluginMeta = showPluginMeta ? lookupPluginMeta(mergedMetaIndex, row) : undefined
            const hubTitle = hubOn ? resolveText(ctx, row.hubTitle) : undefined
            const hubDesc = hubOn ? resolveText(ctx, row.hubDescription) : undefined
            row.displayTitle = hubTitle || (pluginMeta && pluginMeta.title) || row.title || id
            row.displayDescription = hubDesc || (pluginMeta && pluginMeta.description) || row.description
            row.displayIcon = pluginMeta && pluginMeta.icon ? pluginMeta.icon : undefined
            row.metaTitle = pluginMeta && pluginMeta.title ? pluginMeta.title : undefined
          } catch { /* keep the technical fallback if any metadata step fails */ }
          // Per-card manual overrides and visibility (manual text wins over auto).
          const manualDesc = typeof cardDescription[id] === 'string' && cardDescription[id].trim() ? cardDescription[id].trim() : undefined
          const manualVersion = typeof cardVersion[id] === 'string' && cardVersion[id].trim() ? cardVersion[id].trim() : undefined
          const autoVersion = lookupVersion(versionIndex, row)
          row.displayDescription = manualDesc || row.displayDescription
          row.displayVersion = manualVersion || autoVersion
          row.showDesc = typeof descOverride[id] === 'boolean' ? descOverride[id] : cardShowDescription
          row.showVersion = typeof versionOverride[id] === 'boolean' ? versionOverride[id] : cardShowVersion
        }

        const entryId = (row) => row.id || row.ns || row.key
        // Search across title, technical id and description (case-insensitive).
        // Applied before the hidden/native filters so counts and groups follow.
        const query = search.trim().toLowerCase()
        const searched = query
          ? entries.filter((row) => {
            const haystack = [row.displayTitle, row.title, entryId(row), row.ns, row.key, row.displayDescription, row.description]
              .filter((v) => typeof v === 'string').join(' ').toLowerCase()
            return haystack.includes(query)
          })
          : entries
        const visible = searched.filter((row) => {
          const id = entryId(row)
          if (hidden.includes(id) || hidden.includes(row.ns) || hidden.includes(row.key)) return false
          if (row.native && !includeNativePlugins) return false
          return true
        })
        const rank = new Map(customOrder.map((id, index) => [id, index]))
        const pinRank = (row) => {
          const index = pinned.indexOf(entryId(row))
          return index < 0 ? 1e9 : index
        }
        const compareRows = (a, b) => {
          const pinDiff = pinRank(a) - pinRank(b)
          if (pinDiff !== 0) return pinDiff
          if (sortMode === 'title') return String(a.displayTitle || a.title).localeCompare(String(b.displayTitle || b.title))
          if (sortMode === 'order') return a.order - b.order
          if (sortMode === 'recent') return (recent[a.ns] || 0) - (recent[b.ns] || 0)
          return (rank.has(entryId(a)) ? rank.get(entryId(a)) : 1e9) - (rank.has(entryId(b)) ? rank.get(entryId(b)) : 1e9) || a.order - b.order
        }

        // Archived cards fold out of the main list on this page only.
        const archivedSet = new Set(archived)
        const archivedRows = visible.filter((row) => archivedSet.has(entryId(row)))
        const activeRows = visible.filter((row) => !archivedSet.has(entryId(row)))
        // Unintegrated plugins (Config auto-discovery only) fold into a dedicated group.
        const unintegratedRows = showUnintegrated ? activeRows.filter((row) => !row.integrated) : []
        const mainRows = showUnintegrated ? activeRows.filter((row) => row.integrated) : activeRows

        mainRows.sort(compareRows)
        unintegratedRows.sort(compareRows)

        // Grouping inside the main list: manual pinned first, then auto-pinned
        // integrated plugins, then user groups, then ungrouped.
        const groups = ['__pinned__', '__autopin__', ...groupOrder.filter((g) => g && g !== UNGROUPED), UNGROUPED]
        const pinnedSet = new Set(pinned)
        const groupOf = (row) => {
          if (pinnedSet.has(entryId(row))) return '__pinned__'
          if (autoPinIntegrated && row.integrated) return '__autopin__'
          const assigned = groupAssign[entryId(row)]
          return assigned && groups.includes(assigned) ? assigned : UNGROUPED
        }
        const grouped = groups.map((group) => ({ group, rows: mainRows.filter((row) => groupOf(row) === group) })).filter((g) => g.rows.length > 0)
        const autoPinCount = (grouped.find((g) => g.group === '__autopin__') || { rows: [] }).rows.length
        // Unintegrated group always last; archived group only when expanded.
        if (unintegratedRows.length > 0) grouped.push({ group: UNINTEGRATED, rows: unintegratedRows })
        if (showArchived && archivedRows.length > 0) {
          archivedRows.sort(compareRows)
          grouped.push({ group: ARCHIVED, rows: archivedRows })
        }

        // Pagination across all groups, in group order.
        const flat = grouped.flatMap((g) => g.rows)
        const pageCount = Math.max(1, Math.ceil(flat.length / rowsPerPage))
        const currentPage = Math.min(Math.max(1, page), pageCount)
        const pageSet = new Set(flat.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage).map((row) => row.key))
        const pagedGroups = grouped.map((g) => ({ ...g, rows: g.rows.filter((row) => pageSet.has(row.key)) })).filter((g) => g.rows.length > 0)

        const openEntry = (row) => {
          setSelectedNs(row.ns || row.key)
          setSelectedEntry(row)
          if (row.ns) setRecent((prev) => ({ ...prev, [row.ns]: Date.now() }))
        }
        const closeDetail = () => { setSelectedNs(null); setSelectedEntry(null) }
        const openDoc = () => {
          // Bundled copies are always available; the authenticated Host route
          // is only a best-effort refresh for newer on-disk documents.
          setDocState({ loading: false, docs: BUNDLED_DOCS, error: false })
          setDocView('list')
          setShowDoc(true)
          if (typeof fetch !== 'function') return
          fetch(DOC_PATH, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: '{}' })
            .then((r) => (r.ok ? r.json() : null))
            .then((value) => {
              if (value && value.docs && typeof value.docs === 'object') {
                const next = { ...BUNDLED_DOCS }
                for (const id of ['human', 'agent']) {
                  if (typeof value.docs[id] === 'string' && value.docs[id]) next[id] = value.docs[id]
                }
                setDocState({ loading: false, docs: next, error: false })
              }
            })
            .catch(() => undefined)
        }

        // Sorting mode: drag only within a group; the global customOrder is a
        // flat rank list that we rewrite from the visible flat order after each
        // intra-group move, so cross-group ranks stay stable.
        const enterSorting = () => {
          if (!writable) return
          // Freeze the current on-screen order into customOrder and switch to
          // custom mode so what the user sees is what becomes editable.
          const frozen = flat.map(entryId).filter(Boolean)
          const merged = [...new Set([...frozen, ...customOrder])]
          writePref('customOrder', merged)
          writePref('sortMode', 'custom')
          setSorting(true)
        }
        const endDrag = () => {
          setDragKey(null)
          if (typeof document !== 'undefined') document.body.classList.remove('dsh-hub-dragging')
        }
        const exitSorting = () => { setSorting(false); endDrag() }

        // Restore the default ordering in one shot. Each field is an independent
        // optimistic write so the UI updates immediately and failures roll back
        // per field. Everything that can alter card order/placement is cleared.
        const resetSorting = () => {
          if (!writable) return
          const defaults = {
            customOrder: [],
            sortMode: 'custom',
            pinned: [],
            hidden: [],
            archived: [],
            groupAssign: {},
            groupOrder: [],
          }
          for (const [field, value] of Object.entries(defaults)) writePref(field, value)
          setSorting(false)
          endDrag()
          setPage(1)
        }

        const dragStart = (key) => (event) => {
          setDragKey(key)
          if (typeof document !== 'undefined') document.body.classList.add('dsh-hub-dragging')
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', key)
          }
        }
        const dragOver = (key) => (event) => {
          if (dragKey === null || dragKey === key) return
          event.preventDefault()
          event.stopPropagation()
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
          event.currentTarget.classList.add('drag-over')
        }
        const dragLeave = (event) => event.currentTarget.classList.remove('drag-over')
        const drop = (targetKey) => (event) => {
          event.preventDefault()
          event.stopPropagation()
          event.currentTarget.classList.remove('drag-over')
          endDrag()
          const sourceKey = dragKey
          if (!sourceKey || sourceKey === targetKey) { setDragKey(null); return }
          const sourceRow = flat.find((row) => entryId(row) === sourceKey)
          const targetRow = flat.find((row) => entryId(row) === targetKey)
          // Group-aware: only reorder when both cards are in the same group.
          if (!sourceRow || !targetRow || groupOf(sourceRow) !== groupOf(targetRow)) { setDragKey(null); return }
          const nextFlat = flat.slice()
          const from = nextFlat.findIndex((row) => entryId(row) === sourceKey)
          const to = nextFlat.findIndex((row) => entryId(row) === targetKey)
          if (from < 0 || to < 0) { setDragKey(null); return }
          nextFlat.splice(from, 1)
          nextFlat.splice(to, 0, sourceRow)
          const nextOrder = nextFlat.map(entryId).filter(Boolean)
          writePref('customOrder', nextOrder)
          writePref('sortMode', 'custom')
          setDragKey(null)
        }

        // Button strategy: move a card one slot up/down inside its own group.
        const moveWithinGroup = (key, delta) => {
          const sourceRow = flat.find((row) => entryId(row) === key)
          if (!sourceRow) return
          const group = groupOf(sourceRow)
          const members = grouped.find((g) => g.group === group)
          if (!members) return
          const groupIds = members.rows.map(entryId)
          const index = groupIds.indexOf(key)
          const target = index + delta
          if (index < 0 || target < 0 || target >= groupIds.length) return
          const nextFlat = flat.slice()
          const from = nextFlat.findIndex((row) => entryId(row) === key)
          const [moved] = nextFlat.splice(from, 1)
          // Recompute the target position in the flat list using the neighbour id.
          const neighbourId = groupIds[target]
          const to = nextFlat.findIndex((row) => entryId(row) === neighbourId)
          if (to < 0) return
          nextFlat.splice(delta < 0 ? to : to + 1, 0, moved)
          writePref('customOrder', nextFlat.map(entryId).filter(Boolean))
          writePref('sortMode', 'custom')
        }

        try {
        const notes = []
        if (prefsSnap && prefsSnap.status === 'loading') notes.push(h('p', { key: 'l', className: 'dsh-hub-note' }, t('loading')))
        if (prefsSnap && prefsSnap.status === 'unavailable') notes.push(h('p', { key: 'u', className: 'dsh-hub-note' }, t('unavailable')))
        if (prefsSnap && prefsSnap.status === 'ready' && !writable) notes.push(h('p', { key: 'r', className: 'dsh-hub-note' }, t('readOnly')))
        if (describeSnap && describeSnap.error) notes.push(h('p', { key: 'e', className: 'dsh-hub-error' }, String(describeSnap.error)))

        // Top-right actions: gear opens this plugin's own settings; doc opens the guide.
        const head = h('div', { className: 'dsh-hub-head' },
          h('div', { className: 'dsh-hub-head-main' },
            h('h2', { className: 'dsh-hub-title' }, t('title')),
            h('p', { className: 'dsh-hub-intro' }, t('intro')),
          ),
          h('div', { className: 'dsh-hub-head-actions' },
            h('button', { className: 'dsh-hub-btn', type: 'button', onClick: openDoc }, t('doc')),
            h('button', {
              className: 'dsh-hub-icon-btn', type: 'button', title: t('settings'), 'aria-label': t('settings'),
              onClick: () => setShowSettings(true),
            }, h(GearIcon)),
          ),
        )

        if (showDoc) return h('div', { className: 'dsh-hub' }, h('style', null, CSS), h(DocViewer, { t, docState, view: docView, setView: setDocView, markdownRendering: prefs.markdownRendering !== false, onClose: () => setShowDoc(false) }))
        if (showSettings) return h('div', { className: 'dsh-hub' }, h('style', null, CSS), h(PluginSettings, {
          ctx, t, prefs, prefsSnap, writable, writePref, saveFailed,
          archivedItems: archivedRows.map((row) => ({ id: entryId(row), title: row.displayTitle || row.title })),
          groups: groupOrder.filter((g) => g && g !== UNGROUPED),
          onDone: () => setShowSettings(false),
        }))
        if (itemSettings !== null) return h('div', { className: 'dsh-hub' }, h('style', null, CSS), h(ItemSettings, {
          t, row: itemSettings, prefs, writable,
          groups: groupOrder.filter((g) => g && g !== UNGROUPED),
          writeList, writePref,
          detailDoc, markdownRendering: prefs.markdownRendering !== false,
          hasHubMeta: Boolean((itemSettings.hubTitle && resolveText(ctx, itemSettings.hubTitle)) || (itemSettings.hubDescription && resolveText(ctx, itemSettings.hubDescription))),
          onDone: () => setItemSettings(null),
          onEdit: () => { setSelectedNs(itemSettings.ns || itemSettings.key); setSelectedEntry(itemSettings); setItemSettings(null) },
        }))

        if (selectedEntry !== null) {
          const nsView = selectedEntry.nsView || (namespaces.find((row) => row.ns === selectedEntry.ns))
          const form = selectedEntry.ns ? getForm(selectedEntry.ns) : undefined
          let body
          if (selectedEntry.entry && typeof selectedEntry.entry.render === 'function') {
            body = selectedEntry.entry.render()
          } else if (nsView && form) {
            body = h(NamespaceForm, { ctx, t, form, nsView, showSource: prefs.showValueSource !== false })
          } else if (selectedEntry.entry) {
            body = h('p', { className: 'dsh-hub-note' }, t('customNoForm'))
          } else {
            body = h('p', { className: 'dsh-hub-note' }, t('noFields'))
          }
          return h('div', { className: 'dsh-hub' },
            h('style', null, CSS),
            h('div', { className: 'dsh-hub-detail' },
              h('div', { className: 'dsh-hub-detail-head' },
                h('button', { className: 'dsh-hub-btn', type: 'button', onClick: closeDetail }, '← ' + t('back')),
                h('h2', { className: 'dsh-hub-detail-title' }, selectedEntry.displayTitle || selectedEntry.title),
              ),
              (selectedEntry.displayDescription || selectedEntry.description)
                ? h('p', { className: 'dsh-hub-intro' }, selectedEntry.displayDescription || selectedEntry.description) : null,
              detailDoc.name && detailDoc.markdown
                ? h('div', { className: 'dsh-hub-doc' }, prefs.markdownRendering !== false ? renderMarkdown(detailDoc.markdown) : detailDoc.markdown)
                : null,
              body,
            ),
          )
        }

        const toolbar = h('div', { className: 'dsh-hub-toolbar' },
          h('label', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('sortLabel')),
            h('select', {
              className: 'dsh-hub-select', value: sortMode, disabled: !writable,
              onChange: (event) => writePref('sortMode', event.target.value),
            },
              h('option', { value: 'custom' }, t('sortCustom')),
              h('option', { value: 'title' }, t('sortTitle')),
              h('option', { value: 'order' }, t('sortOrder')),
              h('option', { value: 'recent' }, t('sortRecent')),
            ),
          ),
          h('div', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('columnsLabel')),
            h('div', { className: 'dsh-hub-seg', role: 'group', 'aria-label': t('columnsLabel') },
              [1, 2, 3, 4].map((count) => h('button', {
                key: count, type: 'button', disabled: !writable,
                'data-active': count === columns ? 'true' : undefined, 'aria-pressed': count === columns,
                onClick: () => writePref('columns', count),
              }, String(count))),
            ),
          ),
          h('div', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('densityLabel')),
            h('div', { className: 'dsh-hub-seg', role: 'group', 'aria-label': t('densityLabel') },
              h('button', {
                type: 'button', disabled: !writable,
                'data-active': density === 'comfortable' ? 'true' : undefined, 'aria-pressed': density === 'comfortable',
                onClick: () => writePref('density', 'comfortable'),
              }, t('densityComfortable')),
              h('button', {
                type: 'button', disabled: !writable,
                'data-active': density === 'compact' ? 'true' : undefined, 'aria-pressed': density === 'compact',
                onClick: () => writePref('density', 'compact'),
              }, t('densityCompact')),
            ),
          ),
          h('label', { className: 'dsh-hub-field' },
            h('span', { className: 'dsh-hub-label' }, t('rowsLabel')),
            h('input', {
              className: 'dsh-hub-input', type: 'number', min: 1, max: 100, step: 1,
              value: rowsPerPage, disabled: !writable,
              onChange: (event) => {
                const parsed = Number.parseInt(event.target.value, 10)
                if (Number.isFinite(parsed)) { writePref('rowsPerPage', Math.min(100, Math.max(1, parsed))); setPage(1) }
              },
            }),
          ),
          h('label', { className: 'dsh-hub-field dsh-hub-search' },
            h('span', { className: 'dsh-hub-label' }, t('searchLabel')),
            h('input', {
              className: 'dsh-hub-input', type: 'search', value: search,
              placeholder: t('searchPlaceholder'), 'aria-label': t('searchLabel'),
              onChange: (event) => { setSearch(event.target.value); setPage(1) },
            }),
          ),
          h('span', { className: 'dsh-hub-count' }, t('registered').replace('{n}', String(visible.length))),
        )

        // Position of each row inside its own group, for enabling/disabling move buttons.
        const groupPos = new Map()
        for (const g of grouped) {
          g.rows.forEach((row, index) => groupPos.set(entryId(row), { index, count: g.rows.length }))
        }

        const card = (row) => {
          const isPinned = pinnedSet.has(entryId(row))
          const id = entryId(row)
          const canDrag = sorting && writable && !isPinned && sortStrategy === 'drag'
          const pos = groupPos.get(id) || { index: 0, count: 1 }
          let sortControl = null
          if (sorting && writable && !isPinned) {
            if (sortStrategy === 'buttons') {
              sortControl = h('span', { className: 'dsh-hub-sort-buttons' },
                h('button', {
                  className: 'dsh-hub-sort-btn', type: 'button', title: t('moveUp'), 'aria-label': t('moveUp'),
                  disabled: pos.index <= 0, onClick: () => moveWithinGroup(id, -1),
                }, '↑'),
                h('button', {
                  className: 'dsh-hub-sort-btn', type: 'button', title: t('moveDown'), 'aria-label': t('moveDown'),
                  disabled: pos.index >= pos.count - 1, onClick: () => moveWithinGroup(id, 1),
                }, '↓'),
              )
            } else {
              sortControl = h('span', {
                className: 'dsh-hub-drag-handle', draggable: true, title: t('dragHint'),
                onDragStart: dragStart(id), onDragEnd: endDrag,
              }, h(Icon, { name: 'drag', size: 16 }))
            }
          }
          return h('div', {
            className: 'dsh-hub-card', key: row.key, 'data-pinned': isPinned ? 'true' : undefined,
            'data-sortable': canDrag ? 'true' : undefined,
            'data-clickable': sorting ? undefined : 'true',
            role: sorting ? undefined : 'button', tabIndex: sorting ? undefined : 0,
            onClick: sorting ? undefined : (event) => {
              // Ignore clicks that originate from inner controls so they keep
              // their own semantics (gear, configure, sort, drag handle).
              if (event && event.target && typeof event.target.closest === 'function'
                && event.target.closest('button, [draggable="true"], a, input, select, textarea')) return
              openEntry(row)
            },
            onKeyDown: sorting ? undefined : (event) => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openEntry(row) }
            },
            onDragOver: canDrag ? dragOver(id) : undefined,
            onDragLeave: canDrag ? dragLeave : undefined,
            onDrop: canDrag ? drop(id) : undefined,
          },
            h('div', { className: 'dsh-hub-card-title-row' },
              sortControl,
              row.displayIcon
                ? h('img', { className: 'dsh-hub-plugin-icon', src: row.displayIcon, alt: '', 'aria-hidden': true })
                : h(Icon, { name: isPinned ? 'pin' : (row.integrated ? 'link' : 'plugin'), size: 14, active: isPinned }),
              h('span', { className: 'dsh-hub-card-title' }, cardIdPolicy === 'idOnly' ? '' : (row.displayTitle || row.title)),
              cardIdPolicy === 'nameOnly' ? null : h('span', { className: 'dsh-hub-card-id' }, row.ns || row.id || row.key),
            ),
            row.showDesc !== false && row.displayDescription ? h('p', { className: 'dsh-hub-card-desc' }, row.displayDescription) : null,
            h('div', { className: 'dsh-hub-badges' },
              h('span', { className: 'dsh-hub-badge' }, row.source === 'auto' ? t('sourceAuto') : t('sourcePlugin')),
              row.native ? h('span', { className: 'dsh-hub-badge', 'data-native': 'true' }, t('sourceNative')) : null,
              isPinned ? h('span', { className: 'dsh-hub-badge', 'data-pin': 'true' },
                h(Icon, { name: 'pin', size: 12, active: true }), ' ', t('pinTop')) : null,
              row.showVersion !== false && row.displayVersion ? h('span', { className: 'dsh-hub-badge', 'data-version': 'true' }, 'v' + row.displayVersion) : null,
              row.autoOff ? h('span', { className: 'dsh-hub-badge' }, t('autoOff')) : null,
            ),
            h('div', { className: 'dsh-hub-card-actions' },
              h('button', {
                className: 'dsh-hub-icon-btn', type: 'button', title: t('itemSettings'), 'aria-label': t('itemSettings'),
                onClick: (event) => { if (event) event.stopPropagation(); setItemSettings(row) },
              }, h(GearIcon)),
              h('button', {
                className: 'dsh-hub-btn dsh-hub-card-config', type: 'button',
                onClick: (event) => { if (event) event.stopPropagation(); openEntry(row) },
              }, t('config')),
            ),
          )
        }

        const cards = []
        const groupsToRender = sorting ? grouped : pagedGroups
        for (const group of groupsToRender) {
          if (group.group === '__pinned__') {
            cards.push(h('h3', { className: 'dsh-hub-section-title', key: 'g-pinned', style: { gridColumn: '1 / -1' } }, t('pinTop')))
          } else if (group.group === '__autopin__') {
            cards.push(h('div', { className: 'dsh-hub-group-head', key: 'g-autopin' },
              h('h3', { className: 'dsh-hub-section-title', style: { margin: 0 } },
                t('autoPinGroup').replace('{n}', String(autoPinCount)))))
          } else if (group.group === UNINTEGRATED) {
            cards.push(h('div', { className: 'dsh-hub-group-head', key: 'g-unintegrated' },
              h('h3', { className: 'dsh-hub-section-title', style: { margin: 0 } },
                t('unintegratedGroup').replace('{n}', String(unintegratedRows.length)))))
            cards.push(h('p', { className: 'dsh-hub-section-note', key: 'n-unintegrated' }, t('unintegratedHint')))
          } else if (group.group === ARCHIVED) {
            cards.push(h('div', { className: 'dsh-hub-group-head', key: 'g-archived' },
              h('h3', { className: 'dsh-hub-section-title', style: { margin: 0 } },
                t('archivedGroup').replace('{n}', String(archivedRows.length))),
              h('button', { className: 'dsh-hub-btn', type: 'button', onClick: () => setShowArchived(false) }, t('hideArchived')),
            ))
          } else {
            cards.push(h('div', { className: 'dsh-hub-section-title', key: 'g-' + group.group, style: { gridColumn: '1 / -1' } },
              group.group === UNGROUPED ? t('ungrouped') : group.group))
          }
          cards.push(...group.rows.map(card))
        }
        if (archivedRows.length > 0 && !showArchived) {
          cards.push(h('button', {
            key: '__show-archived', className: 'dsh-hub-btn',
            style: { gridColumn: '1 / -1' }, type: 'button',
            onClick: () => setShowArchived(true),
          }, t('showArchived') + ' (' + archivedRows.length + ')'))
        }
        if (cards.length === 0) {
          cards.push(h('div', { className: 'dsh-hub-empty', key: '__empty' },
            query ? t('noMatch').replace('{q}', search.trim()) : t('empty')))
        }

        const pager = pageCount > 1 ? h('div', { className: 'dsh-hub-pager' },
          h('button', { className: 'dsh-hub-btn', type: 'button', disabled: currentPage <= 1, onClick: () => setPage((p) => Math.max(1, p - 1)) }, t('prevPage')),
          h('span', null, t('pageLabel') + ' ' + currentPage + ' / ' + pageCount),
          h('button', { className: 'dsh-hub-btn', type: 'button', disabled: currentPage >= pageCount, onClick: () => setPage((p) => Math.min(pageCount, p + 1)) }, t('nextPage')),
        ) : null

        return h('div', { className: 'dsh-hub' },
          h('style', null, CSS),
          head,
          ...notes,
          toolbar,
          h('div', { className: 'dsh-hub-sortbar' },
            h('div', { className: 'dsh-hub-sortbar-left' },
              sorting
                ? h('button', { className: 'dsh-hub-btn', type: 'button', onClick: exitSorting }, t('exitSorting'))
                : writable
                  ? h('button', { className: 'dsh-hub-btn', type: 'button', onClick: enterSorting }, t('enterSorting'))
                  : null,
              writable
                ? h('button', {
                    className: 'dsh-hub-btn', type: 'button',
                    title: t('resetSortingHint'), 'aria-label': t('resetSorting'),
                    onClick: resetSorting,
                  }, t('resetSorting'))
                : null,
              sortStrategy === 'drag' ? h('span', { className: 'dsh-hub-badge', 'data-experimental': 'true' }, t('experimental')) : null,
            ),
            h('p', { className: 'dsh-hub-hint' }, sorting
              ? (sortStrategy === 'buttons' ? t('sortButtonsHint') : t('sortDragHint'))
              : t('dragHint')),
          ),
          h('div', {
            className: 'dsh-hub-grid',
            'data-density': density,
            'data-sort': sorting ? 'true' : undefined,
            'data-dragging': (sorting && sortStrategy === 'drag' && dragKey !== null) ? 'true' : undefined,
            style: { '--dsh-hub-cols': String(columns) },
          }, ...cards),
          sorting ? null : pager,
          h('p', { className: 'dsh-hub-hint' }, t('apiHint')),
        )
        } catch (error) {
          let message = ''
          try { message = (error && error.message) || String(error); console.error('[@weerkuon/dsh-settings-hub] render error', error) } catch { /* ignore */ }
          return h('div', { className: 'dsh-hub' },
            h('style', null, CSS),
            h('div', { className: 'dsh-hub-error', style: { padding: '16px', whiteSpace: 'pre-wrap' } },
              '第三方插件设置渲染失败：' + message),
          )
        }
      }
    }

    /** Navigation glyph addressed by the same section id. */
    function HubIcon({ size, active }) {
      const edge = typeof size === 'number' ? size : 20
      return h('svg', {
        width: edge, height: edge, viewBox: '0 0 24 24', 'aria-hidden': true,
        fill: 'none', stroke: 'currentColor', strokeWidth: 2,
        strokeLinecap: 'round', strokeLinejoin: 'round',
        opacity: active ? 1 : 0.85,
      },
        h('line', { x1: 4, y1: 7, x2: 20, y2: 7 }),
        h('line', { x1: 4, y1: 12, x2: 20, y2: 12 }),
        h('line', { x1: 4, y1: 17, x2: 20, y2: 17 }),
        h('circle', { cx: 9, cy: 7, r: 2.4, fill: 'var(--dsw-alias-bg-base)' }),
        h('circle', { cx: 15, cy: 12, r: 2.4, fill: 'var(--dsw-alias-bg-base)' }),
        h('circle', { cx: 8, cy: 17, r: 2.4, fill: 'var(--dsw-alias-bg-base)' }),
      )
    }

    return {
      // Only declare services that exist in EVERY supported DSH version as hard
      // dependencies. `remote` is NOT a standalone client service in 0.3.0
      // (the client service catalog has no `remote` key) — declaring it here
      // leaves this fiber permanently "waiting for activation", so apply() never
      // runs and the settings section is never registered (the Plugins page still
      // shows the component from the static manifest, but clicking it does nothing).
      // `ctx.remote` is a lazily mounted proxy and every access below is already
      // probed at runtime with retries / try-catch, so it needs no inject entry.
      inject: ['slots', 'locale'],
      apply(ctx) {
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          ctx.effect(() => {
            const zhDisposer = ctx.locale.register(NS, 'zh', zh)
            const enDisposer = ctx.locale.register(NS, 'en', en)
            return () => { zhDisposer?.(); enDisposer?.() }
          }, 'settings-hub locale dictionaries')
        }

        const configForms = typeof ctx.get === 'function' ? ctx.get('configForms') : undefined
        const selfForm = configForms && typeof configForms.get === 'function'
          ? configForms.get(SELF_NS)
          : undefined
        const registry = createRegistry()
        ctx.effect(() => ctx.provide('settingsHub', registry.api), 'settings-hub registry service')

        // The settings page label falls back to a literal when the locale
        // service is missing or older than the bind() API.
        const sectionLabel = () => {
          try {
            if (ctx.locale && typeof ctx.locale.bind === 'function') return ctx.locale.bind(NS)('nav')
          } catch { /* use the fallback below */ }
          return '第三方插件设置'
        }

        // The sidebar entry position follows the volatile navPosition field.
        // Only re-register when the position actually changes so editing other
        // preferences never unmounts the visible page. Slot registration is
        // wrapped so a slot-shape change on an unknown version degrades to
        // "no sidebar entry" instead of tearing down the whole client run.
        ctx.effect(() => {
          let sectionDispose
          let lastPosition
          const readPosition = () => {
            try {
              const snap = selfForm && typeof selfForm.getSnapshot === 'function' ? selfForm.getSnapshot() : undefined
              const value = snap && snap.value
              const position = value && typeof value.navPosition === 'string' ? value.navPosition : 'default'
              return NAV_POSITIONS.includes(position) ? position : 'default'
            } catch {
              return 'default'
            }
          }
          const sync = () => {
            const position = readPosition()
            if (position === lastPosition) return
            lastPosition = position
            if (sectionDispose) { sectionDispose(); sectionDispose = undefined }
            if (!ctx.slots || typeof ctx.slots.inject !== 'function' || typeof ctx.slots.register !== 'function') return
            const order = position === 'top' ? 1 : position === 'bottom' ? 9999 : 30
            try {
              sectionDispose = ctx.slots.inject('settings.section', () => ctx.slots.register({
                name: 'settings.section',
                id: SECTION_ID,
                order,
                label: sectionLabel,
                children: { 'third-party-settings.item': { kind: 'list', scope: 'root' } },
              }, createSection(ctx, configForms, selfForm, registry)))
            } catch {
              sectionDispose = undefined
            }
          }
          sync()
          let unsubscribe
          try {
            if (selfForm && typeof selfForm.subscribe === 'function') unsubscribe = selfForm.subscribe(sync)
          } catch { /* position simply stays at default */ }
          return () => {
            if (typeof unsubscribe === 'function') { try { unsubscribe() } catch { /* ignore */ } }
            if (sectionDispose) { try { sectionDispose() } catch { /* ignore */ } }
          }
        }, 'settings-hub section registration')

        try {
          if (ctx.slots && typeof ctx.slots.inject === 'function' && typeof ctx.slots.register === 'function') {
            ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
              name: 'settings.section.icon',
              id: SECTION_ID,
            }, HubIcon))
          }
        } catch { /* icon is optional */ }

        // Optional entry in DSH's main sidebar. Off by default; toggling the
        // volatile preference re-registers the panel without restarting.
        ctx.effect(() => {
          let disposePanel
          let disposeRow
          let lastShown
          const readShown = () => {
            try {
              const snap = selfForm && typeof selfForm.getSnapshot === 'function' ? selfForm.getSnapshot() : undefined
              return Boolean(snap && snap.value && snap.value.showMainSidebarEntry === true)
            } catch {
              return false
            }
          }
          const clear = () => {
            if (disposeRow) { try { disposeRow() } catch { /* ignore */ } disposeRow = undefined }
            if (disposePanel) { try { disposePanel() } catch { /* ignore */ } disposePanel = undefined }
          }
          const sync = () => {
            const shown = readShown()
            if (shown === lastShown) return
            lastShown = shown
            clear()
            if (!shown) return
            if (!ctx.slots || typeof ctx.slots.inject !== 'function' || typeof ctx.slots.register !== 'function') return
            const Section = createSection(ctx, configForms, selfForm, registry)
            const panel = () => h('div', { className: 'dsh-hub-standalone' }, h(Section))
            try {
              disposePanel = ctx.slots.inject('main', () => ctx.slots.register({
                name: 'main',
                key: MAIN_PANEL_ID,
              }, panel))
            } catch {
              disposePanel = undefined
            }
            try {
              disposeRow = ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
                name: 'sidebar.panellist',
                id: MAIN_PANEL_ID,
                order: 200,
                label: sectionLabel,
              }, HubIcon))
            } catch {
              disposeRow = undefined
            }
          }
          sync()
          let unsubscribe
          try {
            if (selfForm && typeof selfForm.subscribe === 'function') unsubscribe = selfForm.subscribe(sync)
          } catch { /* default stays hidden */ }
          return () => {
            if (typeof unsubscribe === 'function') { try { unsubscribe() } catch { /* ignore */ } }
            clear()
          }
        }, 'settings-hub main sidebar entry')
      },
    }
  },
})
