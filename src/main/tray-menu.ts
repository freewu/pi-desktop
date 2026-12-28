import type { MenuItemConstructorOptions } from 'electron'
import { i18n, languageNativeName, t } from '../shared/i18n'
import {
  TRAY_LANGUAGE_CODES,
  trayAppearanceForTheme,
  type TrayAppearanceMode,
} from '../shared/tray-preferences'

export interface TrayMenuState {
  theme: string
  systemPrefersDark: boolean
}

export interface TrayMenuActions {
  show: () => void
  toggleQuickChat?: () => void
  quit: () => void
  selectLanguage: (code: string) => void
  selectAppearance: (mode: TrayAppearanceMode) => void
}

/** The tray context menu, rebuilt whenever the interface language or theme changes. */
export function buildTrayMenuTemplate(state: TrayMenuState, actions: TrayMenuActions): MenuItemConstructorOptions[] {
  const currentLanguage = i18n.language
  const appearance = trayAppearanceForTheme(state.theme, state.systemPrefersDark)
  const items: MenuItemConstructorOptions[] = [
    { label: t('tray.show'), click: actions.show },
  ]
  if (actions.toggleQuickChat) {
    items.push({ label: t('quickChat.title'), click: actions.toggleQuickChat })
  }
  items.push(
    { type: 'separator' },
    {
      label: t('tray.language'),
      submenu: TRAY_LANGUAGE_CODES.map((code) => ({
        label: languageNativeName(code),
        type: 'radio' as const,
        checked: currentLanguage === code,
        click: () => actions.selectLanguage(code),
      })),
    },
    {
      label: t('tray.appearance'),
      submenu: [
        {
          label: t('tray.appearanceDark'),
          type: 'radio' as const,
          checked: appearance === 'dark',
          click: () => actions.selectAppearance('dark'),
        },
        {
          label: t('tray.appearanceLight'),
          type: 'radio' as const,
          checked: appearance === 'light',
          click: () => actions.selectAppearance('light'),
        },
      ],
    },
    { type: 'separator' },
    { label: t('app.quit'), click: actions.quit },
  )
  return items
}
