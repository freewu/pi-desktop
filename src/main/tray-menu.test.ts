import { test } from 'node:test'
import assert from 'node:assert/strict'
import { i18n } from '../shared/i18n'
import { buildTrayMenuTemplate, type TrayMenuActions } from './tray-menu'

function actions(calls: string[]): TrayMenuActions {
  return {
    show: () => calls.push('show'),
    toggleQuickChat: () => calls.push('quick-chat'),
    quit: () => calls.push('quit'),
    selectLanguage: (code) => calls.push(`language:${code}`),
    selectAppearance: (mode) => calls.push(`appearance:${mode}`),
  }
}

function languageItems(template: ReturnType<typeof buildTrayMenuTemplate>): Electron.MenuItemConstructorOptions[] {
  const item = template.find((entry) => Array.isArray(entry.submenu) && entry.submenu.length === 5)
  return (item?.submenu as Electron.MenuItemConstructorOptions[]) ?? []
}

test('the tray menu exposes language and appearance submenus', () => {
  const calls: string[] = []
  const template = buildTrayMenuTemplate({ theme: 'dark', systemPrefersDark: false }, actions(calls))
  const language = template.find((entry) => entry.label === 'Language')
  const appearance = template.find((entry) => entry.label === 'Appearance')
  assert.ok(language)
  assert.ok(appearance)
  const languageOptions = language.submenu as Electron.MenuItemConstructorOptions[]
  const appearanceOptions = appearance.submenu as Electron.MenuItemConstructorOptions[]
  assert.deepEqual(languageOptions.map((item) => item.label), ['简体中文', '繁體中文', 'English', '日本語', 'Español'])
  assert.deepEqual(appearanceOptions.map((item) => item.label), ['Dark', 'Light'])
  assert.equal(appearanceOptions.find((item) => item.checked)?.label, 'Dark')
})

test('tray language and appearance clicks call the actions', () => {
  const calls: string[] = []
  const template = buildTrayMenuTemplate({ theme: 'light', systemPrefersDark: true }, actions(calls))
  const language = template.find((entry) => entry.label === 'Language')!
  const appearance = template.find((entry) => entry.label === 'Appearance')!
  const languageOptions = language.submenu as Electron.MenuItemConstructorOptions[]
  const appearanceOptions = appearance.submenu as Electron.MenuItemConstructorOptions[]
  ;(languageOptions.find((item) => item.label === '日本語')!.click as () => void)()
  ;(appearanceOptions.find((item) => item.label === 'Dark')!.click as () => void)()
  assert.deepEqual(calls, ['language:ja', 'appearance:dark'])
  assert.equal(appearanceOptions.find((item) => item.checked)?.label, 'Light')
})

test('a system theme marks the appearance matching the OS preference', () => {
  const dark = buildTrayMenuTemplate({ theme: 'system', systemPrefersDark: true }, actions([]))
  const appearance = dark.find((entry) => entry.label === 'Appearance')!
  const options = appearance.submenu as Electron.MenuItemConstructorOptions[]
  assert.equal(options.find((item) => item.checked)?.label, 'Dark')
})

test('the checked language follows the active interface language', async () => {
  await i18n.changeLanguage('zh-Hans')
  try {
    const template = buildTrayMenuTemplate({ theme: 'dark', systemPrefersDark: false }, actions([]))
    const options = languageItems(template)
    assert.equal(options.find((item) => item.checked)?.label, '简体中文')
  } finally {
    await i18n.changeLanguage('en')
  }
})
