import { Tray, Menu, Notification, nativeImage, type BrowserWindow } from 'electron'
import { trayIsSupported, parseDbusBoolean } from './tray-decision'
import { dbusSend, dbusNameHasOwner } from './dbus-probe'
import { i18n, t } from '../shared/i18n'
import type { TrayAppearanceMode } from '../shared/tray-preferences'
import { buildTrayMenuTemplate, type TrayMenuState } from './tray-menu'

// System-tray lifecycle (Windows/Linux; macOS is excluded — see
// tray-decision.ts). The tray icon is shown whenever one can be created, so its
// menu (language, appearance, Quick Chat) is always available; the
// "minimize to tray on close" setting only controls whether closing the window
// hides it instead of quitting. Owns the single Tray instance, the one-time
// "still running" hint, and — critically for cross-platform robustness — a
// check of whether a usable tray actually exists this session. Deps are
// injected once via setupTray so this module imports neither index.ts nor
// ipc-handlers.ts (no cycles).

// D-Bus well-known name a StatusNotifierItem host claims when a system tray is
// available (KDE, GNOME's AppIndicator extension, sni-qt, snixembed, etc.).
const SNI_WATCHER_NAME = 'org.kde.StatusNotifierWatcher'
const SNI_WATCHER_PATH = '/StatusNotifierWatcher'

interface TrayDeps {
  getWindow: () => BrowserWindow | null
  quit: () => void
  iconPath: string
  // The product name, with the instance label when one is set (window-hints.ts).
  tooltip: string
  // Whether the one-time hint has already been shown in a previous run.
  hasSeenHint: boolean
  // Persist that the hint has now been shown (fire-and-forget).
  onHintShown: () => void
  toggleQuickChat?: () => void
  // Current theme state for the Appearance submenu's check mark.
  getMenuState: () => TrayMenuState
  // Persist and apply a language or appearance choice from the tray menu.
  selectLanguage: (code: string) => void | Promise<void>
  selectAppearance: (mode: TrayAppearanceMode) => void | Promise<void>
}

let deps: TrayDeps | null = null
let tray: Tray | null = null
let minimizeToTrayOnClose = false
// Whether a usable tray icon actually exists this session. Defaults false and
// is only set true once confirmed, so the close handler never hides the window
// to a tray that isn't really there.
let trayAvailable = false
let hintSeen = false
let warnedNoTray = false
let linuxHostProbe: Promise<boolean> | null = null

export function setupTray(injected: TrayDeps): void {
  deps = injected
  hintSeen = injected.hasSeenHint
  linuxHostProbe = null
  i18n.on('languageChanged', () => {
    refreshTrayMenu()
  })
  ensureTray()
}

function showWindow(): void {
  const win = deps?.getWindow()
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

// Tooltip is the product name (not translated); the menu follows the language.
function applyTrayText(target: Tray): void {
  if (!deps) return
  const current = deps
  target.setToolTip(current.tooltip)
  target.setContextMenu(Menu.buildFromTemplate(buildTrayMenuTemplate(current.getMenuState(), {
    show: () => showWindow(),
    ...(current.toggleQuickChat ? { toggleQuickChat: current.toggleQuickChat } : {}),
    quit: () => current.quit(),
    selectLanguage: (code) => { void current.selectLanguage(code) },
    selectAppearance: (mode) => { void current.selectAppearance(mode) },
  })))
}

/** Rebuild the tray context menu (language, theme, or OS appearance changed). */
export function refreshTrayMenu(): void {
  if (tray) applyTrayText(tray)
}

/** Create the tray icon. Returns whether it was created (false on failure). */
function createTray(): boolean {
  if (tray) return true // idempotent
  if (!deps || !trayIsSupported(process.platform)) return false

  try {
    const image = nativeImage.createFromPath(deps.iconPath)
    tray = new Tray(image)

    // setContextMenu (inside applyTrayText) is the primary interface on Linux,
    // where left-click activation is unreliable across desktop environments.
    applyTrayText(tray)
    // Windows: a left-click restores the window directly.
    tray.on('click', () => showWindow())
    return true
  } catch (err) {
    console.error('[tray] Failed to create tray icon:', err)
    tray = null
    return false
  }
}

/**
 * Probe the session bus for a StatusNotifierItem host. Resolves false when no
 * host is present (GNOME without the AppIndicator extension, a minimal WM), when
 * there is no session bus, or when `dbus-send` is unavailable — all cases where
 * an Electron tray icon would silently not appear.
 *
 * Two-step check: the watcher name must be owned, AND — when the watcher exposes
 * it — `IsStatusNotifierHostRegistered` must not be false. That property is the
 * definitive "a host is actually attached to render icons" signal, catching the
 * rare case where the watcher name is owned but no host registered. If the
 * property can't be read (null), we trust the owned name rather than risk a
 * false negative that needlessly disables a working tray.
 */
async function detectLinuxTrayHost(): Promise<boolean> {
  if (!(await dbusNameHasOwner(SNI_WATCHER_NAME))) return false

  const hostReply = await dbusSend([
    '--session',
    '--print-reply',
    `--dest=${SNI_WATCHER_NAME}`,
    SNI_WATCHER_PATH,
    'org.freedesktop.DBus.Properties.Get',
    `string:${SNI_WATCHER_NAME}`,
    'string:IsStatusNotifierHostRegistered',
  ])
  // Only a definitive `false` disqualifies; true or unknown (null) → available.
  return parseDbusBoolean(hostReply ?? '') !== false
}

function probeLinuxTrayHost(): Promise<boolean> {
  linuxHostProbe ??= detectLinuxTrayHost().then((ok) => {
    trayAvailable = ok
    return ok
  })
  return linuxHostProbe
}

/**
 * Make sure the tray icon exists and update `trayAvailable`. On Linux the
 * StatusNotifierItem probe is async; until it resolves `trayAvailable` stays
 * false so a close during the probe cannot strand the window.
 */
function ensureTray(): boolean {
  if (tray) return true
  if (!createTray()) {
    trayAvailable = false
    if (minimizeToTrayOnClose) warnNoTrayOnce()
    return false
  }
  if (process.platform !== 'linux') {
    // Windows: the notification area is always present.
    trayAvailable = true
    return true
  }
  trayAvailable = false
  void probeLinuxTrayHost().then((ok) => {
    if (!ok && minimizeToTrayOnClose) warnNoTrayOnce()
  })
  return true
}

/** Warn once (best-effort) when the feature is on but no tray is available. */
function warnNoTrayOnce(): void {
  if (warnedNoTray) return
  warnedNoTray = true
  console.warn(
    '[tray] No system-tray host detected; "Minimize to tray on close" will fall back to closing normally.',
  )
  if (Notification.isSupported()) {
    new Notification({
      title: t('tray.unavailableTitle'),
      body: t('tray.unavailableBody'),
      ...(deps?.iconPath ? { icon: deps.iconPath } : {}),
    }).show()
  }
}

/** Fully release the tray icon (on quit). */
export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
  trayAvailable = false
}

/**
 * Record the user's "minimize to tray on close" setting. The tray icon itself
 * stays visible either way; this only decides whether a window close hides the
 * window into it. Turning it on also confirms a usable tray exists and warns
 * once when none does, so the user is not left with a close that just quits.
 */
export function setTrayMinimizeOnClose(next: boolean): void {
  minimizeToTrayOnClose = next
  if (!next) return

  if (!ensureTray()) {
    trayAvailable = false
    warnNoTrayOnce()
    return
  }
  if (process.platform === 'linux') {
    void probeLinuxTrayHost().then((ok) => {
      if (!ok && minimizeToTrayOnClose) warnNoTrayOnce()
    })
  }
}

/** Current "minimize to tray on close" setting, for the close-decision helper. */
export function isTrayMinimizeOnClose(): boolean {
  return minimizeToTrayOnClose
}

/** Whether a usable tray icon actually exists this session. */
export function isTrayAvailable(): boolean {
  return trayAvailable
}

/** Show the one-time "still running in the tray" hint, at most once ever. */
export function notifyFirstHide(): void {
  if (hintSeen) return
  hintSeen = true
  deps?.onHintShown()
  if (Notification.isSupported()) {
    new Notification({
      title: t('tray.stillRunningTitle'),
      body: t('tray.stillRunningBody'),
      ...(deps?.iconPath ? { icon: deps.iconPath } : {}),
    }).show()
  }
}
