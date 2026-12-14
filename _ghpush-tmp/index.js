/**
 * DSH Settings Hub — Host half.
 *
 * The Host half declares this bundle's preference schema and, when enabled,
 * exposes a discovery-only tool so agents can learn the integration contract
 * without being told by hand. The Client half owns the settings page.
 *
 * Marking preference fields `volatile()` lets layout edits apply live instead
 * of restarting this row. `exposeToolInCreativeMode` is on by default; when
 * on, the tool is registered into `ctx.tools` but gated per session by the
 * `toolAllowedPresets` whitelist (default: Creator/cordis mode only).
 */

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import z from '@deepseek-ai/schemastery'

/** Accepted ordering strategies. Keep in sync with the client toolbar. */
const SORT_MODES = ['custom', 'title', 'order', 'recent']
/** Built-in DSH agent preset ids a tool can be scoped to. */
const PRESET_IDS = ['standard', 'ptc', 'minimal', 'cordis']
/** Accepted row densities. */
const DENSITIES = ['comfortable', 'compact']
/** Sorting-mode interaction strategies. Buttons is the safe default; drag is experimental. */
const SORT_STRATEGIES = ['buttons', 'drag']
/** Accepted plugin-id display strategies on cards (global only). */
const CARD_ID_POLICIES = ['both', 'nameOnly', 'idOnly']
/** Where this plugin's own settings entry sits in the settings sidebar. */
const NAV_POSITIONS = ['default', 'top', 'bottom']

/**
 * Seed list of DSH built-in plugin namespaces. `SettingsNamespaceView` carries
 * no built-in/origin flag, so this is the initial guess used when the user turns
 * on `includeNativePlugins`; the list is editable in the plugin settings page.
 *
 * Derived by reverse classification from the installed profile: rows whose
 * package is `@deepseek-ai/*` or a stock bundle are built-in; the third-party
 * packages the user installed themselves are NOT here. Crucially this also
 * covers namespaces registered at runtime under a different id than the row:
 *   - `dsh-computer-use-win` registers `windows-computer-use` via
 *     `ctx.settings.register()` (in addition to its `mcp-dsh-computer-use-win` row);
 *   - `dshmarket` registers its own `MARKET_SETTINGS_NS`;
 *   - several third-party plugins export `Config` under a row id that differs
 *     from the package name (`guard-newline-degeneration`, `compaction-spine`,
 *     `llm-huawei-codearts`, `dsh-market`, `windows-computer-use`, ...).
 * Those remain third-party. Namespaces are matched exactly, case-insensitively.
 */
const DEFAULT_NATIVE_NAMESPACES = [
  // All row ids from the two official store bundles (@deepseek-ai/dsh-base and
  // @deepseek-ai/dsh-web-app, 0.2.2-rc.5), plus the original hand-curated ids.
  // Any of these rows carrying Config is a DSH built-in and stays hidden by
  // default; keep in sync with the installed version's cordis.patch.yml files.
  'agent', 'agent-default-model', 'agent-instructions', 'agent-loop',
  'agent-preset-registry', 'agent-team', 'api-remotes', 'approval',
  'attachment-local', 'authorization', 'bash-sandbox', 'client-hmr',
  'command-compact', 'command-feedback', 'command-goal', 'commands',
  'compaction-basic', 'config-editor', 'connection', 'cordis-client-runner',
  'cordis-host-runner', 'cordis-inspect-providers', 'cot-translation', 'credentials',
  'deepseek-account', 'deepseek-chat-import', 'deepseek-llm-api-extensions', 'deliverable-file-references',
  'desktop-product-telemetry', 'directory-picker', 'entry-customization', 'file-reference-local',
  'file-upload', 'fs-observation-policy', 'fs-sandbox', 'goal',
  'goal-round-driver', 'harness-dev-context', 'hmr', 'image-offload',
  'job-controller', 'jobs', 'llm', 'llm-deepseek',
  'llm-deepseek-account', 'llm-pi-ai', 'llm-retry', 'locale',
  'mcp-manager', 'mcp-resources', 'message-feedback', 'message-quotes',
  'modules', 'office-kit', 'open-in-app', 'otel',
  'permission', 'plan-mode', 'plugin-inventory', 'plugin-manager',
  'plugin-package-inventory-deepseek', 'product-analytics', 'ptc-runtime', 'pwsh-sandbox',
  'remote-access', 'repeat-tool-reminder', 'resources', 'sandbox',
  'sandbox-policy', 'schedule', 'session', 'session-checkpoint-policy',
  'session-controller', 'session-log-deepseek', 'session-log-download', 'session-persistence-jsonl',
  'session-projection', 'session-projection-cache', 'session-query-sqlite', 'session-reference',
  'session-stats', 'session-telemetry-otel', 'session-title', 'session-title-llm',
  'session-turn-outline', 'settings', 'settings-controller', 'shell',
  'shell-env', 'shortcuts', 'skill', 'skill-filesystem',
  'skill-office', 'spill-local', 'spill-policy', 'storage',
  'storage-domain', 'storage-json', 'subagent', 'subagent-fork-in-process',
  'subagent-model-selection-settings', 'subagent-spawn-in-process', 'subprocess', 'system-prompt',
  'terminal-controller', 'theme', 'timeout-policy', 'timer',
  'token-meter', 'tool-agent-team', 'tool-bash', 'tool-executor-native',
  'tool-executor-ptc', 'tool-fs', 'tool-fs-search', 'tool-goal',
  'tool-jobs', 'tool-plugin-manager', 'tool-pwsh', 'tool-result-pruner',
  'tool-skill', 'tool-subagent', 'tool-subagent-control', 'tool-subagent-fork',
  'tool-todo', 'tool-web', 'tool-workflow', 'tool-working-directory',
  'tools', 'typert', 'typert-gateway', 'typert-loader',
  'ui-account-notifications', 'ui-agent-preset', 'ui-agent-team', 'ui-approval',
  'ui-attachment', 'ui-brand-official', 'ui-chat', 'ui-commands',
  'ui-context-menu', 'ui-conversation', 'ui-cordis', 'ui-deliverables',
  'ui-file-actions', 'ui-file-drag', 'ui-goal', 'ui-input-trigger',
  'ui-jobs', 'ui-layout', 'ui-message-feedback', 'ui-model-selection',
  'ui-open-in-app', 'ui-permission', 'ui-plan', 'ui-plugin-manager',
  'ui-reference', 'ui-renderer', 'ui-schedule', 'ui-secret-mask',
  'ui-session', 'ui-settings', 'ui-settings-account', 'ui-settings-agent-loop',
  'ui-settings-general', 'ui-settings-models', 'ui-settings-plugin-inventory', 'ui-settings-plugins',
  'ui-settings-session-log', 'ui-settings-shell', 'ui-settings-subagent', 'ui-settings-web-search',
  'ui-shortcuts', 'ui-sidebar', 'ui-sidebar-browser', 'ui-sidebar-documentpreview',
  'ui-sidebar-files', 'ui-sidebar-right', 'ui-sidebar-terminal', 'ui-skill',
  'ui-subagent', 'ui-theme', 'ui-tool', 'ui-trajectory',
  'ui-user-questions', 'ui-workflow-run', 'ui-workspace', 'user-questions',
  'web', 'web-deepseek-api', 'web-fetch-http', 'web-runtime',
  'web-search-deepseek', 'web-startup', 'webserver', 'workflow-ptc',
  'working-directory', 'workspace', 'workspace-changes', 'workspace-controller',
  'workspace-dependencies', 'workspace-files', 'workspaces',
]

const BUNDLE_DIR = fileURLToPath(new URL('.', import.meta.url))

export const Config = z.object({
  /** Ordering strategy for the entry list. */
  sortMode: z.union(SORT_MODES.map((value) => z.const(value))).default('custom')
    .description({ zh: '条目排序方式', en: 'Entry ordering' }).volatile(),
  /** Number of card columns (1–4). */
  columns: z.number().min(1).max(4).step(1).default(2)
    .description({ zh: '列数', en: 'Columns' }).volatile(),
  /** Row density. */
  density: z.union(DENSITIES.map((value) => z.const(value))).default('comfortable')
    .description({ zh: '行密度', en: 'Row density' }).volatile(),
  /** Preferred rows per page. */
  rowsPerPage: z.number().min(1).max(100).step(1).default(8)
    .description({ zh: '每页行数', en: 'Rows per page' }).volatile(),
  /** Manually dragged order (entry ids). */
  customOrder: z.array(z.string()).default([])
    .description({ zh: '自定义顺序', en: 'Custom order' }).volatile(),
  /** Entry ids hidden from the list. */
  hidden: z.array(z.string()).default([])
    .description({ zh: '隐藏的条目', en: 'Hidden entries' }).volatile(),
  /** Entry ids pinned to the top of the hub page (view-only, never disables a plugin). */
  pinned: z.array(z.string()).default([])
    .description({ zh: '本页置顶的条目', en: 'Entries pinned to the top of this page' }).volatile(),
  /** Entry ids archived: collapsed on this page only, no plugin is disabled. */
  archived: z.array(z.string()).default([])
    .description({ zh: '已归档条目（仅本页折叠，不禁用插件）', en: 'Archived entries (collapsed on this page only)' }).volatile(),
  /** Group plugins that never called settingsHub.register into a dedicated section. On by default. */
  showUnintegrated: z.boolean().default(true)
    .description({ zh: '未接入本插件的插件单独分组（默认开启）', en: 'Group unintegrated plugins separately (on by default)' }).volatile(),
  /** Entry id -> group id. */
  groupAssign: z.dict(z.string()).default({})
    .description({ zh: '条目分组归属', en: 'Entry group assignment' }).volatile(),
  /** Ordered group ids. */
  groupOrder: z.array(z.string()).default([])
    .description({ zh: '分组顺序', en: 'Group order' }).volatile(),
  /** Include DSH built-in plugin namespaces in the sortable list. Off by default. */
  includeNativePlugins: z.boolean().default(false)
    .description({ zh: '排序包含内置插件（默认关闭）', en: 'Include built-in plugins in ordering (off by default)' }).volatile(),
  /** Namespace ids treated as DSH built-ins; editable so misses can be corrected. */
  nativeNamespaces: z.array(z.string()).default([...DEFAULT_NATIVE_NAMESPACES])
    .description({ zh: '内置插件命名空间名单', en: 'Built-in plugin namespace list' }).volatile(),
  /** Position of this plugin's settings sidebar entry. */
  navPosition: z.union(NAV_POSITIONS.map((value) => z.const(value))).default('default')
    .description({ zh: '侧边栏入口位置', en: 'Settings sidebar entry position' }).volatile(),
  /** Optional discovery tool for agents. On by default. */
  exposeToolInCreativeMode: z.boolean().default(true)
    .description({ zh: '创造模式工具入口（默认开启）', en: 'Expose discovery tool to agents (on by default)' }).volatile(),
  /** Teach agents the cordis_inspect_query calling convention. Off by default. */
  inspectCallHint: z.boolean().default(false)
    .description({ zh: '注入 inspect 调用提示（默认关闭）', en: 'Inject inspect-call hint into agent prompts (off by default)' }).volatile(),
  /** Agent preset ids in which settings_hub_guide is visible. Defaults to the Creator/cordis mode only. */
  toolAllowedPresets: z.array(z.union(PRESET_IDS.map((value) => z.const(value)))).default(['cordis'])
    .description({ zh: 'settings_hub_guide 工具可见的 Agent 模式（默认仅创造模式 cordis）', en: 'Agent presets where settings_hub_guide is visible (default: Creator/cordis only)' }).volatile(),
  /** Render the in-plugin developer guide as Markdown. On by default. */
  markdownRendering: z.boolean().default(true)
    .description({ zh: 'Markdown 渲染（默认开启）', en: 'Render developer guide as Markdown (on by default)' }).volatile(),
  /** Reuse each plugin's DSH plugin-page name/description/icon on its card. On by default. */
  showPluginMeta: z.boolean().default(true)
    .description({ zh: '沿用 DSH 插件页的名称/介绍/图标（默认开启）', en: 'Reuse DSH plugin-page name/description/icon (on by default)' }).volatile(),
  /** Mark config fields overridden by the user layer. On by default. */
  showValueSource: z.boolean().default(true)
    .description({ zh: '显示配置来源标记（用户覆盖字段，默认开启）', en: 'Mark user-overridden config fields (on by default)' }).volatile(),
  /** Per-card: show name/description written via this hub's register API. Off by default. */
  showHubMeta: z.dict(z.boolean()).default({})
    .description({ zh: '按条目显示本插件接口写的名称/介绍（默认关闭，可在卡片设置开启）', en: 'Show hub-API name/description per entry (off by default, enable in card settings)' }).volatile(),
  /** Auto-collapse the built-in namespace list beyond a threshold (half-expanded view). */
  nativeListCollapse: z.boolean().default(true)
    .description({ zh: '内置插件命名空间名单自动折叠（半展开，默认开启）', en: 'Auto-collapse built-in namespace list (half-expanded, on by default)' }).volatile(),
  /** How many namespace rows stay visible before the rest collapse. */
  nativeListInitial: z.number().min(1).max(1000).step(1).default(5)
    .description({ zh: '折叠前显示的命名空间条数（默认 5）', en: 'Rows shown before namespace list collapses (default 5)' }).volatile(),
  /** How many more rows each "expand" click reveals. */
  nativeListStep: z.number().min(1).max(1000).step(1).default(5)
    .description({ zh: '每次展开增加的条数（默认 5）', en: 'Rows revealed per expand click (default 5)' }).volatile(),
  /** When on, "expand" reveals every remaining row at once; off reveals step by step. */
  nativeListExpandAll: z.boolean().default(false)
    .description({ zh: '展开到底（默认关闭，逐批展开）', en: 'Expand all at once (off by default, expands in steps)' }).volatile(),
  /** Global default: show each card's short description. Per-card settings can override. */
  cardShowDescription: z.boolean().default(true)
    .description({ zh: '卡片显示简介（全局默认开启，可在卡片设置覆盖）', en: 'Show card description (global default on, overridable per card)' }).volatile(),
  /** Global default: show each card's version badge. Per-card settings can override. */
  cardShowVersion: z.boolean().default(true)
    .description({ zh: '卡片显示版本号（全局默认开启，可在卡片设置覆盖）', en: 'Show card version badge (global default on, overridable per card)' }).volatile(),
  /** Per-card: manual description override (id -> text). Empty falls back to auto description. */
  cardDescription: z.dict(z.string()).default({})
    .description({ zh: '按条目手填简介（留空用自动简介）', en: 'Manual description per entry (blank falls back to auto)' }).volatile(),
  /** Per-card: manual version override (id -> text). Empty falls back to DSH bundle version. */
  cardVersion: z.dict(z.string()).default({})
    .description({ zh: '按条目手填版本号（留空用自动匹配的版本）', en: 'Manual version per entry (blank falls back to DSH bundle version)' }).volatile(),
  /** Per-card override of description visibility (id -> boolean); absent follows the global default. */
  cardShowDescriptionOverride: z.dict(z.boolean()).default({})
    .description({ zh: '按条目覆盖简介显示开关', en: 'Per-card override of description visibility' }).volatile(),
  /** Per-card override of version visibility (id -> boolean); absent follows the global default. */
  cardShowVersionOverride: z.dict(z.boolean()).default({})
    .description({ zh: '按条目覆盖版本号显示开关', en: 'Per-card override of version visibility' }).volatile(),
  /** Global card id display strategy. Default: name and id together (ns first, id fallback). */
  cardIdPolicy: z.union(CARD_ID_POLICIES.map((value) => z.const(value))).default('both')
    .description({ zh: '卡片插件 ID 显示策略（全局，默认名称+ID）', en: 'Card plugin id display policy (global, default: name + id)' }).volatile(),
  /** Auto-pin plugins that actively integrated with this hub (settingsHub.register). On by default. */
  autoPinIntegrated: z.boolean().default(true)
    .description({ zh: '已接入本插件的插件自动置顶（默认开启）', en: 'Auto-pin plugins integrated with this hub (on by default)' }).volatile(),
  /** Sorting-mode interaction: buttons (default, safe) or drag (experimental). */
  sortStrategy: z.union(SORT_STRATEGIES.map((value) => z.const(value))).default('buttons')
    .description({ zh: '排序模式交互方式（按钮默认 / 拖拽实验性）', en: 'Sorting-mode interaction (buttons default / drag experimental)' }).volatile(),
})

/** Concise guide returned by the discovery tool; the full doc is in the bundle. */
const TOOL_GUIDE = [
  '# 第三方插件设置 — 接入指南',
  '',
  '包名 `@weerkuon/dsh-settings-hub`，设置分区 id `third-party-settings`，客户端服务 `settingsHub`。',
  '核心目的：本插件不只是展示卡片，而是提供统一的"设置页安放地"——第三方插件把设置 UI 放进这里，用户不必为每个插件另找设置入口，插件作者也不必自建侧栏分区。卡片只是入口，点「配置」打开你的设置面板。',
  '其他模式下开发 DSH 插件时，让 AI Agent 把设置页面规划到这里：',
  '1. 插件 Host 半导出 Schemastery `Config` 即被自动发现，生成卡片与通用表单（通用表单就是落脚点）；',
  '2. 需要自定义 React 设置面板或标题/分组/图标时，在 Client 半用 `ctx.get(\'settingsHub\').register({ id, title, settingsNs?, group?, render? })` 注册条目——`render` 里放你自己的设置面板，并把 disposer 放进 `ctx.effect`；',
  '3. 类型定义见 `@weerkuon/dsh-settings-hub/contract` 的 `SettingsHubEntry`；不要自建新的设置侧栏分区；',
  '4. 设置页顶部的「开发文档」按钮展示完整指南（Markdown 渲染默认开启，可关闭）；本工具由 `exposeToolInCreativeMode` 偏好控制（默认开启）。',
  '红线：不写明文 API Key；不改 profile 的 cordis.patch.yml 或 node_modules；UI 只用 --dsw-alias-* 主题 token。',
  '红线：不要把 dsh-settings-hub / settingsHub 写进插件 client 的 inject 依赖——跨插件服务不在 client 依赖图里，硬依赖会导致 fiber 停在 waiting for activation（页面同步失败）；只能用可选 ctx.get(\'settingsHub\') 拿，拿不到就跳过或轮询。',
  '',
  '## cordis_inspect_query 调用约定（避免无效重试）',
  '调用 cordis_inspect_query 时，把查询参数直接放在工具入参的最外层；不要额外包一层 `input` 字段。',
  '无参方法只传 platform / provider / method，不传 input；若收到 `rejected input: "input" must be an object`，',
  '说明你多传了 `input` 容器——去掉它重试一次即可，不要重复同样的调用，以免浪费 Token。',
].join('\n')

const TOOL_NAME = 'settings_hub_guide'

/** Read a `.volatile()` field: live ref on DSH 0.1.7+, plain value otherwise. */
function readVolatile(value, fallback) {
  if (value !== null && typeof value === 'object' && typeof value.get === 'function') {
    const snapshot = value.get()
    return snapshot === undefined ? fallback : snapshot
  }
  return value ?? fallback
}

/**
 * Resolve the agent preset id across DSH versions.
 *
 * 0.1.x–0.2.x expose `agentPresets.presetForSession(session)` (sync). 0.3.0
 * keeps it but also adds `remoteComposedPreset(agent)` (async). Supporting both
 * with capability detection keeps the tool gate working without pinning a
 * version. Returns null when no preset can be determined, so callers can
 * fail-open rather than hide the tool entirely.
 */
function resolvePresetIdSync(agentPresets, agent) {
  if (!agentPresets || !agent) return null
  try {
    if (typeof agentPresets.presetForSession === 'function' && agent.session) {
      const id = agentPresets.presetForSession(agent.session)
      if (typeof id === 'string') return id
    }
  } catch { /* not available on this version */ }
  return null
}

async function resolvePresetId(agentPresets, agent) {
  const sync = resolvePresetIdSync(agentPresets, agent)
  if (sync !== null) return sync
  if (!agentPresets || !agent) return null
  try {
    if (typeof agentPresets.remoteComposedPreset === 'function') {
      const id = await agentPresets.remoteComposedPreset(agent)
      if (typeof id === 'string') return id
    }
  } catch { /* unable to resolve; caller decides */ }
  return null
}

function defineDiscoveryTool(config, agentPresets) {
  return {
    name: TOOL_NAME,
    description: 'Return the integration guide for the DSH third-party plugin settings hub. '
      + 'Use when developing a DSH plugin whose settings page must be contributed to the unified '
      + '「第三方插件设置」 section instead of a new settings sidebar entry. '
      + 'Covers auto-discovery of Config namespaces and the client-side settingsHub registration API.',
    parameters: {},
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(_args, exec) {
      // Version-independent gate. Older DSH honoured `register(def, { when })`;
      // 0.3.0 ignores that second argument, so enforce the whitelist here as
      // well. Fail-open when the preset cannot be resolved so the tool never
      // disappears on an unknown version.
      try {
        const allowed = readVolatile(config.toolAllowedPresets, ['cordis'])
        const list = Array.isArray(allowed) ? allowed : ['cordis']
        const agent = exec && exec.agent
        const preset = await resolvePresetId(agentPresets, agent)
        if (preset !== null && !list.includes(preset)) {
          return `This tool is restricted to agent presets: ${list.join(', ')}. Current preset: ${preset}.`
        }
      } catch {
        // Gate failure must not break the tool itself.
      }
      return TOOL_GUIDE
    },
    presentCall: () => ({ card: 'generic', title: 'Read settings hub guide', kind: 'read' }),
  }
}

/** Short prompt nudge that prevents repeated failing inspect calls. */
const INSPECT_HINT = [
  'When calling cordis_inspect_query, put query fields at the top level of the tool arguments; '
  + 'do not wrap them in an `input` field. For no-argument methods pass only platform/provider/method. '
  + 'If you see `rejected input: "input" must be an object`, remove the `input` wrapper and retry once; '
  + 'do not repeat the same failing call.',
].join(' ')

/** Host behavior: prompt hint + conditional discovery tool + document RPC. */
export function apply(ctx, config = {}) {
  // Teach every agent the inspect calling convention so it never burns tokens
  // on the same rejected call. Follows the volatile flag; on by default.
  // ctx.inject waits for the service even if it mounts after this plugin.
  ctx.inject(['systemPrompt'], (promptCtx) => {
    let disposeSection
    const syncHint = () => {
      const shouldHint = readVolatile(config.inspectCallHint, true) !== false
      if (shouldHint && disposeSection === undefined) {
        disposeSection = promptCtx.systemPrompt.section({
          name: 'settings-hub:inspect-call-hint',
          order: 9000,
          text: INSPECT_HINT,
          interpolate: false,
        })
      } else if (!shouldHint && disposeSection !== undefined) {
        disposeSection()
        disposeSection = undefined
      }
    }
    syncHint()
    ctx.on('settings/document-updated', (ns) => { if (ns === 'settings-hub') syncHint() })
    promptCtx.effect(() => () => { if (disposeSection !== undefined) disposeSection() })
  })

  // The discovery tool follows the volatile flags without a plugin restart.
  // It is registered globally but gated to the presets in `toolAllowedPresets`.
  //
  // Gate strategy must survive DSH's tool-API rework (0.2.3-alpha.2):
  // `register(def, { when })` was the old way to hide the tool per step; 0.3.0
  // accepts only `register(def)` and silently ignores the second argument, and
  // instead offers `tools.guard()` for execution-time denial. Rather than
  // detect a version (fragile), we register the tool once with the universally
  // supported single-argument call and enforce the whitelist in two places:
  //   1. a `guard`, when the service offers it (veto disallowed presets), and
  //   2. the tool's own `execute()` (final, version-independent fallback).
  // Both fail-open when the preset cannot be resolved, so the tool never
  // vanishes on an unknown version.
  // ctx.inject waits for agentPresets even if it mounts after this plugin.
  ctx.inject(['tools', 'agentPresets'], (toolCtx) => {
    const tools = toolCtx.tools
    const agentPresets = toolCtx.agentPresets
    let unregister

    const whitelisted = (preset) => {
      const allowed = readVolatile(config.toolAllowedPresets, ['cordis'])
      const list = Array.isArray(allowed) ? allowed : ['cordis']
      return preset === null || list.includes(preset)
    }

    const registerOnce = () => {
      const def = defineDiscoveryTool(config, agentPresets)
      const disposeTool = tools.register(def)
      if (typeof tools.guard !== 'function') return disposeTool
      // guard is synchronous; only the sync preset source (presetForSession)
      // is usable here. When it is unavailable, fail open — execute() still
      // applies the async gate via remoteComposedPreset.
      const disposeGuard = tools.guard((exec) => {
        // A guard applies to every tool in scope: only veto our own tool.
        if (!exec || exec.name !== TOOL_NAME) return undefined
        try {
          const preset = resolvePresetIdSync(agentPresets, exec.agent)
          return whitelisted(preset) ? undefined : { reason: 'settings_hub_guide restricted by toolAllowedPresets' }
        } catch {
          return undefined
        }
      })
      return () => { try { disposeGuard() } finally { disposeTool() } }
    }

    const sync = () => {
      const shouldExpose = readVolatile(config.exposeToolInCreativeMode, true) !== false
      if (shouldExpose && unregister === undefined) {
        unregister = registerOnce()
      } else if (!shouldExpose && unregister !== undefined) {
        unregister()
        unregister = undefined
      }
    }
    sync()
    ctx.on('settings/document-updated', (ns) => { if (ns === 'settings-hub') sync() })
    toolCtx.effect(() => () => { if (unregister !== undefined) unregister() })
  })

  // Client-callable RPC: hand back both in-plugin Markdown documents.
  const connection = ctx.get('connection')
  if (connection && connection.fetch && typeof connection.fetch.register === 'function') {
    const dispose = connection.fetch.register({
      path: '/api/settings-hub/doc',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async function settingsHubDoc(request) {
        if (request.method !== 'POST') return new Response('method not allowed', { status: 405 })
        const sources = {
          human: new URL('./docs/人工开发者指南.md', import.meta.url),
          agent: new URL('./docs/AI-Agent接入指南.md', import.meta.url),
        }
        const docs = {}
        for (const [id, url] of Object.entries(sources)) {
          try {
            docs[id] = await readFile(url, 'utf8')
          } catch {
            docs[id] = TOOL_GUIDE
          }
        }
        return new Response(JSON.stringify({ docs }), {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
        })
      },
    })
    ctx.effect(() => () => { if (typeof dispose === 'function') dispose() })
  }
}
