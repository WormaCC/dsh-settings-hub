# AI Agent 接入指南 — 把插件设置接入「第三方插件设置」

面向 **AI Agent 开发者**：把下面对应的提示词发给 Agent，让它把插件设置页面规划到统一入口。人工开发者请改用《人工开发者指南》。

统一入口信息：包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，服务 `settingsHub`，设置分区 `third-party-settings`。

---

## 前提（重要）

**以下两套提示词只用于「没有暴露 `settings_hub_guide` 工具」的对话**（普通聊天、Standard、PTC 或未给工具暴露口的自定义预设）。

如果当前对话能调用 `settings_hub_guide` 工具，直接调用它即可拿到接入指南，**无需粘贴下面的提示词**。工具默认仅在创造模式 `cordis` 可见，可用右上角齿轮的「工具可见模式」调整。

**关键红线（务必转达给 Agent）**：不要把 `dsh-settings-hub` 或 `settingsHub` 这类跨插件服务写进插件的 client `inject` 依赖。`inject` 只能声明宿主提供的模块；跨插件服务不在 client 依赖图里，写成硬依赖会让 fiber 永久停在 `waiting for activation`，页面报「本页插件未能完成同步」。接入 `settingsHub` 只能用可选写法 `const hub = ctx.get('settingsHub')`，拿不到就跳过或轮询，绝不能作为激活前提。

---

## 提示词一 — 全新开发（还没开始，作为开发要求之一）

> 插件设置必须放进「第三方插件设置」这个**统一设置页安放地**（包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，客户端服务 `settingsHub`，设置分区 `third-party-settings`）——目的不是被展示成卡片，而是让你的设置 UI 在这里有落脚点，用户不用为你的插件另找设置入口。不要自建新的设置侧栏分区。从一开始就按此规划：Host 导出 Schemastery `Config` 即被自动发现成通用表单；需要自定义面板或标题/分组时，Client 用 `ctx.get('settingsHub').register({ id, title, settingsNs?, group?, render? })` 注册条目（`render` 放你自己的 React 设置面板），disposer 放进 `ctx.effect`。契约见 `@weerkuon/dsh-settings-hub/contract` 的 `SettingsHubEntry`。

## 提示词二 — 已有项目（改造接入）

> 请把现有插件的设置页面放进「第三方插件设置」统一入口（包名 / DSH bundle 名 `@weerkuon/dsh-settings-hub`，服务 `settingsHub`，分区 `third-party-settings`）——不只是生成卡片，而是让你已有的设置 UI 在这里有安放地，用户不用为你的插件另找设置页。不要新建设置侧栏分区。已有 `Config` 会自动生成通用表单、无需改代码；要在统一入口里自定义面板或标题/分组，就在 Client 用 `ctx.get('settingsHub').register({ id, title, settingsNs: '<现有命名空间>', render? })` 绑定它（`render` 填自定义 React 设置面板），disposer 放进 `ctx.effect`。`settingsNs` 绑定已有命名空间时，本页只显示一张合并卡、不会与 Config 自动发现的卡重复。契约见 `@weerkuon/dsh-settings-hub/contract` 的 `SettingsHubEntry`。

## 提示词三 — 双入口兜底（推荐，与上面任一版叠加）

> 在接入统一入口的同时，再给你的插件注册一个**独立设置页**做兜底：把设置面板抽成一个 `render()` 函数（或只绑定你的 `Config` 命名空间）作为唯一真源，既传给 `settingsHub.register({ ..., settingsNs / render })`，也用 `ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: '<你的稳定前缀>-settings-section', order: 30, label: <你的 locale>, children: { '<你的前缀>.detail': { kind: 'list', scope: 'root' } } }), render)` 注册自己的独立页（id 用你自己稳定的前缀，避免撞名；disposer 放进 `ctx.effect`）。两入口共用同一个 `render` / `settingsNs`，只维护一份实现。这样即使本插件没装或被禁用，用户仍能从你自己的独立页配置插件；`settingsHub` 仍用可选写法，拿不到就只保留独立页。注意能力边界：这只能防「本插件没了/坏了」，若本插件 client `apply` 失败导致 web boot 中止则整个设置页都起不来。落地前用 `cordis_inspect` 核对当前版本的 slot action 形态。

## 提示词四 — 踩坑自查（发布/改造前必看）

> 在发布或改造 DSH 插件前，请自查以下点：① npm 包名与 `client.js` 的 `window.__ModuleLoader__.load({ id })`、DSH profile 依赖键/链接目录、`cordis.patch.yml` 的 `name` 必须一致（本项目 beta.0 因只改 `package.json` 导致 DSH 插件详情页入口失效）；② 插件详情页的配置入口按**模块名=包名**认领，组件列表只是静态扫描，不能证明运行时加载成功；③ 不要把 `settingsHub` 这类跨插件服务写进 client `inject`，只能用可选 `ctx.get('settingsHub')`；④ 不要把「双入口」（设置侧栏统一页 + 插件详情页入口）与第三方插件自己的独立设置页兜底混为一谈。完整教训见《人工开发者指南》1.6 节。

---

## 两套提示词对应的接入路径

- **全新开发**：导出 `Config` 是最省事的路径（零代码，通用表单即落脚点）；只有需要自定义 React 面板或标题/分组/图标时才走 `settingsHub.register` 的 `render`。
- **已有项目**：优先复用现有 `Config` 命名空间（`settingsNs` 绑定，不重复造表单）；要自定义面板就用 `render`。`settingsNs` 命中自动发现的命名空间时会合并成一张卡，不会出现两张重复卡。
- 凡调用 `settingsHub.register` 的插件即视为「已接入」，全局开关 `autoPinIntegrated`（默认开）会把它自动置顶；卡片上的「插件设置」按钮（或点整张卡片）就是打开这块安放地的入口。
- **双入口兜底**（提示词三）与上面任一版叠加：多注册一个自己的独立设置页、共用同一份 `render`/`settingsNs`，防止本插件缺失时用户无处配置；不增加第二份设置实现。
