import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import i18n from "~/i18n/index.ts"

const PrivacyPage = (): ReactElement => {
  const { t } = useTranslation("legal")
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.privacy.title)}</h1>
      <p>{t(($) => $.privacy.intro)}</p>
      <p>{t(($) => $.privacy.body)}</p>
    </div>
  )
}

export const Route = createFileRoute("/privacy")({
  loader: async () => i18n.loadNamespaces("legal"),
  component: PrivacyPage,
})
