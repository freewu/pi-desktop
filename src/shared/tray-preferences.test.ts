import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TRAY_APPEARANCE_MODES, TRAY_LANGUAGE_CODES, trayAppearanceForTheme } from './tray-preferences'

test('the tray menu offers the five requested languages in order', () => {
  assert.deepEqual([...TRAY_LANGUAGE_CODES], ['zh-Hans', 'zh-Hant', 'en', 'ja', 'es'])
})

test('the tray menu offers dark and light appearance', () => {
  assert.deepEqual([...TRAY_APPEARANCE_MODES], ['dark', 'light'])
})

test('trayAppearanceForTheme maps built-in themes and follows the OS for system', () => {
  assert.equal(trayAppearanceForTheme('dark', false), 'dark')
  assert.equal(trayAppearanceForTheme('nord', false), 'dark')
  assert.equal(trayAppearanceForTheme('breeze-dark', false), 'dark')
  assert.equal(trayAppearanceForTheme('breeze-claudius', false), 'dark')
  assert.equal(trayAppearanceForTheme('light', true), 'light')
  assert.equal(trayAppearanceForTheme('breeze-light', true), 'light')
  assert.equal(trayAppearanceForTheme('system', true), 'dark')
  assert.equal(trayAppearanceForTheme('system', false), 'light')
})

test('trayAppearanceForTheme has no match for a user theme', () => {
  assert.equal(trayAppearanceForTheme('user-custom', true), null)
})
