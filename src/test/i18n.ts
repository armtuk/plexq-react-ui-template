import { createInstance } from "i18next"
import { initReactI18next } from "react-i18next"

/**
 * Minimal test instance: `cimode` echoes keys back, no resources — enough for
 * a real I18nextProvider in component tests. RUT-88 replaces this init with
 * the typed app bootstrap; the provider wiring in render.tsx stays.
 */
export const testI18n = createInstance()

await testI18n.use(initReactI18next).init({ lng: "cimode", resources: {} })
