import en from '../../../resources/locales/en/translation.json'
import es from '../../../resources/locales/es/translation.json'
import ja from '../../../resources/locales/ja/translation.json'
import ru from '../../../resources/locales/ru/translation.json'
import tr from '../../../resources/locales/tr/translation.json'
import uk from '../../../resources/locales/uk/translation.json'
import zhHans from '../../../resources/locales/zh-Hans/translation.json'
import zhHant from '../../../resources/locales/zh-Hant/translation.json'

/**
 * Every bundled language. To add a language, import its
 * resources/locales/<code>/translation.json here and add one entry.
 */
export const LANGUAGE_RESOURCES = {
  en: { translation: en },
  es: { translation: es },
  ja: { translation: ja },
  ru: { translation: ru },
  tr: { translation: tr },
  uk: { translation: uk },
  'zh-Hans': { translation: zhHans },
  'zh-Hant': { translation: zhHant },
} as const

export const BUNDLED_LANGUAGES: string[] = Object.keys(LANGUAGE_RESOURCES)
