import { LanguageSquareIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "~/components/ui/button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu.tsx"
import { type Language, locales, usePrefsStore } from "~/stores/prefs.ts"

const languageOptions = Object.keys(locales) as Language[]

/** Switching writes the store (persistence) AND i18next (live chrome) — the store is the source of truth on next boot. */
export const LanguageSwitcher = (): ReactElement => {
  const { t, i18n } = useTranslation()
  const setLanguage = usePrefsStore((state) => state.setLanguage)
  const current = (i18n.resolvedLanguage ?? "en") as Language
  const switchTo = (language: Language): void => {
    setLanguage(language)
    void i18n.changeLanguage(language)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" aria-label={t(($) => $.language.switcherLabel)} />}>
        <HugeiconsIcon icon={LanguageSquareIcon} size={16} />
        {locales[current]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={current} onValueChange={(value) => switchTo(value as Language)}>
          {languageOptions.map((language) => (
            // Base UI radio/checkbox items default to closeOnClick: false; a language pick should close the menu.
            <DropdownMenuRadioItem key={language} value={language} closeOnClick>
              {locales[language]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
