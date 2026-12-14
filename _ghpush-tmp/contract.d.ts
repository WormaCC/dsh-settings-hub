/**
 * Public registration contract for the Settings Hub.
 *
 * These are type-only declarations for other plugins. Import them with:
 *
 *   import type {} from '@wormacc/dsh-settings-hub/contract'
 *
 * At runtime the service is obtained with `ctx.get('settingsHub')` (optional)
 * and is available only while this bundle is enabled.
 */

import type { ReactElement } from 'react'

/** One settings entry contributed by a plugin. */
export interface SettingsHubEntry {
  /** Stable, unique id (also the deduplication key). */
  id: string
  /** Display title; a thunk is re-read on each render, so localized text follows the locale. */
  title: string | (() => string)
  /** Optional one-line description. */
  description?: string
  /** Optional display name written specifically for the hub card; shown only when the user enables it in that card's settings (off by default). */
  hubTitle?: string | (() => string) | { en: string; [locale: string]: string }
  /** Optional display description written specifically for the hub card; shown with `hubTitle`. */
  hubDescription?: string | { en: string; [locale: string]: string }
  /** Optional group id; the hub reads `groups` from its own preferences. */
  group?: string
  /** Optional custom glyph; omit to use the generic icon. */
  icon?: () => ReactElement
  /** Default order used by the `order` sort mode. */
  order?: number
  /** Host settings namespace to bind for the generic form (auto-discovery style). */
  settingsNs?: string
  /** Custom panel body; when present the hub does not use the generic form. */
  render?: () => ReactElement
  /** Reserved for search. */
  keywords?: string[]
}

/** The client service exposed as `ctx.get('settingsHub')`. */
export interface SettingsHubApi {
  /** Register one entry. Returns a disposer; call it inside `ctx.effect`. */
  register(entry: SettingsHubEntry): () => void
  /** Snapshot of the currently registered entries. */
  list(): SettingsHubEntry[]
  /** Observe registry changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void
}
