import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

/** Locale display names for the language switcher — branch data, not chrome (it renders them verbatim). */
export const locales = { en: "English", fr: "Français" } as const

export type Language = keyof typeof locales

/** The slice that survives a reload — session state is deliberately not part of it. */
export interface PersistedPrefs {
  language: Language
  sidebarOpen: boolean
}

export interface PrefsStore extends PersistedPrefs {
  session: null
  setLanguage: (language: Language) => void
  setSidebarOpen: (sidebarOpen: boolean) => void
}

export const prefsVersion = 1

export const defaultPersistedPrefs: PersistedPrefs = { language: "en", sidebarOpen: true }

const migrations: Partial<Record<number, (persisted: unknown) => PersistedPrefs>> = {
  0: (persisted) => ({ ...defaultPersistedPrefs, ...(persisted as Partial<PersistedPrefs>) }),
}

/** Pure and exported so version upgrades stay unit-testable; versions without a migration pass through untouched. */
export const migratePrefs = (persisted: unknown, fromVersion: number): PersistedPrefs =>
  (migrations[fromVersion] ?? ((state) => state as PersistedPrefs))(persisted)

export const partializePrefs = ({ language, sidebarOpen }: PrefsStore): PersistedPrefs => ({ language, sidebarOpen })

export const usePrefsStore = create<PrefsStore>()(
  persist(
    (set) => ({
      ...defaultPersistedPrefs,
      session: null,
      setLanguage: (language: Language): void => {
        set({ language })
      },
      setSidebarOpen: (sidebarOpen: boolean): void => {
        set({ sidebarOpen })
      },
    }),
    {
      name: "plexq:prefs",
      version: prefsVersion,
      storage: createJSONStorage(() => localStorage),
      partialize: partializePrefs,
      migrate: migratePrefs,
    },
  ),
)

/** Initial language for the i18n bootstrap — the store is the source of truth, no language detector. */
export const readPersistedLanguage = (): Language => usePrefsStore.getState().language
