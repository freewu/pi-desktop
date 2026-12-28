/**
 * Languages offered in the system tray menu, in display order: Simplified
 * Chinese, Traditional Chinese, English, Japanese, Spanish.
 */
export const TRAY_LANGUAGE_CODES = ['zh-Hans', 'zh-Hant', 'en', 'ja', 'es'] as const

export type TrayLanguageCode = (typeof TRAY_LANGUAGE_CODES)[number]

/** The two appearance modes offered in the system tray menu. */
export const TRAY_APPEARANCE_MODES = ['dark', 'light'] as const

export type TrayAppearanceMode = (typeof TRAY_APPEARANCE_MODES)[number]

const LIGHT_THEME_IDS = new Set(['light', 'breeze-light'])
const DARK_THEME_IDS = new Set(['dark', 'nord', 'gruvbox', 'breeze-dark', 'breeze-claudius'])

/**
 * Which tray appearance option a saved theme setting represents. Follows the
 * OS preference for 'system'; returns null for a user theme, whose kind main
 * cannot resolve without the renderer's theme registry.
 */
export function trayAppearanceForTheme(theme: string, systemPrefersDark: boolean): TrayAppearanceMode | null {
  if (theme === 'system') return systemPrefersDark ? 'dark' : 'light'
  if (LIGHT_THEME_IDS.has(theme)) return 'light'
  if (DARK_THEME_IDS.has(theme)) return 'dark'
  return null
}
