import { describe, expect, it } from "vitest"
import { defaultPersistedPrefs, migratePrefs, type PrefsStore, partializePrefs, usePrefsStore } from "~/stores/prefs.ts"

describe("migratePrefs", () => {
  it("fills missing fields with defaults when upgrading a v0 payload", () => {
    expect(migratePrefs({ language: "fr" }, 0)).toEqual({ language: "fr", sidebarOpen: defaultPersistedPrefs.sidebarOpen })
  })

  it("resets an empty v0 payload to the defaults", () => {
    expect(migratePrefs({}, 0)).toEqual(defaultPersistedPrefs)
  })

  it("passes a payload from an unknown version through untouched", () => {
    const futurePayload = { language: "fr", sidebarOpen: false, theme: "dark" }
    expect(migratePrefs(futurePayload, 99)).toBe(futurePayload)
  })
})

describe("partializePrefs", () => {
  it("persists only language and sidebarOpen — never the session", () => {
    const state = usePrefsStore.getState()
    expect(partializePrefs({ ...state, session: null })).toEqual({ language: state.language, sidebarOpen: state.sidebarOpen })
  })

  it("drops action functions from the persisted payload", () => {
    const persisted: Record<string, unknown> = { ...partializePrefs(usePrefsStore.getState()) }
    expect(persisted.setLanguage).toBeUndefined()
    expect(persisted.setSidebarOpen).toBeUndefined()
  })
})

describe("prefs store actions", () => {
  it("setLanguage switches the active language", () => {
    usePrefsStore.getState().setLanguage("fr")
    expect(usePrefsStore.getState().language).toBe("fr")
    usePrefsStore.getState().setLanguage("en")
  })

  it("setSidebarOpen records the sidebar visibility", () => {
    usePrefsStore.getState().setSidebarOpen(false)
    expect(usePrefsStore.getState().sidebarOpen).toBe(false)
    usePrefsStore.getState().setSidebarOpen(true)
  })

  it("rejects nothing at the type level but never persists session state", () => {
    const stored: keyof PrefsStore = "session"
    expect(Object.keys(partializePrefs(usePrefsStore.getState()))).not.toContain(stored)
  })
})
