import i18next, { type i18n } from "i18next"
import resourcesToBackend from "i18next-resources-to-backend"
import { initReactI18next } from "react-i18next"
import { readPersistedLanguage } from "~/stores/prefs.ts"
import common from "./locales/en/common.json"

export const defaultNS = "common"

/** Only en/common is bundled; everything else (fr/*, legal) loads lazily through the backend. */
export const resources = { en: { common } } as const

/**
 * The init promise — main.tsx awaits it before the first render so no Suspense
 * flicker ever appears. Never call init() a second time; import this instead.
 */
export const i18nReady = i18next
  .use(initReactI18next)
  .use(resourcesToBackend((language: string, namespace: string) => import(`./locales/${language}/${namespace}.json`)))
  .init({
    lng: readPersistedLanguage(),
    fallbackLng: "en",
    defaultNS,
    ns: [defaultNS],
    resources,
    partialBundledLanguages: true,
    interpolation: { escapeValue: false },
  })

/** Shared with the test instance so `<html lang>`/`dir` behavior is the same code under test. */
export const syncDocumentLanguage = (instance: i18n): void => {
  instance.on("languageChanged", (language) => {
    document.documentElement.lang = language
    document.documentElement.dir = instance.dir(language)
  })
}

syncDocumentLanguage(i18next)

export default i18next
