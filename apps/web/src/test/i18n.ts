import { createInstance } from "i18next"
import { initReactI18next } from "react-i18next"
import { syncDocumentLanguage } from "~/i18n/index.ts"
import enCommon from "~/i18n/locales/en/common.json"
import enLegal from "~/i18n/locales/en/legal.json"
import frCommon from "~/i18n/locales/fr/common.json"
import frLegal from "~/i18n/locales/fr/legal.json"

/**
 * Test instance with the REAL resources, fully bundled and synchronous: component
 * tests assert the strings users read, and the language-switch test needs fr
 * registered. The provider wiring lives in render.tsx and stays untouched.
 */
export const testI18n = createInstance()

syncDocumentLanguage(testI18n)

await testI18n.use(initReactI18next).init({
  lng: "en",
  fallbackLng: "en",
  defaultNS: "common",
  resources: {
    en: { common: enCommon, legal: enLegal },
    fr: { common: frCommon, legal: frLegal },
  },
  interpolation: { escapeValue: false },
})
